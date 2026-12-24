import type { ApiErrorDetail, ApiWarning } from '../types/api';
import type { ImportCalendarResultDto } from '../types/calendar';
import {
  type CalendarImportFileFormat,
  extractSourceLineSnippet,
  formatFileSizeVietnamese,
  stripInternalRuleCodes,
} from '../utils/calendar-import';
import { ApiError } from './apiClient';
import { calendarApi } from './calendarApi';
import { notifyScheduleUpdated } from '../utils/schedule-sync';

export interface EnrichedImportErrorDetail extends ApiErrorDetail {
  lineContent?: string | null;
}

export interface RejectedImportItem {
  id: string;
  fileName: string;
  metaText: string;
  timeLabel: string;
  reason: string;
}

export interface ImportSuccessOutcome {
  id: number;
  kind: 'success';
  result: ImportCalendarResultDto;
  warnings: ApiWarning[];
}

export interface ImportFailureOutcome {
  id: number;
  kind: 'error';
  fileName: string;
  fileSizeBytes: number;
  inlineError: string;
  retryableFile?: File;
  retryableFormat?: CalendarImportFileFormat;
  serverFileErrors?: {
    totalErrors: number;
    details: EnrichedImportErrorDetail[];
  };
}

export type CalendarImportOutcome = ImportSuccessOutcome | ImportFailureOutcome;

export interface ActiveCalendarImport {
  id: number;
  fileName: string;
  fileSizeBytes: number;
  format: CalendarImportFileFormat;
  stageLabel: string;
}

export interface CalendarImportStoreSnapshot {
  activeUpload: ActiveCalendarImport | null;
  latestOutcome: CalendarImportOutcome | null;
  rejectedFiles: RejectedImportItem[];
}

type Listener = () => void;

const listeners = new Set<Listener>();
let uploadSequence = 0;
let rejectedSequence = 0;
let snapshot: CalendarImportStoreSnapshot = {
  activeUpload: null,
  latestOutcome: null,
  rejectedFiles: [],
};

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

function setSnapshot(next: CalendarImportStoreSnapshot): void {
  snapshot = next;
  emitChange();
}

function formatCurrentVnClock(): string {
  const parts = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const rawHour = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const hour = rawHour === '24' ? '00' : rawHour;
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `${hour}:${minute}`;
}

function prependRejectedFile(
  existing: RejectedImportItem[],
  fileName: string,
  metaText: string,
  reason: string,
): RejectedImportItem[] {
  rejectedSequence += 1;
  const nextItem: RejectedImportItem = {
    id: `rejected-${rejectedSequence}`,
    fileName,
    metaText,
    timeLabel: formatCurrentVnClock(),
    reason,
  };
  return [nextItem, ...existing].slice(0, 5);
}

async function readFileSourceLines(file: File): Promise<string[]> {
  try {
    if (typeof file.text === 'function') {
      const content = await file.text();
      return content.split(/\r\n|\n|\r/);
    }
    if (typeof FileReader !== 'undefined') {
      const content = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => reject(reader.error ?? new Error('Không thể đọc tệp'));
        reader.readAsText(file);
      });
      return content.split(/\r\n|\n|\r/);
    }
  } catch {
    return [];
  }
  return [];
}

export function subscribeCalendarImportStore(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getCalendarImportSnapshot(): CalendarImportStoreSnapshot {
  return snapshot;
}

export function recordClientRejectedImport(
  fileName: string,
  metaText: string,
  reason: string,
): void {
  setSnapshot({
    ...snapshot,
    latestOutcome: null,
    rejectedFiles: prependRejectedFile(snapshot.rejectedFiles, fileName, metaText, reason),
  });
}

export function clearCalendarImportOutcome(): void {
  if (!snapshot.latestOutcome) return;
  setSnapshot({
    ...snapshot,
    latestOutcome: null,
  });
}

export function resetCalendarImportStoreForTesting(): void {
  uploadSequence = 0;
  rejectedSequence = 0;
  snapshot = {
    activeUpload: null,
    latestOutcome: null,
    rejectedFiles: [],
  };
  emitChange();
}

/**
 * Khởi chạy tiến trình nạp tệp ở tầng module để chốt chống gửi trùng tồn tại xuyên suốt điều hướng.
 */
export function startCalendarImportUpload(
  file: File,
  format: CalendarImportFileFormat,
): Promise<CalendarImportOutcome | null> {
  if (snapshot.activeUpload !== null) {
    return Promise.resolve(null);
  }

  uploadSequence += 1;
  const uploadId = uploadSequence;

  setSnapshot({
    ...snapshot,
    activeUpload: {
      id: uploadId,
      fileName: file.name,
      fileSizeBytes: file.size,
      format,
      stageLabel: 'Đang đọc và kiểm tra tệp...',
    },
    latestOutcome: null,
  });

  return (async (): Promise<CalendarImportOutcome> => {
    let sourceLines: string[] = [];
    try {
      sourceLines = await readFileSourceLines(file);

      if (snapshot.activeUpload?.id === uploadId) {
        setSnapshot({
          ...snapshot,
          activeUpload: {
            ...snapshot.activeUpload,
            stageLabel: 'Đang tải tệp lên và xử lý trên máy chủ...',
          },
        });
      }

      const response =
        format === 'csv' ? await calendarApi.importCsv(file) : await calendarApi.importIcs(file);

      const outcome: ImportSuccessOutcome = {
        id: uploadId,
        kind: 'success',
        result: response.data,
        warnings: response.warnings ?? [],
      };
      setSnapshot({
        ...snapshot,
        activeUpload: null,
        latestOutcome: outcome,
      });
      notifyScheduleUpdated({ reason: 'calendar-updated' });
      return outcome;
    } catch (err: unknown) {
      let outcome: ImportFailureOutcome;
      let nextRejectedFiles = snapshot.rejectedFiles;

      if (err instanceof ApiError) {
        if (err.code === 'NETWORK_ERROR' || err.status === 0) {
          outcome = {
            id: uploadId,
            kind: 'error',
            fileName: file.name,
            fileSizeBytes: file.size,
            inlineError: 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại mạng và thử lại.',
            retryableFile: file,
            retryableFormat: format,
          };
        } else {
          const cleanMessage = stripInternalRuleCodes(
            err.message || 'Không thể nạp tệp lịch. Vui lòng thử lại.',
          );

          if (err.isPayloadTooLarge) {
            nextRejectedFiles = prependRejectedFile(
              snapshot.rejectedFiles,
              file.name,
              formatFileSizeVietnamese(file.size),
              'Tệp vượt quá 5 MB',
            );
            outcome = {
              id: uploadId,
              kind: 'error',
              fileName: file.name,
              fileSizeBytes: file.size,
              inlineError: cleanMessage,
            };
          } else if (err.isUnprocessableEntity) {
            const cleanDetails: EnrichedImportErrorDetail[] = (err.details ?? [])
              .slice(0, 20)
              .map((detail) => ({
                ...detail,
                issue: stripInternalRuleCodes(detail.issue),
                lineContent: extractSourceLineSnippet(sourceLines, detail.line),
              }));
            const totalErrors = err.totalErrors ?? cleanDetails.length;
            const hasDetails = cleanDetails.length > 0;
            nextRejectedFiles = prependRejectedFile(
              snapshot.rejectedFiles,
              file.name,
              hasDetails ? `${totalErrors} lỗi` : formatFileSizeVietnamese(file.size),
              hasDetails
                ? 'Tệp có dữ liệu không hợp lệ, từ chối cả tệp'
                : cleanMessage || 'Tệp không hợp lệ',
            );
            outcome = {
              id: uploadId,
              kind: 'error',
              fileName: file.name,
              fileSizeBytes: file.size,
              inlineError: cleanMessage,
              serverFileErrors: hasDetails
                ? {
                    totalErrors,
                    details: cleanDetails,
                  }
                : undefined,
            };
          } else if (err.isValidationError) {
            nextRejectedFiles = prependRejectedFile(
              snapshot.rejectedFiles,
              file.name,
              formatFileSizeVietnamese(file.size),
              'Sai định dạng tệp',
            );
            outcome = {
              id: uploadId,
              kind: 'error',
              fileName: file.name,
              fileSizeBytes: file.size,
              inlineError: cleanMessage,
            };
          } else {
            outcome = {
              id: uploadId,
              kind: 'error',
              fileName: file.name,
              fileSizeBytes: file.size,
              inlineError: cleanMessage,
              retryableFile: file,
              retryableFormat: format,
            };
          }
        }
      } else {
        outcome = {
          id: uploadId,
          kind: 'error',
          fileName: file.name,
          fileSizeBytes: file.size,
          inlineError: 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại mạng và thử lại.',
          retryableFile: file,
          retryableFormat: format,
        };
      }

      setSnapshot({
        activeUpload: null,
        latestOutcome: outcome,
        rejectedFiles: nextRejectedFiles,
      });
      return outcome;
    }
  })();
}
