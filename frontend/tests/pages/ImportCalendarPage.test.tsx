import fs from 'node:fs';
import path from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ImportCalendarPage } from '../../src/pages/calendar/ImportCalendarPage';
import { resetCalendarImportStoreForTesting } from '../../src/services/calendarImportState';
import { tokenStorage } from '../../src/services/tokenStorage';
import { MAX_IMPORT_FILE_SIZE_BYTES } from '../../src/utils/calendar-import';

const PUBLIC_SAMPLE_ICS_BUFFER = fs.readFileSync(
  path.resolve(__dirname, '../../public/samples/tkb_sample.ics'),
);
const PUBLIC_SAMPLE_ICS = PUBLIC_SAMPLE_ICS_BUFFER.toString('utf-8');
const PUBLIC_SAMPLE_CSV_BUFFER = fs.readFileSync(
  path.resolve(__dirname, '../../public/samples/tkb_sample.csv'),
);
const PUBLIC_SAMPLE_CSV = PUBLIC_SAMPLE_CSV_BUFFER.toString('utf-8');

function createMockSizedFile(
  name: string,
  size: number,
  content = 'BEGIN:VCALENDAR',
  mimeType = 'text/calendar',
): File {
  const file = new File([content], name, { type: mimeType });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

describe('ImportCalendarPage', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    localStorage.clear();
    resetCalendarImportStoreForTesting();
    const futureExpiry = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
    tokenStorage.setAuth(
      'mock-jwt-token',
      { id: 'u1', email: 'hung@student.hcmus.edu.vn', displayName: 'Đào Ngọc Hưng' },
      futureExpiry,
    );
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    resetCalendarImportStoreForTesting();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('cung cấp tệp mẫu đúng chuẩn byte (ICS CRLF, CSV UTF-8 BOM) và hỗ trợ chuyển tab xem trước bằng bàn phím chuẩn WAI-ARIA', () => {
    render(
      <MemoryRouter initialEntries={['/calendar/import']}>
        <ImportCalendarPage />
      </MemoryRouter>,
    );

    const headerIcsLink = screen.getByRole('link', { name: 'Tải mẫu .ics' });
    const headerCsvLink = screen.getByRole('link', { name: 'Tải mẫu .csv' });
    const cardIcsLink = screen.getByRole('link', { name: 'Tải tệp mẫu .ics' });
    const cardCsvLink = screen.getByRole('link', { name: 'Tải tệp mẫu .csv' });

    expect(headerIcsLink).toHaveAttribute('href', '/samples/tkb_sample.ics');
    expect(headerIcsLink).toHaveAttribute('download', 'tkb_sample.ics');
    expect(headerCsvLink).toHaveAttribute('href', '/samples/tkb_sample.csv');
    expect(headerCsvLink).toHaveAttribute('download', 'tkb_sample.csv');
    expect(cardIcsLink).toHaveAttribute('href', '/samples/tkb_sample.ics');
    expect(cardCsvLink).toHaveAttribute('href', '/samples/tkb_sample.csv');

    // Kiểm chứng chuẩn WAI-ARIA Tabs Pattern: roving tabIndex, aria-controls, tabpanel và phím mũi tên
    const icsTab = screen.getByRole('tab', { name: '.ics' });
    const csvTab = screen.getByRole('tab', { name: '.csv' });
    expect(icsTab).toHaveAttribute('aria-selected', 'true');
    expect(icsTab).toHaveAttribute('tabindex', '0');
    expect(icsTab).toHaveAttribute('aria-controls', 'sample-panel-ics');
    expect(csvTab).toHaveAttribute('aria-selected', 'false');
    expect(csvTab).toHaveAttribute('tabindex', '-1');
    expect(csvTab).toHaveAttribute('aria-controls', 'sample-panel-csv');

    const icsPanel = screen.getByRole('tabpanel');
    expect(icsPanel).toHaveAttribute('id', 'sample-panel-ics');
    expect(icsPanel).toHaveAttribute('aria-labelledby', 'sample-tab-ics');
    expect(within(icsPanel).getByText(/BEGIN:VEVENT/)).toBeInTheDocument();

    icsTab.focus();
    fireEvent.keyDown(icsTab, { key: 'ArrowRight' });
    expect(csvTab).toHaveFocus();
    expect(csvTab).toHaveAttribute('aria-selected', 'true');
    expect(csvTab).toHaveAttribute('tabindex', '0');
    expect(icsTab).toHaveAttribute('tabindex', '-1');

    const csvPanel = screen.getByRole('tabpanel');
    expect(csvPanel).toHaveAttribute('id', 'sample-panel-csv');
    expect(csvPanel).toHaveAttribute('aria-labelledby', 'sample-tab-csv');
    expect(within(csvPanel).getByText(/Tên môn học,Thứ trong tuần/)).toBeInTheDocument();

    fireEvent.keyDown(csvTab, { key: 'ArrowLeft' });
    expect(icsTab).toHaveFocus();
    expect(icsTab).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(icsTab, { key: 'End' });
    expect(csvTab).toHaveFocus();
    expect(csvTab).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(csvTab, { key: 'Home' });
    expect(icsTab).toHaveFocus();
    expect(icsTab).toHaveAttribute('aria-selected', 'true');

    // Kiểm chứng byte thực tế của tài nguyên tải xuống: ICS kết thúc bằng CRLF (RFC 5545 §3.1), CSV có UTF-8 BOM
    expect(PUBLIC_SAMPLE_ICS).toContain('BEGIN:VCALENDAR\r\n');
    expect(/(?<!\r)\n/.test(PUBLIC_SAMPLE_ICS)).toBe(false);
    expect(PUBLIC_SAMPLE_CSV_BUFFER[0]).toBe(0xef);
    expect(PUBLIC_SAMPLE_CSV_BUFFER[1]).toBe(0xbb);
    expect(PUBLIC_SAMPLE_CSV_BUFFER[2]).toBe(0xbf);
    expect(PUBLIC_SAMPLE_CSV).toContain('Tên môn học');
  });

  it('nạp thành công tệp mẫu .ics qua kéo thả (multipart/form-data), hiển thị cảnh báo trùng lịch mềm và điều hướng về lịch', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            importedFileId: 'imp-1',
            fileName: 'tkb_sample.ics',
            totalEvents: 23,
            message: 'Nạp lịch thành công 23 sự kiện',
          },
          warnings: [
            {
              code: 'FIXED_EVENT_OVERLAP',
              message: 'Có sự kiện trong tệp nạp bị trùng thời gian (BR-01)',
              details: [
                {
                  field: 'events[0]',
                  issue: "Sự kiện 'Nhập môn Công nghệ Phần mềm' bị trùng vào ngày 30/11/2026",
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
    const validFile = new File([PUBLIC_SAMPLE_ICS], 'tkb_sample.ics', {
      type: 'text/calendar',
    });

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [validFile],
      },
    });

    expect(screen.getByText('tkb_sample.ics')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }));

    await waitFor(() => {
      expect(screen.getByText('Nạp thành công 23 sự kiện vào lịch cá nhân')).toBeInTheDocument();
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

  it('nạp thành công tệp mẫu .csv qua endpoint /events/import/csv', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            importedFileId: 'imp-csv-1',
            fileName: 'tkb_sample.csv',
            totalEvents: 16,
            message: 'Nạp lịch thành công 16 sự kiện',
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

    const fileInput = screen.getByLabelText('Chọn tệp lịch .ics hoặc .csv');
    const csvFile = new File([PUBLIC_SAMPLE_CSV], 'tkb_sample.csv', { type: 'text/csv' });
    fireEvent.change(fileInput, { target: { files: [csvFile] } });

    expect(screen.getByText('tkb_sample.csv')).toBeInTheDocument();
    expect(screen.getByText('CSV')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }));

    await waitFor(() => {
      expect(screen.getByText('Nạp thành công 16 sự kiện vào lịch cá nhân')).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/events/import/csv');
  });

  it('hiển thị thanh tiến trình không xác định chuẩn WAI-ARIA và giữ chốt chống gửi trùng kể cả khi rời rồi quay lại trang nhập lịch', async () => {
    let resolveUpload!: (res: Response) => void;
    const pendingPromise = new Promise<Response>((resolve) => {
      resolveUpload = resolve;
    });
    const fetchMock = vi.fn().mockReturnValue(pendingPromise);
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter initialEntries={['/calendar/import']}>
        <Routes>
          <Route path="/calendar/import" element={<ImportCalendarPage />} />
          <Route
            path="/calendar"
            element={
              <div>
                <span>Trang Lịch Tuần</span>
                <Link to="/calendar/import">Quay lại Nhập lịch</Link>
              </div>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    const fileInput = screen.getByLabelText('Chọn tệp lịch .ics hoặc .csv');
    const validFile = new File([PUBLIC_SAMPLE_ICS], 'tkb_sample.ics', { type: 'text/calendar' });
    fireEvent.change(fileInput, { target: { files: [validFile] } });

    const submitButton = screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' });
    fireEvent.click(submitButton);
    fireEvent.click(submitButton);

    const progressBar = await screen.findByRole('progressbar', {
      name: 'Tiến trình nạp tệp lịch',
    });
    expect(progressBar).toBeInTheDocument();
    // Không công bố phần trăm ước lượng khi chưa đo được số byte tải lên thực tế (WAI-ARIA progressbar)
    expect(progressBar).not.toHaveAttribute('aria-valuenow');
    expect(progressBar.getAttribute('aria-valuetext')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Đang tải lên và nạp lịch...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Bỏ' })).toBeDisabled();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    // Rời trang sang /calendar rồi quay lại /calendar/import trong khi POST đầu vẫn còn pending
    fireEvent.click(screen.getByRole('button', { name: 'Về lịch' }));
    expect(screen.getByText('Trang Lịch Tuần')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Quay lại Nhập lịch' }));
    expect(screen.getByRole('heading', { level: 1, name: 'NHẬP LỊCH' })).toBeInTheDocument();

    // Sau khi remount: vẫn hiển thị thanh tiến trình và khóa chọn tệp/gửi lại
    const remountedProgress = screen.getByRole('progressbar', {
      name: 'Tiến trình nạp tệp lịch',
    });
    expect(remountedProgress).toBeInTheDocument();
    expect(remountedProgress).not.toHaveAttribute('aria-valuenow');
    expect(screen.getByText('tkb_sample.ics')).toBeInTheDocument();
    expect(screen.getByLabelText('Chọn tệp lịch .ics hoặc .csv')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Đang tải lên và nạp lịch...' })).toBeDisabled();

    // Thử chọn và kéo thả lại cùng tệp vẫn không phát sinh POST thứ hai
    fireEvent.drop(screen.getByTestId('ics-dropzone'), {
      dataTransfer: { files: [validFile] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đang tải lên và nạp lịch...' }));
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveUpload(
      new Response(
        JSON.stringify({
          data: {
            importedFileId: 'imp-progress',
            fileName: 'tkb_sample.ics',
            totalEvents: 23,
            message: 'Nạp lịch thành công 23 sự kiện',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await waitFor(() => {
      expect(screen.getByText('Nạp thành công 23 sự kiện vào lịch cá nhân')).toBeInTheDocument();
    });
    expect(
      screen.queryByRole('progressbar', { name: 'Tiến trình nạp tệp lịch' }),
    ).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('chặn tệp vượt quá 5 MB hoặc sai định dạng ngay tại trình duyệt và cho phép tệp đúng biên 5 MB', async () => {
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

    const fileInput = screen.getByLabelText('Chọn tệp lịch .ics hoặc .csv');
    const oversizedFile = createMockSizedFile('too-big.ics', MAX_IMPORT_FILE_SIZE_BYTES + 1);
    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });

    expect(screen.getByRole('alert')).toHaveTextContent('5 MB');
    expect(document.body.textContent).not.toMatch(/BR-\d+/i);
    expect(screen.getByText('Tệp bị từ chối')).toBeInTheDocument();
    expect(screen.getByText('too-big.ics')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    const pdfFile = createMockSizedFile('schedule.pdf', 1024, '%PDF-1.4', 'application/pdf');
    fireEvent.change(fileInput, { target: { files: [pdfFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent('.ics');
    expect(screen.getByRole('alert')).toHaveTextContent('.csv');
    expect(fetchMock).not.toHaveBeenCalled();

    const exactBoundaryFile = createMockSizedFile('exact_5mb.ics', MAX_IMPORT_FILE_SIZE_BYTES);
    fireEvent.change(fileInput, { target: { files: [exactBoundaryFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }));

    await waitFor(() => {
      expect(screen.getByText('Nạp thành công 2 sự kiện vào lịch cá nhân')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('hiển thị bảng tối đa 20 lỗi đầu tiên kèm nội dung dòng khi server trả HTTP 422 FILE_INVALID và xử lý 413', async () => {
    const badIcsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'UID:bad-01',
      ...Array.from({ length: 22 }, (_, i) => `SUMMARY:Mon hoc loi dong ${i + 5}`),
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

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

    const fileInput = screen.getByLabelText('Chọn tệp lịch .ics hoặc .csv');
    const badFile = new File([badIcsLines], 'invalid_batch.ics', { type: 'text/calendar' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /20 lỗi đầu tiên \(tổng 25 lỗi\)/i }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText('Hiển thị tối đa 20 lỗi')).toBeInTheDocument();
    expect(screen.getByText('Dòng 5')).toBeInTheDocument();
    expect(screen.getByText('SUMMARY:Mon hoc loi dong 5')).toBeInTheDocument();
    expect(screen.getByText('Dòng 24')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/BR-\d+/i);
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

  it('phân biệt đếm lỗi với số dòng khi nhiều lỗi 422 cùng trỏ vào một dòng tiêu đề CSV', async () => {
    const missingColsCsv = [
      'Tên môn học,Thứ trong tuần,Giờ bắt đầu,Giờ kết thúc',
      'Giải tích,Hai,07:30,09:30',
    ].join('\r\n');

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'FILE_INVALID',
            message: 'Thiếu cột bắt buộc trong dòng tiêu đề CSV',
            totalErrors: 2,
            details: [
              { line: 1, issue: 'Thiếu cột bắt buộc: Ngày bắt đầu' },
              { line: 1, issue: 'Thiếu cột bắt buộc: Phòng học' },
            ],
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

    const fileInput = screen.getByLabelText('Chọn tệp lịch .ics hoặc .csv');
    const csvFile = new File([missingColsCsv], 'missing_headers.csv', { type: 'text/csv' });
    fireEvent.change(fileInput, { target: { files: [csvFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '2 lỗi đầu tiên' })).toBeInTheDocument();
    });
    expect(screen.getByText('2 lỗi')).toBeInTheDocument();
    expect(screen.queryByText(/2 dòng lỗi/i)).not.toBeInTheDocument();
    expect(screen.getByText('Hiển thị tối đa 20 lỗi')).toBeInTheDocument();
    expect(screen.getAllByText('Dòng 1')).toHaveLength(2);
    expect(screen.getByText('Thiếu cột bắt buộc: Ngày bắt đầu')).toBeInTheDocument();
    expect(screen.getByText('Thiếu cột bắt buộc: Phòng học')).toBeInTheDocument();
  });

  it('hiển thị thông báo tiếng Việt thân thiện khi lỗi mạng (giữ tệp để thử lại) và không gắn nhãn số lỗi khi 422 không có details', async () => {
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

    const fileInput = screen.getByLabelText('Chọn tệp lịch .ics hoặc .csv');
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
    expect(submitBtn).toBeEnabled();

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Tệp lịch không chứa bất kỳ sự kiện nào');
    });
    expect(screen.getByText('Tệp bị từ chối')).toBeInTheDocument();
    expect(screen.queryByText('1 lỗi')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Tệp có dữ liệu không hợp lệ, từ chối cả tệp'),
    ).not.toBeInTheDocument();
    expect(submitBtn).toBeDisabled();
  });
});
