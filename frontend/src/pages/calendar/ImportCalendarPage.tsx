import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui';
import type { NoticeTone } from '../../components/calendar/EventDetailModal';
import { ApiError, calendarApi } from '../../services';
import type { ApiErrorDetail, ApiWarning } from '../../types/api';
import type { ImportCalendarResultDto } from '../../types/calendar';
import {
  formatFileSizeVietnamese,
  SAMPLE_ICS_CONTENT,
  SAMPLE_ICS_PREVIEW_TEXT,
  stripInternalRuleCodes,
  validateIcsFileBeforeUpload,
} from '../../utils/calendar-import';

interface RejectedImportItem {
  id: string;
  fileName: string;
  metaText: string;
  timeLabel: string;
  reason: string;
}

interface ImportSuccessState {
  result: ImportCalendarResultDto;
  warnings: ApiWarning[];
}

interface ServerFileErrorsState {
  totalErrors: number;
  details: ApiErrorDetail[];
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

function triggerSampleIcsDownload(): void {
  if (typeof URL.createObjectURL !== 'function') return;
  const blob = new Blob([SAMPLE_ICS_CONTENT], { type: 'text/calendar;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = 'thoikhoabieu-mau.ics';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(objectUrl);
}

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

export function ImportCalendarPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const rejectedSeqRef = useRef<number>(0);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<ImportSuccessState | null>(null);
  const [serverFileErrors, setServerFileErrors] = useState<ServerFileErrorsState | null>(null);
  const [rejectedFiles, setRejectedFiles] = useState<RejectedImportItem[]>([]);

  const appendRejectedFile = useCallback((fileName: string, metaText: string, reason: string) => {
    rejectedSeqRef.current += 1;
    const nextItem: RejectedImportItem = {
      id: `rejected-${rejectedSeqRef.current}`,
      fileName,
      metaText,
      timeLabel: formatCurrentVnClock(),
      reason,
    };
    setRejectedFiles((prev) => [nextItem, ...prev].slice(0, 5));
  }, []);

  const resetFileInputValue = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleIncomingFile = (file: File | null | undefined) => {
    resetFileInputValue();
    if (!file || isUploading) return;

    setInlineError(null);
    setImportSuccess(null);
    setServerFileErrors(null);

    const validation = validateIcsFileBeforeUpload(file);
    if (!validation.ok) {
      setSelectedFile(null);
      setInlineError(validation.message);
      appendRejectedFile(file.name, formatFileSizeVietnamese(file.size), validation.shortReason);
      return;
    }

    setSelectedFile(file);
  };

  const handleClearSelectedFile = () => {
    if (isUploading) return;
    setSelectedFile(null);
    setInlineError(null);
    resetFileInputValue();
  };

  const handleUpload = async () => {
    if (!selectedFile || isUploading) return;

    const validation = validateIcsFileBeforeUpload(selectedFile);
    if (!validation.ok) {
      setSelectedFile(null);
      resetFileInputValue();
      setInlineError(validation.message);
      appendRejectedFile(
        selectedFile.name,
        formatFileSizeVietnamese(selectedFile.size),
        validation.shortReason,
      );
      return;
    }

    setIsUploading(true);
    setInlineError(null);
    setImportSuccess(null);
    setServerFileErrors(null);

    try {
      const response = await calendarApi.importIcs(selectedFile);
      const warnings = response.warnings ?? [];
      setImportSuccess({
        result: response.data,
        warnings,
      });
      setSelectedFile(null);
      resetFileInputValue();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.code === 'NETWORK_ERROR' || err.status === 0) {
          setInlineError('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại mạng và thử lại.');
          return;
        }

        const cleanMessage = stripInternalRuleCodes(
          err.message || 'Không thể nạp tệp lịch. Vui lòng thử lại.',
        );
        setInlineError(cleanMessage);

        if (err.isPayloadTooLarge) {
          setSelectedFile(null);
          resetFileInputValue();
          appendRejectedFile(
            selectedFile.name,
            formatFileSizeVietnamese(selectedFile.size),
            'Tệp vượt quá 5 MB',
          );
        } else if (err.isUnprocessableEntity) {
          setSelectedFile(null);
          resetFileInputValue();
          const cleanDetails = (err.details ?? []).slice(0, 20).map((detail) => ({
            ...detail,
            issue: stripInternalRuleCodes(detail.issue),
          }));
          const totalErrors = err.totalErrors ?? cleanDetails.length;
          const hasLineDetails = cleanDetails.length > 0;
          if (hasLineDetails) {
            setServerFileErrors({
              totalErrors,
              details: cleanDetails,
            });
          }
          appendRejectedFile(
            selectedFile.name,
            hasLineDetails
              ? `${totalErrors} dòng lỗi`
              : formatFileSizeVietnamese(selectedFile.size),
            hasLineDetails
              ? 'Có dòng không hợp lệ, từ chối cả tệp'
              : cleanMessage || 'Tệp không hợp lệ',
          );
        } else if (err.isValidationError) {
          setSelectedFile(null);
          resetFileInputValue();
          appendRejectedFile(
            selectedFile.name,
            formatFileSizeVietnamese(selectedFile.size),
            'Sai định dạng tệp',
          );
        }
      } else {
        setInlineError('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại mạng và thử lại.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleBackToCalendar = () => {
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

  const overlapWarnings =
    importSuccess?.warnings.filter((warning) => warning.code === 'FIXED_EVENT_OVERLAP') ?? [];
  const overlapDetails = overlapWarnings.flatMap((warning) => warning.details ?? []);
  const nonOverlapWarnings =
    importSuccess?.warnings.filter((warning) => warning.code !== 'FIXED_EVENT_OVERLAP') ?? [];

  return (
    <div className="space-y-5 pb-8">
      {/* Đầu trang toàn màn hình */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-black tracking-tight text-brand-hover uppercase">
          NHẬP LỊCH
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            className="!text-brand-navy font-bold shadow-sm"
            onClick={triggerSampleIcsDownload}
          >
            Tải tệp mẫu
          </Button>
          <button
            type="button"
            onClick={handleBackToCalendar}
            className="px-2.5 py-1.5 text-sm font-semibold text-brand-slate hover:text-brand-navy transition-colors cursor-pointer"
          >
            Về lịch
          </button>
        </div>
      </div>

      {/* Thẻ tóm tắt quy chuẩn nhập lịch */}
      <div className="rounded-2xl border border-brand-borderDefault/85 bg-gradient-to-r from-brand-bg via-brand-bg/70 to-brand-surfaceCard p-4 sm:p-5 shadow-prototype">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:divide-x md:divide-brand-borderDefault/60">
          <div className="space-y-0.5">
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
              iCalendar · .ics
            </div>
            <div className="font-sans text-xs text-brand-muted">Thời khóa biểu từ thiết bị</div>
          </div>

          <div className="space-y-0.5 md:pl-5">
            <div className="font-sans text-xs font-bold uppercase tracking-wider text-brand-hover">
              KIỂM TRA TỆP
            </div>
            <div className="font-sans text-[17px] font-bold text-brand-hover">Nạp trực tiếp</div>
            <div className="font-sans text-xs text-brand-muted">Không chọn lọc từng sự kiện</div>
          </div>

          <div className="space-y-0.5 md:pl-5">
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
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-[17px] font-bold text-brand-navy">Chọn tệp</h2>
              <span className="font-sans text-xs text-brand-slate">.ics · iCalendar</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".ics,text/calendar"
              aria-label="Chọn tệp lịch .ics"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                handleIncomingFile(file);
              }}
            />

            <div
              data-testid="ics-dropzone"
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
                const file = e.dataTransfer?.files?.[0];
                handleIncomingFile(file);
              }}
              className={[
                'flex flex-col items-center justify-center rounded-xl border px-4 py-10 sm:py-12 text-center transition-colors',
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
                iCalendar (.ics) · Tối đa 5 MB · Từ chối cả tệp nếu có lỗi
              </p>
            </div>

            {selectedFile && (
              <div className="flex items-center justify-between gap-3 border-t border-brand-borderDefault/60 pt-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-surface text-xs font-bold text-brand-slate">
                    ICS
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-brand-navy">
                      {selectedFile.name}
                    </div>
                    <div className="text-xs text-brand-slate">
                      {formatFileSizeVietnamese(selectedFile.size)} · iCalendar (.ics)
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={handleClearSelectedFile}
                  className="shrink-0 text-xs font-semibold text-brand-hover hover:text-brand-alertText cursor-pointer disabled:opacity-50"
                >
                  Bỏ
                </button>
              </div>
            )}

            <Button
              type="button"
              variant="primary"
              size="md"
              fullWidth
              className="h-11 rounded-xl text-sm font-semibold"
              isLoading={isUploading}
              disabled={!selectedFile || isUploading}
              onClick={() => void handleUpload()}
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

          {/* Chi tiết tối đa 20 dòng lỗi đầu tiên khi server trả 422 */}
          {serverFileErrors && serverFileErrors.details.length > 0 && (
            <section className="rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-5 sm:p-6 shadow-prototype space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-[17px] font-bold text-brand-navy">
                  {serverFileErrors.details.length} dòng lỗi đầu tiên
                  {serverFileErrors.totalErrors > serverFileErrors.details.length
                    ? ` (tổng ${serverFileErrors.totalErrors} lỗi)`
                    : ''}
                </h2>
                <span className="text-xs text-brand-muted">Hiển thị tối đa 20 dòng</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-brand-borderDefault/70 text-brand-muted">
                      <th className="py-2 pr-3 font-semibold whitespace-nowrap">Dòng</th>
                      <th className="py-2 font-semibold">Lý do</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-borderDefault/50">
                    {serverFileErrors.details.map((detail, idx) => (
                      <tr key={`${detail.line ?? 'file'}-${idx}`}>
                        <td className="py-2.5 pr-3 font-semibold text-brand-navy align-top whitespace-nowrap">
                          {detail.line !== undefined ? `Dòng ${detail.line}` : 'Tệp'}
                        </td>
                        <td className="py-2.5 text-brand-slate break-words">{detail.issue}</td>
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
                Nếu định dạng sai hoặc có dòng lỗi, hệ thống từ chối toàn bộ tệp và chỉ ra vị trí
                cần sửa.
              </p>
            </div>

            <div className="space-y-1">
              <div className="font-sans text-sm font-bold text-brand-navy">Múi giờ</div>
              <p className="font-sans text-xs leading-relaxed text-brand-slate">
                UTC+7 (Asia/Ho_Chi_Minh).
              </p>
            </div>

            <div className="space-y-1">
              <div className="font-sans text-sm font-bold text-brand-navy">Tên việc</div>
              <p className="font-sans text-xs leading-relaxed text-brand-slate">
                Tối đa 200 ký tự.
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-5 sm:p-6 shadow-prototype space-y-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-[17px] font-bold text-brand-navy">Định dạng mẫu</h2>
              <span className="font-sans text-xs text-brand-slate">.ics</span>
            </div>

            <div className="rounded-xl border border-brand-borderDefault bg-brand-bg/75 px-4 py-4 pb-6 font-sans text-xs leading-6 text-brand-slate whitespace-pre-wrap break-all sm:break-words">
              {SAMPLE_ICS_PREVIEW_TEXT}
            </div>

            <p className="font-sans text-xs text-brand-slate">
              3 môn/sự kiện mẫu (23 buổi sau khi bung lịch lặp) · tên, giờ bắt đầu, giờ kết thúc,
              phòng học.
            </p>

            <Button
              variant="secondary"
              size="md"
              fullWidth
              className="rounded-xl !text-brand-navy font-bold"
              onClick={triggerSampleIcsDownload}
            >
              Tải tệp mẫu
            </Button>
          </section>
        </aside>
      </div>
    </div>
  );
}
