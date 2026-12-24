import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, calendarApi } from '../../services';
import type { ImportHistoryItemDto, RollbackImportResultDto } from '../../types/calendar';
import { toUserErrorMessage } from '../../utils/api-error-message';
import { formatFileSizeVietnamese, stripInternalRuleCodes } from '../../utils/calendar-import';
import { notifyScheduleUpdated } from '../../utils/schedule-sync';
import { formatVietnamDateTimeSafe } from '../../utils/vietnam-time';
import { Badge, Button, Modal } from '../ui';

export interface ImportHistorySectionProps {
  refreshKey?: number;
  onRollbackSuccess?: (result: RollbackImportResultDto, item: ImportHistoryItemDto) => void;
}

type HistoryStatus = 'loading' | 'success' | 'error';

interface RollbackNoticeState {
  tone: 'success' | 'warning';
  message: string;
  showSyncHint: boolean;
}

function sortImportsNewestFirst(items: ImportHistoryItemDto[]): ImportHistoryItemDto[] {
  return [...items].sort((a, b) => {
    const timeA = Date.parse(a.createdAt);
    const timeB = Date.parse(b.createdAt);
    if (Number.isNaN(timeA) || Number.isNaN(timeB)) {
      return 0;
    }
    return timeB - timeA;
  });
}

function buildRollbackSuccessMessage(fileName: string, deletedEventsCount: number): string {
  if (deletedEventsCount > 0) {
    return `Đã hoàn tác đợt nhập "${fileName}" và xóa ${deletedEventsCount} sự kiện cố định khỏi lịch cá nhân.`;
  }
  return `Đã xóa bản ghi lịch sử đợt nhập "${fileName}" (không còn sự kiện cố định nào thuộc đợt này để gỡ).`;
}

export function ImportHistorySection({
  refreshKey = 0,
  onRollbackSuccess,
}: ImportHistorySectionProps) {
  const [status, setStatus] = useState<HistoryStatus>('loading');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [imports, setImports] = useState<ImportHistoryItemDto[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rollbackNotice, setRollbackNotice] = useState<RollbackNoticeState | null>(null);

  const [confirmTarget, setConfirmTarget] = useState<ImportHistoryItemDto | null>(null);
  const [isRollingBack, setIsRollingBack] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);
  const rollbackNoticeRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const pendingFocusNoticeRef = useRef<boolean>(false);

  useEffect(() => {
    let isCancelled = false;

    async function fetchImportHistory() {
      try {
        const response = await calendarApi.getImportHistory();
        if (isCancelled) return;
        const list = Array.isArray(response.data?.imports) ? response.data.imports : [];
        setImports(sortImportsNewestFirst(list));
        setErrorMessage(null);
        setStatus('success');
      } catch (err: unknown) {
        if (isCancelled) return;
        setErrorMessage(
          stripInternalRuleCodes(
            toUserErrorMessage(err, 'Không thể tải lịch sử tệp đã nạp. Vui lòng thử lại.', {
              networkMessage:
                'Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại mạng và thử lại.',
            }),
          ),
        );
        setStatus('error');
      } finally {
        if (!isCancelled) {
          setIsRefreshing(false);
        }
      }
    }

    void fetchImportHistory();
    return () => {
      isCancelled = true;
    };
  }, [refreshKey, reloadNonce]);

  // Trả focus có chủ đích vào banner thông báo sau khi đóng modal vì nút kích hoạt trên dòng đã bị unmount.
  useEffect(() => {
    if (confirmTarget !== null || !rollbackNotice || !pendingFocusNoticeRef.current) {
      return;
    }
    pendingFocusNoticeRef.current = false;
    (rollbackNoticeRef.current ?? headingRef.current)?.focus();
  }, [confirmTarget, rollbackNotice]);

  const handleReloadHistory = () => {
    if (status === 'loading' || isRefreshing || isRollingBack) return;
    setRollbackNotice(null);
    setErrorMessage(null);
    if (status === 'success') {
      setIsRefreshing(true);
    } else {
      setStatus('loading');
    }
    setReloadNonce((n) => n + 1);
  };

  const handleOpenConfirm = (item: ImportHistoryItemDto) => {
    if (isRollingBack) return;
    setModalError(null);
    setConfirmTarget(item);
  };

  const handleCloseConfirm = () => {
    if (isRollingBack) return;
    setConfirmTarget(null);
    setModalError(null);
  };

  const handleConfirmRollback = async () => {
    if (!confirmTarget || isRollingBack) return;

    const target = confirmTarget;
    setIsRollingBack(true);
    setModalError(null);

    try {
      const response = await calendarApi.rollbackImport(target.id);
      const deletedCount = response.data.deletedEventsCount;
      pendingFocusNoticeRef.current = true;
      setImports((prev) => prev.filter((item) => item.id !== target.id));
      setConfirmTarget(null);
      setRollbackNotice({
        tone: 'success',
        message: buildRollbackSuccessMessage(target.fileName, deletedCount),
        showSyncHint: deletedCount > 0,
      });
      if (deletedCount > 0) {
        notifyScheduleUpdated({ reason: 'calendar-updated' });
      }
      onRollbackSuccess?.(response.data, target);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isNotFound) {
        pendingFocusNoticeRef.current = true;
        setImports((prev) => prev.filter((item) => item.id !== target.id));
        setConfirmTarget(null);
        setRollbackNotice({
          tone: 'warning',
          message: `Đợt nhập "${target.fileName}" không còn tồn tại hoặc đã được hoàn tác trước đó.`,
          showSyncHint: false,
        });
      } else {
        setModalError(
          stripInternalRuleCodes(
            toUserErrorMessage(err, 'Không thể hoàn tác đợt nhập này. Vui lòng thử lại.', {
              networkMessage:
                'Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại mạng và thử lại.',
            }),
          ),
        );
      }
    } finally {
      setIsRollingBack(false);
    }
  };

  const isHistoryOnlyRemoval =
    confirmTarget !== null &&
    (confirmTarget.status === 'failed' || confirmTarget.remainingEventsCount === 0);

  return (
    <section
      aria-labelledby="import-history-heading"
      className="rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-5 sm:p-6 shadow-prototype space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              ref={headingRef}
              id="import-history-heading"
              tabIndex={-1}
              className="font-heading text-[17px] font-bold text-brand-navy focus:outline-none"
            >
              Lịch sử tệp đã nạp
            </h2>
            {status === 'success' && imports.length > 0 && (
              <Badge variant="neutral" className="tabular-nums">
                {imports.length} đợt
              </Badge>
            )}
          </div>
          <p className="mt-1 font-sans text-xs sm:text-[13px] text-brand-muted">
            Mới nhất lên trên · Giờ Việt Nam (UTC+7)
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="shrink-0 min-h-[44px] sm:min-h-0 sm:h-8 whitespace-nowrap"
          isLoading={isRefreshing}
          disabled={status === 'loading' || isRollingBack}
          onClick={handleReloadHistory}
        >
          Làm mới
        </Button>
      </div>

      {rollbackNotice && (
        <div
          ref={rollbackNoticeRef}
          tabIndex={-1}
          role={rollbackNotice.tone === 'success' ? 'status' : 'alert'}
          className={[
            'flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-[13px] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40',
            rollbackNotice.tone === 'success'
              ? 'border-brand-mintText/25 bg-brand-mint text-brand-mintText'
              : 'border-brand-warningText/25 bg-brand-warning text-brand-warningText',
          ].join(' ')}
        >
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="font-semibold break-words">{rollbackNotice.message}</p>
            {rollbackNotice.showSyncHint && (
              <p className="leading-relaxed">
                Dữ liệu lịch tuần đã được làm mới. Bạn có thể{' '}
                <Link to="/calendar" className="font-bold underline hover:text-brand-navy">
                  kiểm tra lại lịch tuần
                </Link>{' '}
                hoặc mở{' '}
                <Link to="/scheduler" className="font-bold underline hover:text-brand-navy">
                  tự động xếp lịch
                </Link>{' '}
                nếu cần tính lại khung giờ học.
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Đóng thông báo"
            onClick={() => setRollbackNotice(null)}
            className="shrink-0 -mr-1.5 -mt-1 inline-flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 items-center justify-center rounded-lg p-1.5 text-current opacity-75 hover:opacity-100 hover:bg-black/5 transition-colors cursor-pointer"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M6 6l8 8M14 6l-8 8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      )}

      {status === 'loading' && (
        <div role="status" aria-busy="true" className="space-y-3">
          <p className="text-xs sm:text-[13px] font-medium text-brand-slate">
            Đang tải lịch sử tệp đã nạp...
          </p>
          <div className="space-y-2.5" aria-hidden="true">
            <div className="h-32 sm:h-[84px] rounded-xl bg-brand-surface/50 animate-pulse motion-reduce:animate-none" />
            <div className="h-32 sm:h-[84px] rounded-xl bg-brand-surface/50 animate-pulse motion-reduce:animate-none" />
          </div>
        </div>
      )}

      {status === 'error' && errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-alertText/30 bg-brand-alert px-4 py-3 text-xs sm:text-[13px] font-semibold text-brand-alertText"
        >
          <span className="min-w-0 flex-1 break-words">{errorMessage}</span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="min-h-[44px] sm:min-h-0 sm:h-8"
            onClick={handleReloadHistory}
          >
            Thử lại
          </Button>
        </div>
      )}

      {status === 'success' && imports.length === 0 && (
        <div className="rounded-xl border border-dashed border-brand-borderDefault bg-brand-bg/50 px-4 py-6 text-center space-y-1.5">
          <p className="text-sm font-semibold text-brand-navy">Chưa có tệp lịch nào được nạp</p>
          <p className="text-xs text-brand-muted">
            Các đợt nhập tệp .ics hoặc .csv thành công sẽ hiển thị tại đây để bạn theo dõi và hoàn
            tác khi cần.
          </p>
        </div>
      )}

      {status === 'success' && imports.length > 0 && (
        <ul className="divide-y divide-brand-borderDefault/60">
          {imports.map((item) => {
            const isFailed = item.status === 'failed';
            const isDepleted = !isFailed && item.remainingEventsCount === 0;
            const isHistoryOnly = isFailed || isDepleted;

            return (
              <li
                key={item.id}
                className="flex flex-col gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <Badge variant="neutral" className="font-mono">
                      .{item.fileFormat}
                    </Badge>
                    <span className="min-w-0 break-all sm:break-words text-sm sm:text-[15px] font-bold text-brand-navy">
                      {item.fileName}
                    </span>
                    {isFailed && <Badge variant="danger">Nạp thất bại</Badge>}
                    {isDepleted && <Badge variant="neutral">Đã gỡ hết</Badge>}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-[13px] text-brand-slate tabular-nums">
                    <span>{formatFileSizeVietnamese(item.fileSizeBytes)}</span>
                    <span aria-hidden="true" className="text-brand-borderDefault">
                      ·
                    </span>
                    <span>Nhập lúc {formatVietnamDateTimeSafe(item.createdAt)}</span>
                  </div>

                  {!isFailed && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-[13px] tabular-nums">
                      <span className="text-brand-muted">
                        Ban đầu:{' '}
                        <strong className="text-brand-navy">{item.totalEvents} sự kiện</strong>
                      </span>
                      <span className={isDepleted ? 'text-brand-muted' : 'text-brand-slate'}>
                        Hiện còn:{' '}
                        <strong
                          className={
                            isDepleted ? 'font-semibold text-brand-muted' : 'text-brand-navy'
                          }
                        >
                          {item.remainingEventsCount} sự kiện
                        </strong>
                      </span>
                    </div>
                  )}
                </div>

                <div className="shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className={[
                      'w-full sm:w-auto min-h-[44px] sm:min-h-0 sm:h-8 whitespace-nowrap border',
                      isHistoryOnly
                        ? 'border-brand-borderDefault !text-brand-slate hover:border-brand-alertText/40 hover:!bg-brand-alert hover:!text-brand-alertText'
                        : 'border-brand-alertText/40 !text-brand-alertText hover:!bg-brand-alert hover:!text-brand-alertText',
                    ].join(' ')}
                    disabled={isRollingBack || isRefreshing}
                    onClick={() => handleOpenConfirm(item)}
                  >
                    {isHistoryOnly ? 'Xóa lịch sử' : 'Hoàn tác'}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        isOpen={confirmTarget !== null}
        onClose={handleCloseConfirm}
        title={isHistoryOnlyRemoval ? 'Xóa bản ghi lịch sử?' : 'Hoàn tác đợt nhập?'}
        size="md"
        closeOnBackdropClick={!isRollingBack}
        closeOnEsc={!isRollingBack}
        disableCloseButton={isRollingBack}
        initialFocusRef={cancelButtonRef}
        footer={
          <>
            <Button
              ref={cancelButtonRef}
              type="button"
              variant="secondary"
              size="md"
              className="min-h-[44px] sm:min-h-0 sm:h-10"
              disabled={isRollingBack}
              onClick={handleCloseConfirm}
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="danger"
              size="md"
              className="min-h-[44px] sm:min-h-0 sm:h-10 !bg-brand-alertText !text-white !border-brand-alertText hover:!opacity-90"
              isLoading={isRollingBack}
              onClick={() => void handleConfirmRollback()}
            >
              {isRollingBack
                ? 'Đang xử lý...'
                : isHistoryOnlyRemoval
                  ? 'Xác nhận xóa'
                  : 'Xác nhận hoàn tác'}
            </Button>
          </>
        }
      >
        {confirmTarget && (
          <div className="space-y-3.5 sm:space-y-4">
            <div className="rounded-xl border border-brand-borderDefault/75 bg-brand-bg/60 p-3.5 sm:p-4 space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
              <div className="text-brand-slate">
                Tệp đã nạp:{' '}
                <strong className="break-all text-brand-navy">{confirmTarget.fileName}</strong>
              </div>
              {confirmTarget.status !== 'failed' && (
                <div className="text-brand-slate tabular-nums">
                  Sự kiện hiện còn sẽ bị gỡ:{' '}
                  <strong className="whitespace-nowrap text-brand-alertText">
                    {confirmTarget.remainingEventsCount} sự kiện
                  </strong>
                  {confirmTarget.remainingEventsCount !== confirmTarget.totalEvents && (
                    <span className="whitespace-nowrap text-brand-muted">
                      {' '}
                      (tổng ban đầu: {confirmTarget.totalEvents})
                    </span>
                  )}
                </div>
              )}
            </div>

            {isHistoryOnlyRemoval ? (
              <p className="text-sm sm:text-[15px] leading-relaxed text-brand-navy">
                Không còn sự kiện cố định nào thuộc đợt này trên lịch. Thao tác này chỉ xóa bản ghi
                khỏi danh sách lịch sử.
              </p>
            ) : (
              <div className="rounded-xl border border-brand-warningText/25 bg-brand-warning px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm leading-relaxed text-brand-warningText">
                Lưu ý: Toàn bộ sự kiện cố định hiện còn của đợt nhập này sẽ bị gỡ khỏi lịch cá nhân,
                kể cả các sự kiện bạn đã chỉnh sửa thủ công.
              </div>
            )}

            {modalError && (
              <div
                role="alert"
                className="rounded-xl border border-brand-alertText/30 bg-brand-alert px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-semibold text-brand-alertText"
              >
                {modalError}
              </div>
            )}
          </div>
        )}
      </Modal>
    </section>
  );
}
