import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { NotificationBell } from '../NotificationBell';
import { ReminderToast } from '../ReminderToast';
import { UserAvatar } from '../ui';

interface NavItem {
  to: string;
  label: string;
  icon: (active: boolean, inverse?: boolean) => React.ReactNode;
}

function getNavIconClass(active: boolean, inverse?: boolean): string {
  if (inverse) return 'h-5 w-5 shrink-0 transition-colors text-brand-textInverse';
  return `h-5 w-5 shrink-0 transition-colors ${active ? 'text-brand-primary' : 'text-brand-muted'}`;
}

const navItems: NavItem[] = [
  {
    to: '/calendar',
    label: 'Lịch',
    icon: (active: boolean, inverse?: boolean) => (
      <svg
        className={getNavIconClass(active, inverse)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="4" width="18" height="18" rx="3.5" />
        <line x1="16" y1="2" x2="16" y2="5" />
        <line x1="8" y1="2" x2="8" y2="5" />
        <line x1="3" y1="9.5" x2="21" y2="9.5" />
        <line x1="7.5" y1="13.5" x2="9.5" y2="13.5" />
        <line x1="14.5" y1="13.5" x2="16.5" y2="13.5" />
        <line x1="7.5" y1="17.5" x2="9.5" y2="17.5" />
      </svg>
    ),
  },
  {
    to: '/groups',
    label: 'Nhóm',
    icon: (active: boolean, inverse?: boolean) => (
      <svg
        className={getNavIconClass(active, inverse)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    to: '/scheduler',
    label: 'Xếp lịch',
    icon: (active: boolean, inverse?: boolean) => (
      <svg
        className={getNavIconClass(active, inverse)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="9" />
        <polyline points="12 7 12 12 15 15" />
      </svg>
    ),
  },
  {
    to: '/meetings',
    label: 'Giờ chung',
    icon: (active: boolean, inverse?: boolean) => (
      <svg
        className={getNavIconClass(active, inverse)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="4" y="3" width="16" height="18" rx="3" />
        <line x1="8" y1="8" x2="16" y2="8" />
        <polyline points="9 13.5 11 15.5 15.5 11" />
      </svg>
    ),
  },
  {
    to: '/kanban',
    label: 'Kanban',
    icon: (active: boolean, inverse?: boolean) => (
      <svg
        className={getNavIconClass(active, inverse)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3.5" y="4" width="4" height="16" rx="2" />
        <rect x="10" y="4" width="4" height="12" rx="2" />
        <rect x="16.5" y="4" width="4" height="8" rx="2" />
      </svg>
    ),
  },
  {
    to: '/stats',
    label: 'Thống kê',
    icon: (active: boolean, inverse?: boolean) => (
      <svg
        className={getNavIconClass(active, inverse)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.1}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="6" y1="20" x2="6" y2="14" />
        <line x1="12" y1="20" x2="12" y2="8" />
        <line x1="18" y1="20" x2="18" y2="3" />
      </svg>
    ),
  },
];

function isNavItemActive(itemTo: string, pathname: string): boolean {
  const isGroupMeetingsPath = /^\/groups\/[^/]+\/meetings(\/|$)/.test(pathname);
  const isGroupKanbanPath = /^\/groups\/[^/]+\/kanban(\/|$)/.test(pathname);

  if (itemTo === '/calendar' && (pathname === '/' || pathname === '/calendar')) {
    return true;
  }
  if (itemTo === '/meetings') {
    return pathname === '/meetings' || pathname.startsWith('/meetings/') || isGroupMeetingsPath;
  }
  if (itemTo === '/kanban') {
    return pathname === '/kanban' || pathname.startsWith('/kanban/') || isGroupKanbanPath;
  }
  if (itemTo === '/groups' && (isGroupMeetingsPath || isGroupKanbanPath)) {
    return false;
  }
  return pathname === itemTo || pathname.startsWith(`${itemTo}/`);
}

const MOBILE_ICON_SLOT_PX = 44;
const MOBILE_ICON_GAP_PX = 4;
const MOBILE_JSDOM_FALLBACK_VISIBLE = 4;

export function Header() {
  const location = useLocation();
  const { user } = useAuth();
  const notificationController = useNotifications({ enabled: Boolean(user) });
  const userName = user?.displayName ?? 'Tài khoản';
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [isInitialMount, setIsInitialMount] = useState(true);
  const [mobileMorePath, setMobileMorePath] = useState<string | null>(null);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileVisibleCount, setMobileVisibleCount] = useState<number>(
    MOBILE_JSDOM_FALLBACK_VISIBLE,
  );
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const navRef = useRef<HTMLElement | null>(null);
  const mobileCardRef = useRef<HTMLDivElement | null>(null);
  const mobileNavRef = useRef<HTMLElement | null>(null);

  const mobilePrimaryItems = navItems.slice(0, mobileVisibleCount);
  const mobileSecondaryItems = navItems.slice(mobileVisibleCount);
  const hasMobileOverflow = mobileSecondaryItems.length > 0;
  const mobileMoreOpen = hasMobileOverflow && mobileMorePath === location.pathname;
  const isMobileSecondaryActive = mobileSecondaryItems.some((item) =>
    isNavItemActive(item.to, location.pathname),
  );
  const activeMobileSecondaryItem = mobileSecondaryItems.find((item) =>
    isNavItemActive(item.to, location.pathname),
  );

  const measureMobileNavCapacity = useCallback(() => {
    const el = mobileNavRef.current;
    if (!el) return;
    const width = el.clientWidth;
    if (width <= 0) {
      setMobileVisibleCount(MOBILE_JSDOM_FALLBACK_VISIBLE);
      return;
    }
    const maxSlots = Math.floor(
      (width + MOBILE_ICON_GAP_PX) / (MOBILE_ICON_SLOT_PX + MOBILE_ICON_GAP_PX),
    );
    if (maxSlots >= navItems.length) {
      setMobileVisibleCount(navItems.length);
    } else {
      setMobileVisibleCount(Math.max(1, maxSlots - 1));
    }
  }, []);

  useLayoutEffect(() => {
    measureMobileNavCapacity();
    let ro: ResizeObserver | null = null;
    if (mobileNavRef.current && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measureMobileNavCapacity);
      ro.observe(mobileNavRef.current);
    }
    window.addEventListener('resize', measureMobileNavCapacity);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', measureMobileNavCapacity);
    };
  }, [measureMobileNavCapacity]);

  useEffect(() => {
    if (!mobileMoreOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (mobileCardRef.current && !mobileCardRef.current.contains(event.target as Node)) {
        setMobileMorePath(null);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMorePath(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [mobileMoreOpen]);

  // Xác định tab đang active dựa trên pathname hiện tại (hỗ trợ cả route con của cả 6 tab)
  const activeIndex = navItems.findIndex((item) => isNavItemActive(item.to, location.pathname));

  const isHoveringOther = hoveredIndex !== null && hoveredIndex !== activeIndex;
  const targetIndex = hoveredIndex !== null ? hoveredIndex : activeIndex;

  const [pillStyle, setPillStyle] = useState<{
    left: number;
    width: number;
    opacity: number;
  }>({ left: 0, width: 0, opacity: 0 });

  useEffect(() => {
    let isCancelled = false;

    const updatePill = () => {
      if (isCancelled) return;
      if (targetIndex === -1) {
        setPillStyle((prev) => ({ ...prev, opacity: 0 }));
        return;
      }
      const el = itemRefs.current[targetIndex];
      if (el) {
        setPillStyle({
          left: el.offsetLeft,
          width: el.offsetWidth,
          opacity: 1,
        });
      }
    };

    updatePill();
    const rafId = requestAnimationFrame(updatePill);

    // Đo lại chính xác khi Google Fonts tải hoàn tất
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!isCancelled) updatePill();
      });
    }

    if (isInitialMount) {
      const timer = setTimeout(() => {
        if (!isCancelled) setIsInitialMount(false);
      }, 60);
      return () => {
        isCancelled = true;
        cancelAnimationFrame(rafId);
        clearTimeout(timer);
      };
    }

    return () => {
      isCancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [targetIndex, location.pathname, isInitialMount]);

  // Tự động đo lại kích thước viên pill khi khung nav co giãn hoặc đổi breakpoint
  useEffect(() => {
    const updatePill = () => {
      if (targetIndex === -1) {
        setPillStyle((prev) => ({ ...prev, opacity: 0 }));
        return;
      }
      const el = itemRefs.current[targetIndex];
      if (el) {
        setPillStyle({
          left: el.offsetLeft,
          width: el.offsetWidth,
          opacity: 1,
        });
      }
    };

    let ro: ResizeObserver | null = null;
    if (navRef.current && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        updatePill();
      });
      ro.observe(navRef.current);
    }

    window.addEventListener('resize', updatePill);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updatePill);
    };
  }, [targetIndex]);

  return (
    <header className="relative md:sticky md:top-0 z-50 w-full px-3 pt-2 md:px-6 md:pt-5 lg:px-8">
      {/* 1. GIAO DIỆN HEADER TRÊN MOBILE (Gọn 1 hàng điều hướng + menu Thêm) */}
      <div
        ref={mobileCardRef}
        data-testid="mobile-header-card"
        className="block md:hidden relative z-30 mx-auto max-w-md rounded-2xl border border-brand-surface bg-white/95 px-3 py-2 shadow-prototype backdrop-blur-md"
      >
        {/* Hàng 1: Logo StudySync + Tìm kiếm + Chuông thông báo + Avatar TK */}
        <div className="flex items-center justify-between gap-2">
          <Link to="/calendar" className="flex min-w-0 items-center space-x-2 focus:outline-none">
            <img
              src="/studysync-logo.png"
              alt="StudySync Logo"
              className="h-7 w-7 shrink-0 rounded-lg object-contain shadow-sm"
            />
            <span className="font-heading text-sm min-[360px]:text-base font-black tracking-wide text-brand-navy truncate">
              STUDYSYNC
            </span>
          </Link>

          <div className="flex shrink-0 items-center space-x-1.5">
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen((prev) => !prev);
                setMobileMorePath(null);
              }}
              aria-label="Tìm kiếm trên di động"
              aria-expanded={mobileSearchOpen}
              className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-primary/20 ${
                mobileSearchOpen
                  ? 'border-brand-primary bg-brand-primary text-brand-textInverse'
                  : 'border-brand-surface bg-brand-bg/70 text-brand-slate hover:bg-brand-surface'
              }`}
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>

            <NotificationBell size="sm" controller={notificationController} />

            {/* Hồ sơ người dùng lấy từ AuthContext */}
            <Link
              to="/profile"
              aria-label="Hồ sơ người dùng"
              title={`Hồ sơ người dùng (${userName})`}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-brand-surface bg-brand-surface/70 shadow-sm hover:bg-brand-surface transition-colors focus:outline-none focus:ring-2 focus:ring-brand-primary/20 overflow-hidden"
            >
              <UserAvatar
                displayName={user?.displayName}
                avatarUrl={user?.avatarUrl}
                className="h-8 w-8 rounded-full text-xs"
              />
            </Link>
          </div>
        </div>

        {/* Hàng 2: Thanh điều hướng 1 hàng co giãn theo chiều rộng thực tế (đủ 6 icon khi vừa, thiếu chỗ mới gom vào nút ...) */}
        <nav
          ref={mobileNavRef}
          aria-label="Thanh điều hướng di động"
          className="mt-1.5 flex items-center justify-between gap-1 border-t border-brand-bg pt-1.5"
        >
          {mobilePrimaryItems.map((item) => {
            const isActive = isNavItemActive(item.to, location.pathname);

            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                title={item.label}
                className={`flex h-10 min-w-[44px] flex-1 items-center justify-center rounded-xl transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/30 ${
                  isActive
                    ? 'bg-brand-primary text-brand-textInverse shadow-sm'
                    : 'text-brand-navy/80 hover:bg-brand-surface/40 hover:text-brand-primary'
                }`}
              >
                <span aria-hidden="true" className="shrink-0 [&_svg]:h-5 [&_svg]:w-5">
                  {item.icon(isActive, isActive)}
                </span>
              </Link>
            );
          })}

          {hasMobileOverflow && (
            <button
              type="button"
              onClick={() => {
                setMobileMorePath((prev) =>
                  prev === location.pathname ? null : location.pathname,
                );
                setMobileSearchOpen(false);
              }}
              aria-expanded={mobileMoreOpen}
              aria-haspopup="menu"
              aria-label={
                activeMobileSecondaryItem
                  ? `Mở thêm module (đang chọn: ${activeMobileSecondaryItem.label})`
                  : 'Mở thêm module'
              }
              title={activeMobileSecondaryItem ? activeMobileSecondaryItem.label : 'Thêm module'}
              className={`relative flex h-10 min-w-[44px] flex-1 items-center justify-center rounded-xl transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/30 ${
                isMobileSecondaryActive || mobileMoreOpen
                  ? 'bg-brand-primary text-brand-textInverse shadow-sm'
                  : 'text-brand-navy/80 hover:bg-brand-surface/40 hover:text-brand-primary'
              }`}
            >
              <svg
                className="h-5 w-5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.1}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="5" cy="12" r="1.5" />
                <circle cx="12" cy="12" r="1.5" />
                <circle cx="19" cy="12" r="1.5" />
              </svg>
              {isMobileSecondaryActive && !mobileMoreOpen && (
                <span
                  aria-hidden="true"
                  className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-brand-textInverse"
                />
              )}
            </button>
          )}
        </nav>

        {/* Menu mở rộng chỉ hiển thị biểu tượng cho các module không vừa chiều rộng */}
        {hasMobileOverflow && (
          <div
            role="menu"
            aria-label="Các module mở rộng"
            className={
              mobileMoreOpen
                ? 'mt-2 flex flex-wrap items-center gap-1.5 border-t border-brand-bg pt-2'
                : 'hidden'
            }
          >
            {mobileSecondaryItems.map((item) => {
              const isActive = isNavItemActive(item.to, location.pathname);

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  role="menuitem"
                  aria-label={item.label}
                  title={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setMobileMorePath(null)}
                  className={`flex h-10 min-w-[44px] flex-1 items-center justify-center rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/30 ${
                    isActive
                      ? 'bg-brand-primary text-brand-textInverse shadow-sm'
                      : 'bg-brand-bg/60 text-brand-navy hover:bg-brand-surface/60 hover:text-brand-primary'
                  }`}
                >
                  <span aria-hidden="true" className="shrink-0 [&_svg]:h-5 [&_svg]:w-5">
                    {item.icon(isActive, isActive)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}

        {/* Giữ tên người dùng cắt gọn phục vụ kiểm tra BR-08 không làm tăng chiều cao Header */}
        <span className="sr-only truncate" title={userName}>
          {userName}
        </span>

        {/* Thanh tìm kiếm mở rộng khi bấm biểu tượng kính lúp */}
        {mobileSearchOpen && (
          <div className="relative mt-2 border-t border-brand-bg pt-2">
            <div className="pointer-events-none absolute inset-y-0 left-0 top-2 flex items-center pl-3 text-brand-muted">
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            <input
              type="text"
              autoFocus
              aria-label="Ô tìm kiếm trên di động"
              placeholder="Tìm môn học, tuần, thành viên"
              className="h-9 w-full rounded-xl border border-brand-borderDefault bg-brand-bg/50 pl-9 pr-3 font-sans text-xs text-brand-navy placeholder-brand-muted/70 focus:border-brand-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            />
          </div>
        )}
      </div>

      {/* 2. GIAO DIỆN HEADER TRÊN DESKTOP (Thanh nổi 76px + Viên thuốc Stripe lướt mượt mà) */}
      <div className="hidden md:flex mx-auto h-[76px] max-w-7xl items-center justify-between rounded-2xl border border-brand-surface bg-white/95 px-4 lg:px-6 shadow-prototype backdrop-blur-md">
        {/* Brand / Logo 3D sạch, không sọc, kích thước 42×42px với phông Zalando Sans Expanded */}
        <Link
          to="/calendar"
          className="flex items-center space-x-2.5 lg:space-x-3.5 shrink-0 focus:outline-none"
        >
          <img
            src="/studysync-logo.png"
            alt="StudySync Logo"
            className="h-9 w-9 lg:h-[42px] lg:w-[42px] rounded-xl object-contain shadow-sm"
          />
          <span className="hidden min-[900px]:inline font-heading text-lg lg:text-xl font-black tracking-wider text-brand-navy">
            STUDYSYNC
          </span>
        </Link>

        {/* Thanh chuyển đổi Module với hiệu ứng viên thuốc lướt mượt chuẩn Stripe */}
        <nav
          ref={navRef}
          aria-label="Thanh điều hướng chính"
          onMouseLeave={() => setHoveredIndex(null)}
          className="relative flex items-center space-x-1 lg:space-x-1.5 shrink-0"
        >
          {/* Vệt màu viên thuốc lướt theo: xanh đậm ở mục đang chọn, xanh nhạt khi rê qua mục khác */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 left-0 h-10 rounded-xl shadow-sm ${
              isHoveringOther ? 'bg-brand-surface' : 'bg-brand-primary'
            } ${
              isInitialMount ? '' : 'transition-all duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]'
            }`}
            style={{
              transform: `translateX(${pillStyle.left}px)`,
              width: `${pillStyle.width}px`,
              opacity: pillStyle.opacity,
            }}
          />

          {navItems.map((item, index) => {
            const isActive = activeIndex === index;
            const isPillTarget = targetIndex === index;

            return (
              <Link
                key={item.to}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                title={item.label}
                onMouseEnter={() => setHoveredIndex(index)}
                onFocus={() => setHoveredIndex(index)}
                onBlur={() => setHoveredIndex(null)}
                className={`group relative z-10 flex h-10 items-center justify-center rounded-xl px-2 sm:px-2.5 lg:px-3 transition-colors duration-200 focus:outline-none ${
                  isActive && !isPillTarget
                    ? 'bg-brand-primary text-brand-textInverse font-semibold shadow-sm'
                    : isActive
                      ? 'text-brand-textInverse font-semibold'
                      : isPillTarget
                        ? 'text-brand-primary font-semibold'
                        : 'text-brand-muted hover:text-brand-primary'
                }`}
              >
                <span className="shrink-0 transition-transform duration-200 group-hover:scale-105">
                  {item.icon(isPillTarget || isActive, isActive)}
                </span>
                {isActive && (
                  <span className="ml-1.5 lg:ml-2 font-sans text-[13px] lg:text-[14px] font-semibold text-brand-textInverse whitespace-nowrap">
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Cụm công cụ bên phải: Ô tìm kiếm, Chuông thông báo, Hồ sơ người dùng */}
        <div className="flex items-center space-x-2 sm:space-x-2.5 lg:space-x-4 shrink-0">
          {/* Ô tìm kiếm: "Tìm môn, tuần" */}
          <div className="relative">
            <input
              type="text"
              aria-label="Tìm kiếm môn học, tuần"
              placeholder="Tìm môn, tuần"
              className="h-10 w-28 md:w-32 lg:w-44 xl:w-52 rounded-full border border-brand-surface bg-brand-bg/70 px-3.5 lg:px-4 font-sans text-[13px] lg:text-[14px] text-brand-navy placeholder-brand-muted/70 transition-all duration-200 focus:w-36 md:focus:w-36 lg:focus:w-52 xl:focus:w-56 focus:border-brand-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            />
          </div>

          {/* Nút Chuông thông báo */}
          <NotificationBell size="md" controller={notificationController} />

          {/* Hồ sơ người dùng lấy từ AuthContext */}
          <Link
            to="/profile"
            aria-label="Hồ sơ người dùng"
            title={`Hồ sơ người dùng (${userName})`}
            className="flex min-w-0 xl:max-w-[200px] items-center space-x-2 rounded-2xl border border-brand-surface bg-white p-1 xl:py-1.5 xl:pl-2 xl:pr-3.5 shadow-sm hover:bg-brand-surface/40 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
          >
            <UserAvatar
              displayName={user?.displayName}
              avatarUrl={user?.avatarUrl}
              className="h-8 w-8 rounded-xl text-xs"
            />
            <div className="hidden xl:block min-w-0 flex-1 text-left">
              <p className="truncate font-sans text-[13px] font-bold leading-tight text-brand-navy">
                {userName}
              </p>
              <p className="truncate font-sans text-[11px] font-normal leading-tight text-brand-muted">
                Hồ sơ cá nhân
              </p>
            </div>
            <svg
              className="hidden xl:block h-4 w-4 text-brand-muted shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>

      <ReminderToast controller={notificationController} />
    </header>
  );
}
