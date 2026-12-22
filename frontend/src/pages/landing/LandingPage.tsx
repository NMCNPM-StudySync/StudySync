import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/useAuth';

interface PreviewBlock {
  dayIndex: number;
  rowIndex: number;
  time: string;
  label: string;
  highlighted?: boolean;
}

const PREVIEW_DAYS = ['T2', 'T3', 'T4', 'T5', 'T6'];
const PREVIEW_HOURS = ['08', '10', '12', '14', '16'];
const PREVIEW_BLOCKS: PreviewBlock[] = [
  { dayIndex: 0, rowIndex: 0, time: '09:00', label: 'Lịch học' },
  { dayIndex: 1, rowIndex: 1, time: '10:30', label: 'Lịch học' },
  { dayIndex: 2, rowIndex: 2, time: '14:00', label: 'Lịch học' },
  { dayIndex: 3, rowIndex: 0, time: '08:30', label: 'Giờ nhóm', highlighted: true },
  { dayIndex: 4, rowIndex: 1, time: '13:00', label: 'Lịch học' },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const enterAppPath = isAuthenticated ? '/calendar' : '/login';
  const startPath = isAuthenticated ? '/calendar' : '/register';

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-brand-bg text-brand-navy antialiased">
      {/* Thanh điều hướng đầu trang */}
      <header className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-borderDefault py-4 sm:py-5">
          <Link to="/landing" className="flex items-center gap-2.5 focus:outline-none">
            <img
              src="/studysync-logo.png"
              alt="StudySync Logo"
              className="h-9 w-9 shrink-0 rounded-xl object-contain shadow-sm"
            />
            <span className="font-heading text-base sm:text-lg font-black tracking-wider text-brand-navy">
              STUDYSYNC
            </span>
          </Link>

          <nav
            aria-label="Điều hướng giới thiệu"
            className="flex flex-wrap items-center gap-4 sm:gap-6"
          >
            <a
              href="#khong-gian"
              className="text-xs sm:text-sm font-semibold text-brand-slate transition-colors hover:text-brand-primary"
            >
              Không gian
            </a>
            <a
              href="#quyen-rieng-tu"
              className="text-xs sm:text-sm font-semibold text-brand-slate transition-colors hover:text-brand-primary"
            >
              Quyền riêng tư
            </a>
            <Link
              to={enterAppPath}
              className="text-xs sm:text-sm font-semibold text-brand-navy transition-colors hover:text-brand-primary"
            >
              {isAuthenticated ? 'Vào ứng dụng' : 'Đăng nhập'}
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-8 px-4 pt-6 pb-12 sm:space-y-12 sm:px-6 sm:pt-8">
        {/* Khối Hero chính */}
        <section className="rounded-3xl bg-brand-navy p-5 text-brand-textInverse shadow-prototype sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="min-w-0 space-y-5 lg:col-span-6">
              <h1 className="font-heading text-3xl font-black leading-[1.1] tracking-tight sm:text-5xl">
                <span className="block text-brand-textInverse">Cùng rảnh.</span>
                <span className="block text-brand-borderDefault">Dễ chốt.</span>
              </h1>

              <p className="max-w-md text-sm leading-relaxed text-brand-surface/90 sm:text-base">
                StudySync gom lịch học, deadline và thời gian rảnh của nhóm vào một nhịp làm việc
                chung. Chọn giờ họp phù hợp mà không cần hỏi từng người.
              </p>

              <div className="flex flex-nowrap items-center gap-2 pt-1 sm:flex-wrap sm:gap-3">
                <Link
                  to={enterAppPath}
                  className="inline-flex h-10 flex-auto items-center justify-center whitespace-nowrap rounded-xl bg-brand-surfaceCard px-3 text-xs font-bold text-brand-navy shadow-sm transition-colors hover:bg-brand-surface sm:h-11 sm:flex-none sm:px-5 sm:text-sm"
                >
                  Vào StudySync
                </Link>
                <Link
                  to="/groups"
                  className="inline-flex h-10 flex-auto items-center justify-center whitespace-nowrap rounded-xl border border-brand-surface/35 px-3 text-xs font-semibold text-brand-textInverse transition-colors hover:bg-brand-slate/60 sm:h-11 sm:flex-none sm:px-5 sm:text-sm"
                >
                  Xem không gian nhóm
                </Link>
              </div>

              <p className="text-xs text-brand-surface/75">
                Lịch riêng tư chỉ hiển thị trạng thái bận hoặc rảnh.
              </p>
            </div>

            {/* Thẻ minh họa Lịch tuần & Giờ nhóm */}
            <div className="min-w-0 lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-brand-borderDefault/70 bg-brand-surfaceCard text-brand-navy shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-borderDefault/60 px-4 py-3.5 sm:px-5">
                  <div>
                    <h2 className="font-heading text-sm font-bold text-brand-navy sm:text-base">
                      Lịch tuần
                    </h2>
                    <p className="text-xs text-brand-muted">Thứ Hai - Thứ Sáu</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary">
                    <span className="h-2 w-2 rounded-full bg-brand-primary" aria-hidden="true" />
                    Cả nhóm cùng rảnh
                  </span>
                </div>

                <div className="px-3.5 py-3.5 sm:px-5 sm:py-4">
                  {/* Danh sách lịch tuần gọn cho mobile (<640px) để đọc trọn chữ, không tràn ngang */}
                  <ul
                    className="space-y-2 sm:hidden"
                    aria-label="Xem trước lịch tuần trên điện thoại"
                  >
                    {PREVIEW_DAYS.map((day, dayIndex) => {
                      const dayBlocks = PREVIEW_BLOCKS.filter((item) => item.dayIndex === dayIndex);
                      return (
                        <li
                          key={`mobile-preview-${day}`}
                          className="flex items-center gap-2.5 rounded-lg border border-brand-borderDefault/50 bg-brand-bg/45 px-2.5 py-2"
                        >
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-brand-surfaceCard text-[11px] font-bold text-brand-slate">
                            {day}
                          </span>
                          {dayBlocks.length > 0 ? (
                            <div className="min-w-0 flex-1 space-y-1">
                              {dayBlocks.map((block) => (
                                <div
                                  key={`mobile-block-${day}-${block.time}-${block.label}`}
                                  className={`flex min-w-0 items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs leading-tight ${
                                    block.highlighted
                                      ? 'bg-brand-primary text-brand-textInverse shadow-sm'
                                      : 'border border-brand-borderDefault/70 bg-brand-surface text-brand-navy'
                                  }`}
                                >
                                  <span className="font-semibold">{block.label}</span>
                                  <span className="shrink-0 font-bold tabular-nums opacity-95">
                                    {block.time}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-brand-muted">Trống</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>

                  {/* Lưới 5 cột cho tablet & desktop (>=640px) */}
                  <div className="hidden overflow-x-auto sm:block">
                    <div className="min-w-[260px]">
                      <div className="grid grid-cols-[28px_repeat(5,minmax(0,1fr))] gap-1 pb-2 text-center text-[11px] font-bold text-brand-slate">
                        <span />
                        {PREVIEW_DAYS.map((day) => (
                          <span key={day}>{day}</span>
                        ))}
                      </div>

                      <div className="space-y-1">
                        {PREVIEW_HOURS.map((hour, rowIndex) => (
                          <div
                            key={hour}
                            className="grid grid-cols-[28px_repeat(5,minmax(0,1fr))] gap-1"
                          >
                            <span className="pr-1 pt-1 text-right text-[10px] font-medium text-brand-muted">
                              {hour}
                            </span>
                            {PREVIEW_DAYS.map((day, dayIndex) => {
                              const block = PREVIEW_BLOCKS.find(
                                (item) => item.dayIndex === dayIndex && item.rowIndex === rowIndex,
                              );
                              return (
                                <div
                                  key={`${hour}-${day}`}
                                  className="min-h-[42px] rounded-md border border-brand-borderDefault/40 bg-brand-bg/35 p-1"
                                >
                                  {block && (
                                    <div
                                      className={`rounded-md px-1.5 py-1 text-[10px] leading-tight ${
                                        block.highlighted
                                          ? 'bg-brand-primary text-brand-textInverse shadow-sm'
                                          : 'border border-brand-borderDefault/70 bg-brand-surface text-brand-navy'
                                      }`}
                                    >
                                      <div className="font-bold">{block.time}</div>
                                      <div className="truncate opacity-90">{block.label}</div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-borderDefault/60 bg-brand-bg/50 px-4 py-2.5 text-[11px] text-brand-slate sm:px-5">
                  <span>
                    <strong className="text-brand-navy">Thứ Năm · 08:30</strong> - nhóm có thể bắt
                    đầu cùng nhau
                  </span>
                  <span className="text-brand-muted">Thời khóa biểu · Giờ chung</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Dải tóm tắt 3 trụ cột */}
        <section
          aria-label="Ba nhóm tính năng cốt lõi"
          className="grid grid-cols-1 divide-y divide-brand-borderDefault/70 rounded-2xl border border-brand-borderDefault bg-brand-surface/55 shadow-sm md:grid-cols-3 md:divide-x md:divide-y-0"
        >
          <div className="p-4 sm:p-5">
            <p className="text-xs text-brand-muted">Cá nhân</p>
            <p className="mt-1 font-heading text-sm font-bold text-brand-navy">
              Lịch tuần và buổi học
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-brand-muted">Công việc</p>
            <p className="mt-1 font-heading text-sm font-bold text-brand-navy">
              Người phụ trách và deadline
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-brand-muted">Cộng tác</p>
            <p className="mt-1 font-heading text-sm font-bold text-brand-navy">
              Khung giờ cả nhóm cùng rảnh
            </p>
          </div>
        </section>

        {/* Mục Không gian */}
        <section id="khong-gian" className="space-y-6 pt-2">
          <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-12">
            <h2 className="font-heading text-2xl font-bold leading-tight text-brand-navy sm:text-3xl md:col-span-6">
              Một nhịp chung cho cả nhóm
            </h2>
            <p className="text-sm leading-relaxed text-brand-slate md:col-span-6">
              Lịch cá nhân, lịch họp và việc nhóm luôn nằm trong cùng một không gian để mọi người
              biết bước tiếp theo.
            </p>
          </div>

          <div className="grid grid-cols-1 divide-y divide-brand-borderDefault/70 border-y border-brand-borderDefault/70 md:grid-cols-3 md:divide-x md:divide-y-0">
            <div className="space-y-2 py-5 md:pr-6">
              <h3 className="font-heading text-base font-bold text-brand-navy">Sắp xếp lịch học</h3>
              <p className="text-sm leading-relaxed text-brand-slate">
                Xem lịch theo tuần, thêm buổi học và nắm những khoảng thời gian còn trống.
              </p>
            </div>
            <div className="space-y-2 py-5 md:px-6">
              <h3 className="font-heading text-base font-bold text-brand-navy">
                Chọn giờ họp phù hợp
              </h3>
              <p className="text-sm leading-relaxed text-brand-slate">
                Đối chiếu thời gian của các thành viên trước khi thống nhất buổi làm việc.
              </p>
            </div>
            <div className="space-y-2 py-5 md:pl-6">
              <h3 className="font-heading text-base font-bold text-brand-navy">
                Theo dõi việc nhóm
              </h3>
              <p className="text-sm leading-relaxed text-brand-slate">
                Biết ai đang phụ trách, việc nào tiếp theo và deadline đang đến gần.
              </p>
            </div>
          </div>
        </section>

        {/* Mục Quyền riêng tư (BR-02) */}
        <section
          id="quyen-rieng-tu"
          className="flex flex-col items-start justify-between gap-5 rounded-2xl bg-brand-navy p-6 text-brand-textInverse shadow-prototype md:flex-row md:items-center sm:p-8"
        >
          <div className="grid flex-1 grid-cols-1 items-center gap-3 md:grid-cols-12">
            <h2 className="font-heading text-lg font-bold text-brand-textInverse sm:text-xl md:col-span-5">
              Lịch riêng tư vẫn là của bạn.
            </h2>
            <p className="text-xs leading-relaxed text-brand-surface/85 sm:text-sm md:col-span-7">
              Khi chia sẻ lịch với nhóm, thành viên chỉ thấy bạn bận hay rảnh. Tên sự kiện cá nhân
              vẫn được giữ riêng.
            </p>
          </div>

          <Link
            to={startPath}
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-brand-surfaceCard px-5 text-xs sm:text-sm font-bold text-brand-navy shadow-sm transition-colors hover:bg-brand-surface"
          >
            Bắt đầu sử dụng
          </Link>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 border-t border-brand-borderDefault/70 px-4 py-5 text-xs text-brand-muted sm:px-6">
        <span>StudySync</span>
        <span>Lịch học và công việc nhóm, gọn trong một nơi.</span>
      </footer>
    </div>
  );
}

export default LandingPage;
