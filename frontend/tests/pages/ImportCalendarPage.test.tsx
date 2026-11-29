import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ImportCalendarPage } from '../../src/pages/calendar/ImportCalendarPage';
import { tokenStorage } from '../../src/services/tokenStorage';
import { MAX_IMPORT_FILE_SIZE_BYTES } from '../../src/utils/calendar-import';

const SAMPLE_STANDARD_ICS = fs.readFileSync(
  path.resolve(__dirname, '../../../samples/import/ics/00_valid_standard.ics'),
  'utf-8',
);

function createMockSizedFile(name: string, size: number, content = 'BEGIN:VCALENDAR'): File {
  const file = new File([content], name, { type: 'text/calendar' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

describe('ImportCalendarPage', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    localStorage.clear();
    const futureExpiry = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
    tokenStorage.setAuth(
      'mock-jwt-token',
      { id: 'u1', email: 'hung@student.hcmus.edu.vn', displayName: 'Đào Ngọc Hưng' },
      futureExpiry,
    );
  });

  afterEach(() => {
    localStorage.clear();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('nạp thành công tệp mẫu .ics qua kéo thả (multipart/form-data), hiển thị cảnh báo trùng lịch mềm và điều hướng về lịch', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            importedFileId: 'imp-1',
            fileName: '00_valid_standard.ics',
            totalEvents: 7,
            message: 'Nạp lịch thành công 7 sự kiện',
          },
          warnings: [
            {
              code: 'FIXED_EVENT_OVERLAP',
              message: 'Có sự kiện trong tệp nạp bị trùng thời gian (BR-01)',
              details: [
                {
                  field: 'events[0]',
                  issue: "Sự kiện 'Nhập môn Công nghệ Phần mềm' bị trùng vào ngày 2026-09-07",
                },
              ],
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter initialEntries={['/calendar/import']}>
        <Routes>
          <Route path="/calendar/import" element={<ImportCalendarPage />} />
          <Route path="/calendar" element={<div>Trang Lịch Tuần</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'NHẬP LỊCH' })).toBeInTheDocument();

    const dropzone = screen.getByTestId('ics-dropzone');
    const validFile = new File([SAMPLE_STANDARD_ICS], '00_valid_standard.ics', {
      type: 'text/calendar',
    });

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [validFile],
      },
    });

    expect(screen.getByText('00_valid_standard.ics')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }));

    await waitFor(() => {
      expect(screen.getByText('Nạp thành công 7 sự kiện vào lịch cá nhân')).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const call0 = fetchMock.mock.calls[0];
    expect(String(call0?.[0])).toContain('/events/import/ics');
    const init0 = call0?.[1] as RequestInit;
    expect(init0.method).toBe('POST');
    expect(init0.body).toBeInstanceOf(FormData);
    expect((init0.body as FormData).get('file')).toBeTruthy();

    expect(screen.getByText(/Phát hiện 1 cảnh báo trùng khung giờ/i)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/BR-\d+/i);

    fireEvent.click(screen.getByRole('button', { name: 'Xem trên lịch tuần' }));
    expect(screen.getByText('Trang Lịch Tuần')).toBeInTheDocument();
  });

  it('chặn tệp vượt quá 5 MB ngay tại trình duyệt và cho phép tệp đúng biên 5 MB', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            importedFileId: 'imp-boundary',
            fileName: 'exact_5mb.ics',
            totalEvents: 2,
            message: 'Nạp lịch thành công 2 sự kiện',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter initialEntries={['/calendar/import']}>
        <ImportCalendarPage />
      </MemoryRouter>,
    );

    const fileInput = screen.getByLabelText('Chọn tệp lịch .ics');
    const oversizedFile = createMockSizedFile('too-big.ics', MAX_IMPORT_FILE_SIZE_BYTES + 1);
    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });

    expect(screen.getByRole('alert')).toHaveTextContent('5 MB');
    expect(document.body.textContent).not.toMatch(/BR-\d+/i);
    expect(screen.getByText('Tệp bị từ chối')).toBeInTheDocument();
    expect(screen.getByText('too-big.ics')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    const csvFile = createMockSizedFile('schedule.csv', 1024);
    fireEvent.change(fileInput, { target: { files: [csvFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent('.ics');
    expect(fetchMock).not.toHaveBeenCalled();

    const exactBoundaryFile = createMockSizedFile('exact_5mb.ics', MAX_IMPORT_FILE_SIZE_BYTES);
    fireEvent.change(fileInput, { target: { files: [exactBoundaryFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }));

    await waitFor(() => {
      expect(screen.getByText('Nạp thành công 2 sự kiện vào lịch cá nhân')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('hiển thị bảng tối đa 20 dòng lỗi đầu tiên khi server trả HTTP 422 FILE_INVALID và xử lý 413', async () => {
    const details20 = Array.from({ length: 20 }, (_, i) => ({
      line: i + 5,
      issue: `Sự kiện ở dòng ${i + 5} không hợp lệ (BR-06)`,
    }));

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 'FILE_INVALID',
              message: 'Phát hiện 25 lỗi trong tệp (đang hiển thị 20 lỗi đầu tiên)',
              totalErrors: 25,
              details: details20,
            },
          }),
          { status: 422, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 'FILE_TOO_LARGE',
              message: 'Dung lượng tệp vượt quá giới hạn tối đa 5 MB (BR-05)',
            },
          }),
          { status: 413, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter initialEntries={['/calendar/import']}>
        <ImportCalendarPage />
      </MemoryRouter>,
    );

    const fileInput = screen.getByLabelText('Chọn tệp lịch .ics');
    const badFile = new File(['BEGIN:VCALENDAR'], 'invalid_batch.ics', { type: 'text/calendar' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }));

    await waitFor(() => {
      expect(screen.getByText(/20 dòng lỗi đầu tiên/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/tổng 25 lỗi/i)).toBeInTheDocument();
    expect(screen.getByText('Dòng 5')).toBeInTheDocument();
    expect(screen.getByText('Dòng 24')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/BR-\d+/i);
    // Sau khi server từ chối tệp (422), xóa selectedFile và reset input để có thể chọn lại cùng tệp đã sửa
    expect(screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' })).toBeDisabled();
    expect((fileInput as HTMLInputElement).value).toBe('');

    const secondFile = new File(['BEGIN:VCALENDAR'], 'server_413.ics', { type: 'text/calendar' });
    fireEvent.change(fileInput, { target: { files: [secondFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('5 MB');
    });
    expect(document.body.textContent).not.toMatch(/BR-\d+/i);
    expect(screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' })).toBeDisabled();
  });

  it('hiển thị thông báo tiếng Việt thân thiện khi lỗi mạng (giữ tệp để thử lại) và không gắn nhãn số dòng khi 422 không có details', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 'FILE_INVALID',
              message: 'Tệp lịch không chứa bất kỳ sự kiện nào (BR-06)',
              totalErrors: 1,
            },
          }),
          { status: 422, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter initialEntries={['/calendar/import']}>
        <ImportCalendarPage />
      </MemoryRouter>,
    );

    const fileInput = screen.getByLabelText('Chọn tệp lịch .ics');
    const retryFile = new File(['BEGIN:VCALENDAR\r\nEND:VCALENDAR'], 'empty_cal.ics', {
      type: 'text/calendar',
    });
    fireEvent.change(fileInput, { target: { files: [retryFile] } });

    const submitBtn = screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại mạng và thử lại.',
      );
    });
    expect(document.body.textContent).not.toContain('Failed to fetch');
    // Lỗi mạng giữ nguyên tệp đang chọn để người dùng bấm thử lại ngay
    expect(submitBtn).toBeEnabled();

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Tệp lịch không chứa bất kỳ sự kiện nào');
    });
    expect(screen.getByText('Tệp bị từ chối')).toBeInTheDocument();
    expect(screen.queryByText('1 dòng lỗi')).not.toBeInTheDocument();
    expect(screen.queryByText('Có dòng không hợp lệ, từ chối cả tệp')).not.toBeInTheDocument();
    expect(submitBtn).toBeDisabled();
  });
});
