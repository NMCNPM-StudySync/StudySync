import type { ReactNode } from 'react';

export interface PageHeadingProps {
  children: ReactNode;
  className?: string;
}

/**
 * Tiêu đề H1 chuẩn cho các trang nghiệp vụ (đồng bộ theo LỊCH CỦA TÔI).
 */
export function PageHeading({ children, className = '' }: PageHeadingProps) {
  return (
    <h1
      className={`font-heading text-2xl font-black tracking-tight text-brand-primary uppercase ${className}`.trim()}
    >
      {children}
    </h1>
  );
}
