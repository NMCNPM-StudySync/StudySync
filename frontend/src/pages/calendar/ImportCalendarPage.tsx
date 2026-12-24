import { type KeyboardEvent, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { NoticeTone } from '../../components/calendar/EventDetailModal';
import { ImportHistorySection } from '../../components/calendar/ImportHistorySection';
import { Button, PageHeading } from '../../components/ui';
import {
  clearCalendarImportOutcome,
  getCalendarImportSnapshot,
  recordClientRejectedImport,
  startCalendarImportUpload,
  subscribeCalendarImportStore,
} from '../../services/calendarImportState';
import type { ApiWarning } from '../../types/api';
import type { ImportCalendarResultDto } from '../../types/calendar';
import {
  type CalendarImportFileFormat,
  formatFileSizeVietnamese,
  SAMPLE_CSV_DOWNLOAD_PATH,
  SAMPLE_CSV_FILE_NAME,
  SAMPLE_CSV_PREVIEW_TEXT,
  SAMPLE_ICS_DOWNLOAD_PATH,
  SAMPLE_ICS_FILE_NAME,
  SAMPLE_ICS_PREVIEW_TEXT,
  stripInternalRuleCodes,
  validateCalendarFileBeforeUpload,
} from '../../utils/calendar-import';

const SAMPLE_TABS: ReadonlyArray<{ format: CalendarImportFileFormat; label: string }> = [
  { format: 'ics', label: '.ics' },
  { format: 'csv', label: '.csv' },
];

function buildCalendarReturnNotice(
  result: ImportCalendarResultDto,
  warnings: ApiWarning[],
): { message: string; tone: NoticeTone } {
  const hasOverlap = warnings.some((warning) => warning.code === 'FIXED_EVENT_OVERLAP');
  const firstWarningMsg = warnings[0]?.message ? stripInternalRuleCodes(warnings[0].message) : null;
  return {
    message:
      hasOverlap && firstWarningMsg
        ? `Đã nhập ${result.totalEvents} sự kiện từ "${result.fileName}". ${firstWarningMsg}`
        : `Đã nhập ${result.totalEvents} sự kiện từ "${result.fileName}" vào lịch cá nhân.`,
    tone: hasOverlap ? 'warning' : 'success',
  };
}

const SAMPLE_LINK_CLASS =
  'inline-flex items-center justify-center rounded-lg border border-brand-borderDefault bg-brand-surfaceCard px-3 py-1.5 text-xs font-bold text-brand-navy shadow-sm hover:bg-brand-bg transition-colors whitespace-nowrap';

export function ImportCalendarPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sampleTabRefs = useRef<Record<CalendarImportFileFormat, HTMLButtonElement | null>>({
    ics: null,
    csv: null,
  });

  const importStore = useSyncExternalStore(subscribeCalendarImportStore, getCalendarImportSnapshot);
  const activeUpload = importStore.activeUpload;
  const latestOutcome = importStore.latestOutcome;
  const rejectedFiles = importStore.rejectedFiles;
  const isUploading = activeUpload !== null;

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFormat, setSelectedFormat] = useState<CalendarImportFileFormat | null>(null);
  const [samplePreviewFormat, setSamplePreviewFormat] = useState<CalendarImportFileFormat>('ics');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (!getCalendarImportSnapshot().activeUpload) {
        clearCalendarImportOutcome();
      }
    };
  }, []);

  const resetFileInputValue = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const retryableFile =
    latestOutcome?.kind === 'error' ? (latestOutcome.retryableFile ?? null) : null;
  const retryableFormat =
    latestOutcome?.kind === 'error' ? (latestOutcome.retryableFormat ?? null) : null;

  const effectiveSelectedFile = selectedFile ?? retryableFile;
  const effectiveSelectedFormat = selectedFile ? selectedFormat : retryableFormat;

  const importSuccess = latestOutcome?.kind === 'success' ? latestOutcome : null;
  const serverFileErrors =
    latestOutcome?.kind === 'error' ? (latestOutcome.serverFileErrors ?? null) : null;
  const inlineError =
    localError ?? (latestOutcome?.kind === 'error' ? latestOutcome.inlineError : null);

  const handleIncomingFile = (file: File | null | undefined) => {
    resetFileInputValue();
    if (!file || isUploading) return;

    setLocalError(null);
    clearCalendarImportOutcome();

    const validation = validateCalendarFileBeforeUpload(file);
    if (!validation.ok) {
      setSelectedFile(null);
      setSelectedFormat(null);
      setLocalError(validation.message);
      recordClientRejectedImport(
        file.name,
        formatFileSizeVietnamese(file.size),
        validation.shortReason,
      );
      return;
    }

    setSelectedFile(file);
    setSelectedFormat(validation.format);
  };

  const handleClearSelectedFile = () => {
    if (isUploading) return;
    setSelectedFile(null);
    setSelectedFormat(null);
    setLocalError(null);
    if (retryableFile) {
      clearCalendarImportOutcome();
    }
    resetFileInputValue();
  };

  const handleUpload = () => {
    if (!effectiveSelectedFile || isUploading) return;

    const validation = validateCalendarFileBeforeUpload(effectiveSelectedFile);
    if (!validation.ok) {
      setSelectedFile(null);
      setSelectedFormat(null);
      resetFileInputValue();
      setLocalError(validation.message);
      recordClientRejectedImport(
        effectiveSelectedFile.name,
        formatFileSizeVietnamese(effectiveSelectedFile.size),
        validation.shortReason,
      );
      return;
    }

    const fileToUpload = effectiveSelectedFile;
    setLocalError(null);
    setSelectedFile(null);
    setSelectedFormat(null);
    resetFileInputValue();
    void startCalendarImportUpload(fileToUpload, validation.format);
  };

  const handleBackToCalendar = () => {
    if (!isUploading) {
      clearCalendarImportOutcome();
    }
    if (importSuccess) {
      navigate('/calendar', {
        state: {
          importNotice: buildCalendarReturnNotice(importSuccess.result, importSuccess.warnings),
        },
      });
      return;
    }
    navigate('/calendar');
  };

  const handleSampleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % SAMPLE_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + SAMPLE_TABS.length) % SAMPLE_TABS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = SAMPLE_TABS.length - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    const targetTab = SAMPLE_TABS[nextIndex];
    if (!targetTab) return;
    setSamplePreviewFormat(targetTab.format);
    sampleTabRefs.current[targetTab.format]?.focus();
  };

  const displayedFileSummary = activeUpload
    ? {
        name: activeUpload.fileName,
        size: activeUpload.fileSizeBytes,
        format: activeUpload.format,
      }
    : effectiveSelectedFile
      ? {
          name: effectiveSelectedFile.name,
          size: effectiveSelectedFile.size,
          format: effectiveSelectedFormat ?? 'ics',
        }
      : null;

  const overlapWarnings =
    importSuccess?.warnings.filter((warning) => warning.code === 'FIXED_EVENT_OVERLAP') ?? [];
  const overlapDetails = overlapWarnings.flatMap((warning) => warning.details ?? []);
  const nonOverlapWarnings =
    importSuccess?.warnings.filter((warning) => warning.code !== 'FIXED_EVENT_OVERLAP') ?? [];
  const hasAnyErrorContentColumn =
    serverFileErrors?.details.some((detail) => Boolean(detail.lineContent || detail.field)) ??
    false;

  const activeSampleTabId = `sample-tab-${samplePreviewFormat}`;
  const activeSamplePanelId = `sample-panel-${samplePreviewFormat}`;

  return (
    <div className="space-y-5 pb-8">
      {/* Đầu trang toàn màn hình */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeading>NHẬP LỊCH</PageHeading>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={SAMPLE_ICS_DOWNLOAD_PATH}
            download={SAMPLE_ICS_FILE_NAME}
            className={SAMPLE_LINK_CLASS}
          >
            Tải mẫu .ics
          </a>
          <a
            href={SAMPLE_CSV_DOWNLOAD_PATH}
            download={SAMPLE_CSV_FILE_NAME}
            className={SAMPLE_LINK_CLASS}
          >
            Tải mẫu .csv
          </a>
          <button
            type="button"
            onClick={handleBackToCalendar}
            className="px-2.5 py-1.5 text-sm font-semibold text-brand-slate hover:text-brand-navy transition-colors cursor-pointer whitespace-nowrap"
          >
            Về lịch
          </button>
        </div>
      </div>

      {/* Thẻ tóm tắt quy chuẩn nhập lịch */}
      <div className="rounded-2xl border border-brand-borderDefault/85 bg-gradient-to-r from-brand-bg via-brand-bg/70 to-brand-surfaceCard p-4 sm:p-5 shadow-prototype">
        <div className="grid grid-cols-1 divide-y divide-brand-borderDefault/60 md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="min-w-0 space-y-0.5 pb-2 md:pb-0">
            <div className="text-xs font-semibold">
              <Link to="/calendar" className="text-brand-primary hover:underline">
                Lịch
              </Link>{' '}
              <span className="text-brand-muted">/</span>{' '}
              <span className="text-brand-navy">Nhập lịch</span>
            </div>
            <div className="font-sans text-xs font-bold uppercase tracking-wider text-brand-hover">
              ĐỊNH DẠNG HỖ TRỢ
            </div>
            <div className="font-sans text-[17px] font-bold text-brand-primary">
              iCalendar (.ics) · CSV (.csv)
            </div>
            <div className="font-sans text-xs text-brand-muted">
              Thời khóa biểu từ thiết bị hoặc bảng tính
            </div>
          </div>

          <div className="min-w-0 space-y-0.5 py-2 md:py-0 md:pl-5">
            <div className="font-sans text-xs font-bold uppercase tracking-wider text-brand-hover">
              KIỂM TRA TỆP
            </div>
            <div className="font-sans text-[17px] font-bold text-brand-hover">Nạp trực tiếp</div>
            <div className="font-sans text-xs text-brand-muted">Không chọn lọc từng sự kiện</div>
          </div>

          <div className="min-w-0 space-y-0.5 pt-2 md:pl-5 md:pt-0">
            <div className="font-sans text-xs font-bold uppercase tracking-wider text-brand-hover">
              DUNG LƯỢNG TỐI ĐA
            </div>
            <div className="font-sans text-[17px] font-bold text-brand-hover">5 MB</div>
            <div className="font-sans text-xs text-brand-muted">cho mỗi lần nhập</div>
          </div>
        </div>
      </div>

      {/* Bố cục 2 cột chính: lưới 12 cột tỷ lệ ~58% / 42% */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 space-y-5 lg:col-span-7">
          {/* Card Chọn tệp */}
          <section className="rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-5 sm:p-6 shadow-prototype space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-[17px] font-bold text-brand-navy">Chọn tệp</h2>
              <span className="font-sans text-xs text-brand-slate">.ics · .csv</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".ics,.csv,text/calendar,text/csv"
              aria-label="Chọn tệp lịch .ics hoặc .csv"
              disabled={isUploading}
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                handleIncomingFile(file);
              }}
            />

            <div
              data-testid="ics-dropzone"
              aria-busy={isUploading}
              onDragEnter={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!isUploading) setIsDragging(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!isUploading) setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setIsDragging(false);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
                if (isUploading) return;
                const file = e.dataTransfer?.files?.[0];
                handleIncomingFile(file);
              }}
              className={[
                'flex flex-col items-center justify-center rounded-xl border px-4 py-10 sm:py-12 text-center transition-colors',
                isUploading ? 'opacity-65 cursor-not-allowed' : '',
                isDragging
                  ? 'border-brand-primary bg-brand-surface/85'
                  : 'border-brand-borderDefault bg-brand-surface/55',
              ].join(' ')}
            >
              <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-xl border border-brand-borderDefault/80 bg-brand-surface text-brand-hover shadow-sm">
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <div className="text-sm font-bold text-brand-navy">Kéo tệp vào đây</div>
              <div className="mt-1 text-xs text-brand-slate">hoặc chọn từ máy của bạn</div>
              <Button
                type="button"
                variant="secondary"
                size="md"
                className="mt-4 h-9 px-4 text-sm !text-brand-navy font-semibold shadow-sm"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
              >
                Chọn tệp
              </Button>
              <p className="mt-3.5 text-xs text-brand-muted">
                iCalendar (.ics) hoặc CSV (.csv) · Tối đa 5 MB · Từ chối cả tệp nếu có lỗi
              </p>
            </div>

            {displayedFileSummary && (
              <div className="flex items-center justify-between gap-3 border-t border-brand-borderDefault/60 pt-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-surface text-xs font-bold text-brand-slate">
                    {displayedFileSummary.format === 'csv' ? 'CSV' : 'ICS'}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-brand-navy">
                      {displayedFileSummary.name}
                    </div>
                    <div className="text-xs text-brand-slate">
                      {formatFileSizeVietnamese(displayedFileSummary.size)} ·{' '}
                      {displayedFileSummary.format === 'csv'
                        ? 'Bảng tính CSV (.csv)'
                        : 'iCalendar (.ics)'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={handleClearSelectedFile}
                  className="shrink-0 text-xs font-semibold text-brand-hover hover:text-brand-alertText cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Bỏ
                </button>
              </div>
            )}

            {/* Thanh tiến trình nạp tệp không xác định chuẩn WAI-ARIA */}
            {activeUpload && (
              <div
                className="space-y-1.5 rounded-xl border border-brand-borderDefault/75 bg-brand-bg/65 px-3.5 py-3"
                aria-live="polite"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-brand-navy">{activeUpload.stageLabel}</span>
                  <span className="font-semibold text-brand-primary whitespace-nowrap">
                    Đang xử lý
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Tiến trình nạp tệp lịch"
                  aria-valuetext={activeUpload.stageLabel}
                  className="relative h-2 w-full overflow-hidden rounded-full bg-brand-surface"
                >
                  <div className="studysync-progress-indeterminate h-full w-2/5 rounded-full bg-brand-primary" />
                </div>
              </div>
            )}

            <Button
              type="button"
              variant="primary"
              size="md"
              fullWidth
              className="h-11 rounded-xl text-sm font-semibold"
              isLoading={isUploading}
              disabled={!effectiveSelectedFile || isUploading}
              onClick={handleUpload}
            >
              {isUploading ? 'Đang tải lên và nạp lịch...' : 'Tải lên và nạp thời khóa biểu'}
            </Button>
          </section>

          {/* Thông báo lỗi tại chỗ */}
          {inlineError && (
            <div
              role="alert"
              className="rounded-xl border border-brand-alertText/30 bg-brand-alert px-4 py-3 text-xs font-semibold text-brand-alertText shadow-sm"
            >
              {inlineError}
            </div>
          )}

          {/* Kết quả nạp thành công */}
          {importSuccess && (
            <section className="rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-5 sm:p-6 shadow-prototype space-y-3">
              <div>
                <h2 className="font-heading text-[17px] font-bold text-brand-primary">
                  Nạp thành công {importSuccess.result.totalEvents} sự kiện vào lịch cá nhân
                </h2>
                <p className="mt-1 text-xs text-brand-slate break-words">
                  {importSuccess.result.fileName} · Đã nạp toàn bộ sự kiện vào lịch.
                </p>
              </div>

              {overlapWarnings.length > 0 && (
                <div
                  role="status"
                  className="rounded-xl border border-brand-warningText/25 bg-brand-warning px-4 py-3 text-xs text-brand-warningText space-y-1.5"
                >
                  <div className="font-bold">
                    {overlapDetails.length > 0
                      ? `Phát hiện ${overlapDetails.length} cảnh báo trùng khung giờ`
                      : stripInternalRuleCodes(
                          overlapWarnings[0]?.message || 'Có sự kiện bị trùng khung giờ',
                        )}
                  </div>
                  <p>
                    Các sự kiện trùng giờ vẫn được nạp đầy đủ. Bạn có thể điều chỉnh trong lịch cá
                    nhân.
                  </p>
                  {overlapDetails.length > 0 && (
                    <ul className="list-disc pl-4 space-y-0.5">
                      {overlapDetails.slice(0, 5).map((detail, idx) => (
                        <li key={`${detail.field ?? 'overlap'}-${idx}`}>
                          {stripInternalRuleCodes(detail.issue)}
                        </li>
                      ))}
                      {overlapDetails.length > 5 && (
                        <li>Và {overlapDetails.length - 5} cảnh báo trùng khác.</li>
                      )}
                    </ul>
                  )}
                </div>
              )}

              {nonOverlapWarnings.length > 0 && (
                <div
                  role="status"
                  className="rounded-xl border border-brand-warningText/25 bg-brand-warning px-4 py-3 text-xs text-brand-warningText"
                >
                  {stripInternalRuleCodes(nonOverlapWarnings[0]?.message ?? '')}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                <span className="text-xs text-brand-muted">Múi giờ: UTC+7 (Asia/Ho_Chi_Minh)</span>
                <Button variant="primary" size="sm" onClick={handleBackToCalendar}>
                  Xem trên lịch tuần
                </Button>
              </div>
            </section>
          )}

          {/* Thẻ Tệp bị từ chối */}
          {rejectedFiles.length > 0 && (
            <section className="rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-5 sm:p-6 shadow-prototype space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-[17px] font-bold text-brand-navy">
                  Tệp bị từ chối
                </h2>
                <span className="rounded-full bg-brand-alert px-2.5 py-0.5 text-xs font-bold text-brand-alertText">
                  {rejectedFiles.length}
                </span>
              </div>

              <div className="hidden sm:grid sm:grid-cols-[minmax(0,1.2fr)_auto_1fr] sm:gap-3 border-b border-brand-borderDefault/70 pb-2 text-xs font-semibold text-brand-muted">
                <span>Tệp</span>
                <span>Lúc</span>
                <span className="text-right">Lý do</span>
              </div>

              <div className="divide-y divide-brand-borderDefault/50 text-xs">
                {rejectedFiles.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[minmax(0,1.2fr)_auto_1fr] sm:items-center sm:gap-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-bold text-brand-navy">{item.fileName}</div>
                      <div className="text-brand-muted">{item.metaText}</div>
                    </div>
                    <div className="text-brand-slate sm:whitespace-nowrap">{item.timeLabel}</div>
                    <div className="font-semibold text-brand-alertText sm:text-right break-words">
                      {item.reason}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Chi tiết tối đa 20 lỗi đầu tiên khi server trả 422 */}
          {serverFileErrors && serverFileErrors.details.length > 0 && (
            <section className="rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-5 sm:p-6 shadow-prototype space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-[17px] font-bold text-brand-navy">
                  {serverFileErrors.details.length} lỗi đầu tiên
                  {serverFileErrors.totalErrors > serverFileErrors.details.length
                    ? ` (tổng ${serverFileErrors.totalErrors} lỗi)`
                    : ''}
                </h2>
                <span className="text-xs text-brand-muted">Hiển thị tối đa 20 lỗi</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-brand-borderDefault/70 text-brand-muted">
                      <th className="py-2 pr-3 font-semibold whitespace-nowrap">Dòng</th>
                      {hasAnyErrorContentColumn && (
                        <th className="py-2 pr-3 font-semibold">Nội dung</th>
                      )}
                      <th className="py-2 font-semibold sm:text-right">Lý do</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-borderDefault/50">
                    {serverFileErrors.details.map((detail, idx) => (
                      <tr key={`${detail.line ?? 'file'}-${idx}`}>
                        <td className="py-2.5 pr-3 font-semibold text-brand-navy align-top whitespace-nowrap">
                          {detail.line !== undefined ? `Dòng ${detail.line}` : 'Tệp'}
                        </td>
                        {hasAnyErrorContentColumn && (
                          <td className="py-2.5 pr-3 font-mono text-[11px] text-brand-navy/90 align-top break-all sm:break-words max-w-[240px]">
                            {detail.lineContent ?? detail.field ?? '—'}
                          </td>
                        )}
                        <td className="py-2.5 font-medium text-brand-slate sm:text-right align-top break-words">
                          {detail.issue}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>

        {/* Cột phải: Quy định nhập tệp & Định dạng mẫu */}
        <aside className="min-w-0 space-y-5 lg:col-span-5">
          <section className="rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-5 sm:p-6 shadow-prototype space-y-4">
            <h2 className="font-heading text-[17px] font-bold text-brand-navy">
              Quy định nhập tệp
            </h2>

            <div className="space-y-1">
              <div className="font-sans text-sm font-bold text-brand-navy">Kích thước tệp</div>
              <p className="font-sans text-xs leading-relaxed text-brand-slate">
                Mỗi tệp tối đa 5 MB. Tệp lớn hơn sẽ bị từ chối ngay trước khi tải lên.
              </p>
            </div>

            <div className="space-y-1">
              <div className="font-sans text-sm font-bold text-brand-navy">
                Định dạng và dữ liệu
              </div>
              <p className="font-sans text-xs leading-relaxed text-brand-slate">
                Hỗ trợ iCalendar (.ics) và bảng tính CSV (.csv). Nếu định dạng sai hoặc có dòng lỗi,
                hệ thống từ chối toàn bộ tệp và chỉ ra vị trí cần sửa.
              </p>
            </div>

            <div className="space-y-1">
              <div className="font-sans text-sm font-bold text-brand-navy">Múi giờ</div>
              <p className="font-sans text-xs leading-relaxed text-brand-slate">
                UTC+7 (Asia/Ho_Chi_Minh).
              </p>
            </div>

            <div className="space-y-1">
              <div className="font-sans text-sm font-bold text-brand-navy">Tên sự kiện</div>
              <p className="font-sans text-xs leading-relaxed text-brand-slate">
                Tối đa 200 ký tự.
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-5 sm:p-6 shadow-prototype space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-[17px] font-bold text-brand-navy">Định dạng mẫu</h2>
              <div
                role="tablist"
                aria-label="Chọn định dạng tệp mẫu xem trước"
                className="inline-flex items-center rounded-lg border border-brand-borderDefault/80 bg-brand-surface p-0.5"
              >
                {SAMPLE_TABS.map((tab, index) => {
                  const isSelected = samplePreviewFormat === tab.format;
                  return (
                    <button
                      key={tab.format}
                      ref={(el) => {
                        sampleTabRefs.current[tab.format] = el;
                      }}
                      id={`sample-tab-${tab.format}`}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      aria-controls={`sample-panel-${tab.format}`}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => setSamplePreviewFormat(tab.format)}
                      onKeyDown={(e) => handleSampleTabKeyDown(e, index)}
                      className={[
                        'rounded-md px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-brand-primary text-brand-textInverse shadow-sm'
                          : 'text-brand-navy hover:bg-brand-surfaceCard/60',
                      ].join(' ')}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              role="tabpanel"
              id={activeSamplePanelId}
              aria-labelledby={activeSampleTabId}
              tabIndex={0}
              className="space-y-4 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/30"
            >
              <div className="overflow-x-auto rounded-xl border border-brand-borderDefault bg-brand-bg/75 px-4 py-4 font-mono text-[11px] leading-6 text-brand-slate whitespace-pre">
                {samplePreviewFormat === 'csv' ? SAMPLE_CSV_PREVIEW_TEXT : SAMPLE_ICS_PREVIEW_TEXT}
              </div>

              <p className="font-sans text-xs text-brand-slate">
                {samplePreviewFormat === 'csv'
                  ? '4 môn/sự kiện mẫu (16 buổi theo thứ và khoảng ngày) · mã hóa UTF-8 có BOM, mở trực tiếp trên Excel.'
                  : '3 môn/sự kiện mẫu (23 buổi sau khi bung lịch lặp) · tên, giờ bắt đầu, giờ kết thúc, phòng học.'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 min-[375px]:grid-cols-2">
              <a
                href={SAMPLE_ICS_DOWNLOAD_PATH}
                download={SAMPLE_ICS_FILE_NAME}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-brand-borderDefault bg-brand-surfaceCard px-3 text-xs font-bold text-brand-navy shadow-sm hover:bg-brand-bg transition-colors text-center"
              >
                Tải tệp mẫu .ics
              </a>
              <a
                href={SAMPLE_CSV_DOWNLOAD_PATH}
                download={SAMPLE_CSV_FILE_NAME}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-brand-borderDefault bg-brand-surfaceCard px-3 text-xs font-bold text-brand-navy shadow-sm hover:bg-brand-bg transition-colors text-center"
              >
                Tải tệp mẫu .csv
              </a>
            </div>
          </section>
        </aside>
      </div>

      {/* Lịch sử tệp đã nạp & Hoàn tác đợt nhập (full-width cân đối bên dưới lưới 2 cột) */}
      <ImportHistorySection
        refreshKey={importSuccess?.id ?? 0}
        onRollbackSuccess={(result) => {
          if (importSuccess?.result.importedFileId === result.importedFileId) {
            clearCalendarImportOutcome();
          }
        }}
      />
    </div>
  );
}
