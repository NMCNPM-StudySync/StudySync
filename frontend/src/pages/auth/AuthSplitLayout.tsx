import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface AuthSplitLayoutProps {
  activeTab?: 'login' | 'register';
  showTabs?: boolean;
  children: ReactNode;
}

const PREVIEW_DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const PREVIEW_ROWS: Array<{
  hour: string;
  busyDays: number[];
  freeSlotDay?: { dayIndex: number; label: string };
}> = [
  { hour: '08', busyDays: [0, 2, 3, 5] },
  { hour: '11', busyDays: [1, 3] },
  { hour: '14', busyDays: [0, 4] },
  { hour: '17', busyDays: [2] },
  { hour: '20', busyDays: [], freeSlotDay: { dayIndex: 3, label: '20:00' } },
];

export function AuthSplitLayout({
  activeTab = 'login',
  showTabs = true,
  children,
}: AuthSplitLayoutProps) {
  return (
    <div className="flex min-h-[100dvh] w-full overflow-x-clip bg-brand-bg text-brand-navy antialiased">
      {/* Cột trái: Nhận diện StudySync & lưới giờ rảnh chung (vừa khít desktop 1280×800, không cuộn dọc) */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-[100dvh] lg:w-1/2 lg:flex-col lg:justify-between lg:overflow-hidden bg-brand-navy px-10 py-8 xl:px-14 xl:py-10 text-brand-textInverse">
        <Link
          to="/landing"
          className="inline-flex shrink-0 items-center gap-2.5 self-start rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-textInverse/40"
        >
          <img
            src="/studysync-logo.png"
            alt="StudySync Logo"
            className="h-9 w-9 shrink-0 rounded-xl object-contain shadow-sm"
          />
          <span className="font-heading text-base font-bold tracking-[0.06em] text-brand-textInverse">
            STUDYSYNC
          </span>
        </Link>

        <div className="my-auto py-4">
          <h2 className="font-heading text-[30px] xl:text-[38px] font-bold leading-[1.14] tracking-[-0.025em] text-brand-textInverse">
            <span className="block">Một lịch cho cả nhóm,</span>
            <span className="block">không cần poll.</span>
          </h2>

          <p className="mt-3.5 max-w-[44ch] text-[15px] leading-relaxed text-brand-textInverse/75">
            Nhập thời khóa biểu một lần. StudySync tìm giờ học còn trống, giữ hạn chót và chốt buổi
            họp khi cả nhóm cùng rảnh.
          </p>

          {/* Lưới minh họa khung giờ rảnh chung (một điểm nhấn màu cobalt duy nhất) */}
          <div className="mt-7 xl:mt-9 max-w-[500px]" aria-hidden="true">
            <div className="grid grid-cols-[32px_repeat(7,minmax(0,1fr))] items-center gap-1.5 pb-2 text-center text-[11px] font-medium text-brand-textInverse/65">
              <span />
              {PREVIEW_DAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div className="border-t border-white/[0.12]">
              {PREVIEW_ROWS.map((row) => (
                <div
                  key={row.hour}
                  className="grid h-10 xl:h-11 grid-cols-[32px_repeat(7,minmax(0,1fr))] items-center gap-1.5 border-b border-white/10"
                >
                  <span className="tabular-nums text-[11px] font-medium text-brand-textInverse/60">
                    {row.hour}
                  </span>
                  {PREVIEW_DAYS.map((day, dayIndex) => {
                    const isBusy = row.busyDays.includes(dayIndex);
                    const isFreeHighlight = row.freeSlotDay?.dayIndex === dayIndex;
                    return (
                      <div key={`${row.hour}-${day}`} className="flex h-full items-center py-1">
                        {isFreeHighlight ? (
                          <div className="flex h-full w-full items-center justify-center rounded-md bg-brand-primary tabular-nums text-[11px] font-semibold text-brand-textInverse ring-1 ring-inset ring-white/25 shadow-[0_6px_18px_-4px_rgba(7,84,216,0.55)]">
                            {row.freeSlotDay?.label}
                          </div>
                        ) : isBusy ? (
                          <div className="h-full w-full rounded-md border border-white/[0.14] bg-white/[0.10]" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            <p className="mt-3.5 text-xs leading-relaxed text-brand-textInverse/75">
              <strong className="font-semibold tabular-nums text-brand-textInverse">
                Thứ Năm, 20:00–21:00.
              </strong>{' '}
              Khung giờ duy nhất cả 5 thành viên cùng rảnh trong tuần này.
            </p>
          </div>
        </div>

        <div className="grid shrink-0 grid-cols-3 gap-4 border-t border-white/[0.12] pt-4 text-xs">
          <div>
            <p className="text-brand-textInverse/60">Dành cho</p>
            <p className="mt-1 font-medium text-brand-textInverse/90">Người học và nhóm cộng tác</p>
          </div>
          <div>
            <p className="text-brand-textInverse/60">Thời gian</p>
            <p className="mt-1 font-medium tabular-nums text-brand-textInverse/90">
              Giờ Việt Nam, UTC+7
            </p>
          </div>
          <div>
            <p className="text-brand-textInverse/60">Riêng tư</p>
            <p className="mt-1 font-medium text-brand-textInverse/90">
              Nhóm chỉ thấy bận hoặc rảnh
            </p>
          </div>
        </div>
      </aside>

      {/* Cột phải: Vùng biểu mẫu xác thực */}
      <main className="flex flex-1 flex-col items-center justify-center bg-brand-bg px-4 py-5 sm:px-8 sm:py-5">
        <div className="auth-panel-enter w-full max-w-[424px]">
          {/* Thương hiệu gọn trên mobile/tablet (< lg) */}
          <div className="mb-5 flex items-center justify-center lg:hidden">
            <Link
              to="/landing"
              className="inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/30"
            >
              <img
                src="/studysync-logo.png"
                alt="StudySync Logo"
                className="h-9 w-9 shrink-0 rounded-xl object-contain shadow-sm"
              />
              <span className="font-heading text-base font-bold tracking-[0.06em] text-brand-navy">
                STUDYSYNC
              </span>
            </Link>
          </div>

          {showTabs && (
            <nav
              aria-label="Chuyển đổi đăng nhập và đăng ký"
              className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-brand-borderDefault/80 bg-brand-surface/75 p-1"
            >
              <Link
                to="/login"
                aria-current={activeTab === 'login' ? 'page' : undefined}
                className={`press-tactile rounded-lg py-2.5 text-center text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/30 ${
                  activeTab === 'login'
                    ? 'bg-brand-surfaceCard font-semibold text-brand-navy shadow-[0_1px_2px_rgba(16,38,76,0.08)]'
                    : 'font-medium text-brand-slate hover:text-brand-navy'
                }`}
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                aria-current={activeTab === 'register' ? 'page' : undefined}
                className={`press-tactile rounded-lg py-2.5 text-center text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/30 ${
                  activeTab === 'register'
                    ? 'bg-brand-surfaceCard font-semibold text-brand-navy shadow-[0_1px_2px_rgba(16,38,76,0.08)]'
                    : 'font-medium text-brand-slate hover:text-brand-navy'
                }`}
              >
                Đăng ký
              </Link>
            </nav>
          )}

          {children}
        </div>
      </main>
    </div>
  );
}
