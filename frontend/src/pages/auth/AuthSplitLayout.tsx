import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface AuthSplitLayoutProps {
  activeTab: 'login' | 'register';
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

export function AuthSplitLayout({ activeTab, children }: AuthSplitLayoutProps) {
  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-brand-bg text-brand-navy antialiased">
      {/* Cột trái: Nền xanh đậm giới thiệu thương hiệu & lưới minh họa giờ rảnh chung (Desktop lg+) */}
      <aside className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-brand-navy px-10 py-10 xl:px-14 xl:py-12 text-brand-textInverse">
        <Link
          to="/landing"
          className="inline-flex items-center gap-2.5 self-start focus:outline-none"
        >
          <img
            src="/studysync-logo.png"
            alt="StudySync Logo"
            className="h-9 w-9 shrink-0 rounded-xl object-contain shadow-sm"
          />
          <span className="font-heading text-lg font-black tracking-wider text-brand-textInverse">
            STUDYSYNC
          </span>
        </Link>

        <div className="my-auto py-8">
          <h2 className="font-heading text-[34px] xl:text-[42px] font-black leading-[1.12] tracking-tight text-brand-textInverse">
            <span className="block">Một lịch cho cả nhóm,</span>
            <span className="block">không cần poll.</span>
          </h2>

          <p className="mt-4 max-w-md text-sm xl:text-[15px] leading-relaxed text-brand-surface/80">
            Nhập thời khóa biểu một lần. StudySync tìm giờ học còn trống, giữ deadline và chốt buổi
            họp khi cả nhóm cùng rảnh.
          </p>

          {/* Lưới minh họa khung giờ rảnh chung 5 thành viên (khớp Figma 02 · Đăng nhập) */}
          <div className="mt-10 max-w-lg" aria-hidden="true">
            <div className="grid grid-cols-[28px_repeat(7,minmax(0,1fr))] items-center gap-1.5 pb-2 text-center text-[11px] font-semibold text-brand-surface/70">
              <span />
              {PREVIEW_DAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div className="border-t border-brand-textInverse/15">
              {PREVIEW_ROWS.map((row) => (
                <div
                  key={row.hour}
                  className="grid h-12 grid-cols-[28px_repeat(7,minmax(0,1fr))] items-center gap-1.5 border-b border-brand-textInverse/15"
                >
                  <span className="text-[10px] font-medium text-brand-surface/55">{row.hour}</span>
                  {PREVIEW_DAYS.map((day, dayIndex) => {
                    const isBusy = row.busyDays.includes(dayIndex);
                    const isFreeHighlight = row.freeSlotDay?.dayIndex === dayIndex;
                    return (
                      <div key={`${row.hour}-${day}`} className="flex h-full items-center py-1">
                        {isFreeHighlight ? (
                          <div className="flex h-full w-full items-center justify-center rounded-md bg-brand-primary text-[11px] font-bold text-brand-textInverse shadow-sm">
                            {row.freeSlotDay?.label}
                          </div>
                        ) : isBusy ? (
                          <div className="h-full w-full rounded-md border border-brand-textInverse/15 bg-brand-slate/65" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-brand-surface/75">
              <strong className="font-bold text-brand-textInverse">Thứ Năm, 20:00–21:00.</strong>{' '}
              Khung giờ duy nhất cả 5 thành viên cùng rảnh trong tuần này.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-brand-textInverse/15 pt-5 text-xs">
          <div>
            <p className="text-brand-surface/60">Dành cho</p>
            <p className="mt-1 font-medium text-brand-surface/90">Người học và nhóm cộng tác</p>
          </div>
          <div>
            <p className="text-brand-surface/60">Thời gian</p>
            <p className="mt-1 font-medium text-brand-surface/90">Giờ Việt Nam, UTC+7</p>
          </div>
          <div>
            <p className="text-brand-surface/60">Riêng tư</p>
            <p className="mt-1 font-medium text-brand-surface/90">Nhóm chỉ thấy bận hoặc rảnh</p>
          </div>
        </div>
      </aside>

      {/* Cột phải: Vùng biểu mẫu Đăng nhập / Đăng ký */}
      <main className="flex flex-1 flex-col items-center justify-center bg-brand-bg px-4 py-8 sm:px-8">
        <div className="w-full max-w-[380px]">
          {/* Thương hiệu gọn trên mobile/tablet (< lg) */}
          <div className="mb-6 flex items-center justify-center lg:hidden">
            <Link to="/landing" className="inline-flex items-center gap-2.5 focus:outline-none">
              <img
                src="/studysync-logo.png"
                alt="StudySync Logo"
                className="h-9 w-9 shrink-0 rounded-xl object-contain shadow-sm"
              />
              <span className="font-heading text-lg font-black tracking-wider text-brand-navy">
                STUDYSYNC
              </span>
            </Link>
          </div>

          {/* Thanh chuyển đổi 2 tab Đăng nhập | Đăng ký */}
          <nav
            aria-label="Chuyển đổi đăng nhập và đăng ký"
            className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-brand-borderDefault/70 bg-brand-surface/75 p-1"
          >
            <Link
              to="/login"
              aria-current={activeTab === 'login' ? 'page' : undefined}
              className={`rounded-lg py-2 text-center text-xs sm:text-sm transition-colors ${
                activeTab === 'login'
                  ? 'bg-brand-surfaceCard font-bold text-brand-navy shadow-sm'
                  : 'font-semibold text-brand-slate hover:text-brand-navy'
              }`}
            >
              Đăng nhập
            </Link>
            <Link
              to="/register"
              aria-current={activeTab === 'register' ? 'page' : undefined}
              className={`rounded-lg py-2 text-center text-xs sm:text-sm transition-colors ${
                activeTab === 'register'
                  ? 'bg-brand-surfaceCard font-bold text-brand-navy shadow-sm'
                  : 'font-semibold text-brand-slate hover:text-brand-navy'
              }`}
            >
              Đăng ký
            </Link>
          </nav>

          {children}
        </div>
      </main>
    </div>
  );
}
