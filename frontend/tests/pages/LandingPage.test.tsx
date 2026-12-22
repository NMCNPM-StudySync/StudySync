import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { AuthProvider } from '../../src/contexts/AuthContext';
import { LandingPage } from '../../src/pages/landing/LandingPage';

describe('LandingPage (Figma 01 · Landing)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('hiển thị đầy đủ nội dung giới thiệu StudySync và các liên kết điều hướng khi chưa đăng nhập tại /', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: /Cùng rảnh\.\s*Dễ chốt\./i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Vào StudySync' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Xem không gian nhóm' })).toHaveAttribute(
      'href',
      '/groups',
    );
    expect(screen.getByRole('link', { name: 'Bắt đầu sử dụng' })).toHaveAttribute(
      'href',
      '/register',
    );
    expect(screen.getByText('Lịch riêng tư vẫn là của bạn.')).toBeInTheDocument();
  });

  it('cho phép truy cập trực tiếp đường dẫn công khai /landing', () => {
    render(
      <MemoryRouter initialEntries={['/landing']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: /Cùng rảnh\.\s*Dễ chốt\./i }),
    ).toBeInTheDocument();
  });

  it('hiển thị thẻ minh họa lịch tuần và ba trụ cột tính năng', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LandingPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText('Cả nhóm cùng rảnh')).toBeInTheDocument();
    expect(screen.getByText('Lịch tuần và buổi học')).toBeInTheDocument();
    expect(screen.getByText('Người phụ trách và deadline')).toBeInTheDocument();
    expect(screen.getByText('Khung giờ cả nhóm cùng rảnh')).toBeInTheDocument();
  });

  it('hiển thị danh sách lịch tuần mobile không cắt chữ nhãn Lịch học và Giờ nhóm, hai nút CTA nằm chung một hàng', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LandingPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    const primaryCta = screen.getByRole('link', { name: 'Vào StudySync' });
    const secondaryCta = screen.getByRole('link', { name: 'Xem không gian nhóm' });
    expect(primaryCta).toHaveClass('whitespace-nowrap');
    expect(secondaryCta).toHaveClass('whitespace-nowrap');
    expect(primaryCta.parentElement).toBe(secondaryCta.parentElement);
    expect(primaryCta.parentElement).toHaveClass('flex-nowrap');

    const mobilePreview = screen.getByRole('list', {
      name: 'Xem trước lịch tuần trên điện thoại',
    });
    expect(mobilePreview).toHaveClass('sm:hidden');
    expect(within(mobilePreview).getAllByText('Lịch học')).toHaveLength(4);
    expect(within(mobilePreview).getByText('Giờ nhóm')).toBeInTheDocument();
    expect(within(mobilePreview).getByText('08:30')).toBeInTheDocument();
    for (const label of within(mobilePreview).getAllByText(/Lịch học|Giờ nhóm/)) {
      expect(label).not.toHaveClass('truncate');
    }
  });
});
