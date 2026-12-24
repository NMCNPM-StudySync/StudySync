import fs from 'node:fs';
import path from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ImportCalendarPage } from '../../src/pages/calendar/ImportCalendarPage';
import { resetCalendarImportStoreForTesting } from '../../src/services/calendarImportState';
import { tokenStorage } from '../../src/services/tokenStorage';
import type { ImportHistoryItemDto } from '../../src/types/calendar';
import { MAX_IMPORT_FILE_SIZE_BYTES } from '../../src/utils/calendar-import';
import { subscribeScheduleUpdated } from '../../src/utils/schedule-sync';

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

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function createEmptyHistoryFetchMock(
  handlePost: (url: string, init?: RequestInit) => Promise<Response> | Response,
) {
  return vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method || 'GET').toUpperCase();
    if (method === 'GET' && url.endsWith('/events/imports')) {
      return Promise.resolve(jsonResponse({ data: { imports: [] } }));
    }
    return Promise.resolve(handlePost(url, init));
  });
}

function getImportPostCalls(fetchMock: ReturnType<typeof vi.fn>) {
  return fetchMock.mock.calls.filter(([input, init]) => {
    const url = String(input);
    const method = ((init as RequestInit | undefined)?.method || 'GET').toUpperCase();
    return method === 'POST' && url.includes('/events/import/');
  });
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

  it('cung cấp tệp mẫu đúng chuẩn byte (ICS CRLF, CSV UTF-8 BOM) và hỗ trợ chuyển tab xem trước bằng bàn phím chuẩn WAI-ARIA', async () => {
    globalThis.fetch = createEmptyHistoryFetchMock(() => jsonResponse({ data: {} }));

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

    await waitFor(() => {
      expect(screen.getByText('Chưa có tệp lịch nào được nạp')).toBeInTheDocument();
    });

    // Kiểm chứng byte thực tế của tài nguyên tải xuống: ICS kết thúc bằng CRLF (RFC 5545 §3.1), CSV có UTF-8 BOM
    expect(PUBLIC_SAMPLE_ICS).toContain('BEGIN:VCALENDAR\r\n');
    expect(/(?<!\r)\n/.test(PUBLIC_SAMPLE_ICS)).toBe(false);
    expect(PUBLIC_SAMPLE_CSV_BUFFER[0]).toBe(0xef);
    expect(PUBLIC_SAMPLE_CSV_BUFFER[1]).toBe(0xbb);
    expect(PUBLIC_SAMPLE_CSV_BUFFER[2]).toBe(0xbf);
    expect(PUBLIC_SAMPLE_CSV).toContain('Tên môn học');
  });

  it('nạp thành công tệp mẫu .ics qua kéo thả (multipart/form-data), hiển thị cảnh báo trùng lịch mềm và điều hướng về lịch', async () => {
    const fetchMock = createEmptyHistoryFetchMock(() =>
      jsonResponse({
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

    const postCalls = getImportPostCalls(fetchMock);
    expect(postCalls).toHaveLength(1);
    const call0 = postCalls[0];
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
    const fetchMock = createEmptyHistoryFetchMock(() =>
      jsonResponse({
        data: {
          importedFileId: 'imp-csv-1',
          fileName: 'tkb_sample.csv',
          totalEvents: 16,
          message: 'Nạp lịch thành công 16 sự kiện',
        },
      }),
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

    const postCalls = getImportPostCalls(fetchMock);
    expect(postCalls).toHaveLength(1);
    expect(String(postCalls[0]?.[0])).toContain('/events/import/csv');
  });

  it('hiển thị thanh tiến trình không xác định chuẩn WAI-ARIA và giữ chốt chống gửi trùng kể cả khi rời rồi quay lại trang nhập lịch', async () => {
    let resolveUpload!: (res: Response) => void;
    const pendingPromise = new Promise<Response>((resolve) => {
      resolveUpload = resolve;
    });
    const fetchMock = createEmptyHistoryFetchMock(() => pendingPromise);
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
      expect(getImportPostCalls(fetchMock)).toHaveLength(1);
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
    expect(getImportPostCalls(fetchMock)).toHaveLength(1);

    resolveUpload(
      jsonResponse({
        data: {
          importedFileId: 'imp-progress',
          fileName: 'tkb_sample.ics',
          totalEvents: 23,
          message: 'Nạp lịch thành công 23 sự kiện',
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText('Nạp thành công 23 sự kiện vào lịch cá nhân')).toBeInTheDocument();
    });
    expect(
      screen.queryByRole('progressbar', { name: 'Tiến trình nạp tệp lịch' }),
    ).not.toBeInTheDocument();
    expect(getImportPostCalls(fetchMock)).toHaveLength(1);
  });

  it('chặn tệp vượt quá 5 MB hoặc sai định dạng ngay tại trình duyệt và cho phép tệp đúng biên 5 MB', async () => {
    const fetchMock = createEmptyHistoryFetchMock(() =>
      jsonResponse({
        data: {
          importedFileId: 'imp-boundary',
          fileName: 'exact_5mb.ics',
          totalEvents: 2,
          message: 'Nạp lịch thành công 2 sự kiện',
        },
      }),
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
    expect(getImportPostCalls(fetchMock)).toHaveLength(0);

    const pdfFile = createMockSizedFile('schedule.pdf', 1024, '%PDF-1.4', 'application/pdf');
    fireEvent.change(fileInput, { target: { files: [pdfFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent('.ics');
    expect(screen.getByRole('alert')).toHaveTextContent('.csv');
    expect(getImportPostCalls(fetchMock)).toHaveLength(0);

    const exactBoundaryFile = createMockSizedFile('exact_5mb.ics', MAX_IMPORT_FILE_SIZE_BYTES);
    fireEvent.change(fileInput, { target: { files: [exactBoundaryFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }));

    await waitFor(() => {
      expect(screen.getByText('Nạp thành công 2 sự kiện vào lịch cá nhân')).toBeInTheDocument();
    });
    expect(getImportPostCalls(fetchMock)).toHaveLength(1);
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

    let postCount = 0;
    const fetchMock = createEmptyHistoryFetchMock(() => {
      postCount += 1;
      if (postCount === 1) {
        return jsonResponse(
          {
            error: {
              code: 'FILE_INVALID',
              message: 'Phát hiện 25 lỗi trong tệp (đang hiển thị 20 lỗi đầu tiên)',
              totalErrors: 25,
              details: details20,
            },
          },
          422,
        );
      }
      return jsonResponse(
        {
          error: {
            code: 'FILE_TOO_LARGE',
            message: 'Dung lượng tệp vượt quá giới hạn tối đa 5 MB (BR-05)',
          },
        },
        413,
      );
    });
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

    const fetchMock = createEmptyHistoryFetchMock(() =>
      jsonResponse(
        {
          error: {
            code: 'FILE_INVALID',
            message: 'Thiếu cột bắt buộc trong dòng tiêu đề CSV',
            totalErrors: 2,
            details: [
              { line: 1, issue: 'Thiếu cột bắt buộc: Ngày bắt đầu' },
              { line: 1, issue: 'Thiếu cột bắt buộc: Phòng học' },
            ],
          },
        },
        422,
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
    let postCount = 0;
    const fetchMock = createEmptyHistoryFetchMock(() => {
      postCount += 1;
      if (postCount === 1) {
        return Promise.reject(new TypeError('Failed to fetch'));
      }
      return jsonResponse(
        {
          error: {
            code: 'FILE_INVALID',
            message: 'Tệp không chứa sự kiện nào để nạp',
            totalErrors: 1,
          },
        },
        422,
      );
    });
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
      expect(screen.getByRole('alert')).toHaveTextContent('Tệp không chứa sự kiện nào để nạp');
    });
    expect(screen.getByText('Tệp bị từ chối')).toBeInTheDocument();
    expect(screen.queryByText('1 lỗi')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Tệp có dữ liệu không hợp lệ, từ chối cả tệp'),
    ).not.toBeInTheDocument();
    expect(submitBtn).toBeDisabled();
  });

  it('hiển thị danh sách Lịch sử tệp đã nạp (mới nhất lên trên, UTC+7) và xử lý trạng thái tải, rỗng, lỗi kèm thử lại', async () => {
    const sampleHistory: ImportHistoryItemDto[] = [
      {
        id: '11111111-1111-4111-8111-111111111111',
        fileName: 'tkb-cu.csv',
        fileFormat: 'csv',
        fileSizeBytes: 4096,
        totalEvents: 16,
        remainingEventsCount: 12,
        status: 'success',
        createdAt: '2026-12-23T10:30:00.000Z', // 17:30 23/12/2026 UTC+7
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        fileName: 'tkb-moi-nhat.ics',
        fileFormat: 'ics',
        fileSizeBytes: 1572864, // 1,50 MB
        totalEvents: 23,
        remainingEventsCount: 23,
        status: 'success',
        createdAt: '2026-12-24T17:15:00.000Z', // 00:15 25/12/2026 UTC+7
      },
    ];

    let getCount = 0;
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'GET' && url.endsWith('/events/imports')) {
        getCount += 1;
        if (getCount === 1) {
          return Promise.reject(new TypeError('Failed to fetch'));
        }
        return Promise.resolve(jsonResponse({ data: { imports: sampleHistory } }));
      }
      return Promise.resolve(jsonResponse({ data: {} }));
    });
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter initialEntries={['/calendar/import']}>
        <ImportCalendarPage />
      </MemoryRouter>,
    );

    const historySection = screen.getByRole('region', { name: 'Lịch sử tệp đã nạp' });

    await waitFor(() => {
      expect(within(historySection).getByRole('alert')).toHaveTextContent(
        'Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại mạng và thử lại.',
      );
    });
    expect(document.body.textContent).not.toContain('Failed to fetch');

    fireEvent.click(within(historySection).getByRole('button', { name: 'Thử lại' }));

    await waitFor(() => {
      expect(within(historySection).getByText('tkb-moi-nhat.ics')).toBeInTheDocument();
    });

    const items = within(historySection).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    // Mới nhất lên trên: tkb-moi-nhat.ics đứng trước tkb-cu.csv
    expect(within(items[0]!).getByText('tkb-moi-nhat.ics')).toBeInTheDocument();
    expect(within(items[0]!).getByText('.ics')).toBeInTheDocument();
    expect(within(items[0]!).getByText('1,50 MB')).toBeInTheDocument();
    expect(within(items[0]!).getByText(/00:15 25\/12\/2026/)).toBeInTheDocument();
    expect(within(items[0]!).getByText(/Ban đầu:/)).toHaveTextContent('Ban đầu: 23 sự kiện');
    expect(within(items[0]!).getByText(/Hiện còn:/)).toHaveTextContent('Hiện còn: 23 sự kiện');

    expect(within(items[1]!).getByText('tkb-cu.csv')).toBeInTheDocument();
    expect(within(items[1]!).getByText('.csv')).toBeInTheDocument();
    expect(within(items[1]!).getByText('4 KB')).toBeInTheDocument();
    expect(within(items[1]!).getByText(/17:30 23\/12\/2026/)).toBeInTheDocument();
    expect(within(items[1]!).getByText(/Ban đầu:/)).toHaveTextContent('Ban đầu: 16 sự kiện');
    expect(within(items[1]!).getByText(/Hiện còn:/)).toHaveTextContent('Hiện còn: 12 sự kiện');
    expect(document.body.textContent).not.toMatch(/BR-\d+/i);
  });

  it('mở hộp thoại xác nhận hoàn tác đúng tên tệp, số sự kiện hiện còn, ghi chú chỉnh tay và không xóa khi bấm Hủy', async () => {
    const history: ImportHistoryItemDto[] = [
      {
        id: '33333333-3333-4333-8333-333333333333',
        fileName: 'tkb-hk1-2026.ics',
        fileFormat: 'ics',
        fileSizeBytes: 8192,
        totalEvents: 15,
        remainingEventsCount: 11,
        status: 'success',
        createdAt: '2026-12-24T08:00:00.000Z',
      },
    ];

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'GET' && url.endsWith('/events/imports')) {
        return Promise.resolve(jsonResponse({ data: { imports: history } }));
      }
      return Promise.resolve(jsonResponse({ data: {} }));
    });
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter initialEntries={['/calendar/import']}>
        <ImportCalendarPage />
      </MemoryRouter>,
    );

    const historySection = screen.getByRole('region', { name: 'Lịch sử tệp đã nạp' });
    await waitFor(() => {
      expect(within(historySection).getByText('tkb-hk1-2026.ics')).toBeInTheDocument();
    });

    fireEvent.click(within(historySection).getByRole('button', { name: 'Hoàn tác' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Hoàn tác đợt nhập?')).toBeInTheDocument();
    expect(within(dialog).getByText('tkb-hk1-2026.ics')).toBeInTheDocument();
    expect(within(dialog).getByText('11 sự kiện')).toBeInTheDocument();
    expect(within(dialog).getByText(/\(tổng ban đầu: 15\)/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/chỉnh sửa thủ công/i)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Hủy' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    const deleteCalls = fetchMock.mock.calls.filter(
      ([, init]) => ((init as RequestInit | undefined)?.method || 'GET').toUpperCase() === 'DELETE',
    );
    expect(deleteCalls).toHaveLength(0);
    expect(within(historySection).getByText('tkb-hk1-2026.ics')).toBeInTheDocument();
  });

  it('xác nhận hoàn tác gọi DELETE, cập nhật danh sách lịch sử, đồng bộ /calendar và gợi ý kiểm tra lại /scheduler', async () => {
    const history: ImportHistoryItemDto[] = [
      {
        id: '44444444-4444-4444-8444-444444444444',
        fileName: 'tkb-nhap-nham.csv',
        fileFormat: 'csv',
        fileSizeBytes: 2048,
        totalEvents: 10,
        remainingEventsCount: 8,
        status: 'success',
        createdAt: '2026-12-24T09:00:00.000Z',
      },
      {
        id: '55555555-5555-4555-8555-555555555555',
        fileName: 'tkb-giu-lai.ics',
        fileFormat: 'ics',
        fileSizeBytes: 4096,
        totalEvents: 6,
        remainingEventsCount: 6,
        status: 'success',
        createdAt: '2026-12-22T09:00:00.000Z',
      },
    ];

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'GET' && url.endsWith('/events/imports')) {
        return Promise.resolve(jsonResponse({ data: { imports: history } }));
      }
      if (
        method === 'DELETE' &&
        url.endsWith('/events/imports/44444444-4444-4444-8444-444444444444')
      ) {
        return Promise.resolve(
          jsonResponse({
            data: {
              importedFileId: '44444444-4444-4444-8444-444444444444',
              deletedEventsCount: 8,
              message: 'Đã hoàn tác đợt nhập lịch và xóa 8 sự kiện cố định',
            },
          }),
        );
      }
      return Promise.resolve(jsonResponse({ data: {} }));
    });
    globalThis.fetch = fetchMock;

    const syncListener = vi.fn();
    const unsubscribe = subscribeScheduleUpdated(syncListener);

    try {
      render(
        <MemoryRouter initialEntries={['/calendar/import']}>
          <Routes>
            <Route path="/calendar/import" element={<ImportCalendarPage />} />
            <Route path="/calendar" element={<div>Trang Lịch Tuần</div>} />
            <Route path="/scheduler" element={<div>Trang Tự Động Xếp Lịch</div>} />
          </Routes>
        </MemoryRouter>,
      );

      const historySection = screen.getByRole('region', { name: 'Lịch sử tệp đã nạp' });
      await waitFor(() => {
        expect(within(historySection).getByText('tkb-nhap-nham.csv')).toBeInTheDocument();
      });

      const items = within(historySection).getAllByRole('listitem');
      fireEvent.click(within(items[0]!).getByRole('button', { name: 'Hoàn tác' }));

      const dialog = screen.getByRole('dialog');
      fireEvent.click(within(dialog).getByRole('button', { name: 'Xác nhận hoàn tác' }));

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });

      expect(within(historySection).queryByText('tkb-nhap-nham.csv')).not.toBeInTheDocument();
      expect(within(historySection).getByText('tkb-giu-lai.ics')).toBeInTheDocument();

      const statusBanner = within(historySection).getByRole('status');
      expect(statusBanner).toHaveTextContent('tkb-nhap-nham.csv');
      expect(statusBanner).toHaveTextContent('8 sự kiện');
      // Trả focus về banner kết quả thay vì rơi về <body> sau khi dòng chứa nút mở modal bị gỡ
      expect(statusBanner).toHaveFocus();
      expect(
        within(statusBanner).getByRole('link', { name: /kiểm tra lại lịch tuần/i }),
      ).toHaveAttribute('href', '/calendar');
      expect(within(statusBanner).getByRole('link', { name: /tự động xếp lịch/i })).toHaveAttribute(
        'href',
        '/scheduler',
      );
      expect(syncListener).toHaveBeenCalledWith(
        expect.objectContaining({ reason: 'calendar-updated' }),
      );
      expect(document.body.textContent).not.toMatch(/BR-\d+/i);

      // Cho phép đóng banner thông báo kết quả
      fireEvent.click(within(statusBanner).getByRole('button', { name: 'Đóng thông báo' }));
      expect(within(historySection).queryByRole('status')).not.toBeInTheDocument();
    } finally {
      unsubscribe();
    }
  });

  it('xử lý lỗi 404 và lỗi mất mạng khi hoàn tác đợt nhập bằng thông báo tiếng Việt rõ ràng', async () => {
    const history: ImportHistoryItemDto[] = [
      {
        id: '66666666-6666-4666-8666-666666666666',
        fileName: 'tkb-loi-mang.ics',
        fileFormat: 'ics',
        fileSizeBytes: 3072,
        totalEvents: 5,
        remainingEventsCount: 5,
        status: 'success',
        createdAt: '2026-12-24T11:00:00.000Z',
      },
      {
        id: '77777777-7777-4777-8777-777777777777',
        fileName: 'tkb-da-xoa-404.csv',
        fileFormat: 'csv',
        fileSizeBytes: 1024,
        totalEvents: 4,
        remainingEventsCount: 0,
        status: 'success',
        createdAt: '2026-12-23T11:00:00.000Z',
      },
    ];

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'GET' && url.endsWith('/events/imports')) {
        return Promise.resolve(jsonResponse({ data: { imports: history } }));
      }
      if (
        method === 'DELETE' &&
        url.endsWith('/events/imports/66666666-6666-4666-8666-666666666666')
      ) {
        return Promise.reject(new TypeError('Failed to fetch'));
      }
      if (
        method === 'DELETE' &&
        url.endsWith('/events/imports/77777777-7777-4777-8777-777777777777')
      ) {
        return Promise.resolve(
          jsonResponse(
            {
              error: {
                code: 'NOT_FOUND',
                message: 'Không tìm thấy đợt nhập tệp',
              },
            },
            404,
          ),
        );
      }
      return Promise.resolve(jsonResponse({ data: {} }));
    });
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter initialEntries={['/calendar/import']}>
        <ImportCalendarPage />
      </MemoryRouter>,
    );

    const historySection = screen.getByRole('region', { name: 'Lịch sử tệp đã nạp' });
    await waitFor(() => {
      expect(within(historySection).getByText('tkb-loi-mang.ics')).toBeInTheDocument();
    });

    // 1. Lỗi mất mạng khi hoàn tác: giữ modal để người dùng thử lại hoặc hủy
    const initialItems = within(historySection).getAllByRole('listitem');
    fireEvent.click(within(initialItems[0]!).getByRole('button', { name: 'Hoàn tác' }));
    let dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xác nhận hoàn tác' }));

    await waitFor(() => {
      expect(within(dialog).getByRole('alert')).toHaveTextContent(
        'Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại mạng và thử lại.',
      );
    });
    expect(document.body.textContent).not.toContain('Failed to fetch');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Hủy' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(within(historySection).getByText('tkb-loi-mang.ics')).toBeInTheDocument();

    // 2. Lỗi 404 NOT_FOUND khi xóa bản ghi có 0 sự kiện còn lại: hiện nhãn Đã gỡ hết, nút Xóa lịch sử, đóng modal, gỡ dòng stale và focus vào alert
    const secondItem = within(historySection).getAllByRole('listitem')[1]!;
    expect(within(secondItem).getByText('Đã gỡ hết')).toBeInTheDocument();
    fireEvent.click(within(secondItem).getByRole('button', { name: 'Xóa lịch sử' }));
    dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Xóa bản ghi lịch sử?')).toBeInTheDocument();
    expect(within(dialog).getByText('0 sự kiện')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xác nhận xóa' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(within(historySection).queryByText('tkb-da-xoa-404.csv')).not.toBeInTheDocument();
    const notFoundAlert = within(historySection).getByRole('alert');
    expect(notFoundAlert).toHaveTextContent(
      'Đợt nhập "tkb-da-xoa-404.csv" không còn tồn tại hoặc đã được hoàn tác trước đó.',
    );
    expect(notFoundAlert).toHaveFocus();
  });

  it('tự động làm mới danh sách Lịch sử tệp đã nạp sau khi tải lên thành công tệp mới', async () => {
    let uploaded = false;
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'GET' && url.endsWith('/events/imports')) {
        return Promise.resolve(
          jsonResponse({
            data: {
              imports: uploaded
                ? [
                    {
                      id: '88888888-8888-4888-8888-888888888888',
                      fileName: 'tkb_sample.ics',
                      fileFormat: 'ics',
                      fileSizeBytes: PUBLIC_SAMPLE_ICS_BUFFER.byteLength,
                      totalEvents: 23,
                      remainingEventsCount: 23,
                      status: 'success',
                      createdAt: '2026-12-24T20:00:00.000Z',
                    },
                  ]
                : [],
            },
          }),
        );
      }
      if (method === 'POST' && url.endsWith('/events/import/ics')) {
        uploaded = true;
        return Promise.resolve(
          jsonResponse({
            data: {
              importedFileId: '88888888-8888-4888-8888-888888888888',
              fileName: 'tkb_sample.ics',
              totalEvents: 23,
              message: 'Nạp lịch thành công 23 sự kiện',
            },
          }),
        );
      }
      return Promise.resolve(jsonResponse({ data: {} }));
    });
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter initialEntries={['/calendar/import']}>
        <ImportCalendarPage />
      </MemoryRouter>,
    );

    const historySection = screen.getByRole('region', { name: 'Lịch sử tệp đã nạp' });
    await waitFor(() => {
      expect(within(historySection).getByText('Chưa có tệp lịch nào được nạp')).toBeInTheDocument();
    });

    const fileInput = screen.getByLabelText('Chọn tệp lịch .ics hoặc .csv');
    const validFile = new File([PUBLIC_SAMPLE_ICS], 'tkb_sample.ics', { type: 'text/calendar' });
    fireEvent.change(fileInput, { target: { files: [validFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }));

    await waitFor(() => {
      expect(screen.getByText('Nạp thành công 23 sự kiện vào lịch cá nhân')).toBeInTheDocument();
      expect(within(historySection).getByText('tkb_sample.ics')).toBeInTheDocument();
    });
  });

  it('giữ nguyên danh sách khi bấm Làm mới (không xóa trắng thành skeleton) và hiển thị đúng bản ghi status failed', async () => {
    let resolveRefresh!: (res: Response) => void;
    let getCount = 0;
    const initialHistory: ImportHistoryItemDto[] = [
      {
        id: '99999999-9999-4999-8999-999999999999',
        fileName: 'tkb-loi-cau-truc.ics',
        fileFormat: 'ics',
        fileSizeBytes: 2048,
        totalEvents: 0,
        remainingEventsCount: 0,
        status: 'failed',
        createdAt: '2026-12-24T12:00:00.000Z',
      },
    ];

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'GET' && url.endsWith('/events/imports')) {
        getCount += 1;
        if (getCount === 1) {
          return Promise.resolve(jsonResponse({ data: { imports: initialHistory } }));
        }
        return new Promise<Response>((resolve) => {
          resolveRefresh = resolve;
        });
      }
      return Promise.resolve(jsonResponse({ data: {} }));
    });
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter initialEntries={['/calendar/import']}>
        <ImportCalendarPage />
      </MemoryRouter>,
    );

    const historySection = screen.getByRole('region', { name: 'Lịch sử tệp đã nạp' });
    await waitFor(() => {
      expect(within(historySection).getByText('tkb-loi-cau-truc.ics')).toBeInTheDocument();
    });

    expect(within(historySection).getByText('Nạp thất bại')).toBeInTheDocument();
    expect(within(historySection).getByRole('button', { name: 'Xóa lịch sử' })).toBeInTheDocument();

    const refreshBtn = within(historySection).getByRole('button', { name: 'Làm mới' });
    fireEvent.click(refreshBtn);

    // Trong lúc đang làm mới: vẫn giữ danh sách cũ, không nhảy về skeleton
    expect(within(historySection).getByText('tkb-loi-cau-truc.ics')).toBeInTheDocument();
    expect(
      within(historySection).queryByText('Đang tải lịch sử tệp đã nạp...'),
    ).not.toBeInTheDocument();
    expect(refreshBtn).toBeDisabled();

    resolveRefresh(jsonResponse({ data: { imports: initialHistory } }));

    await waitFor(() => {
      expect(refreshBtn).toBeEnabled();
    });
  });

  it('không hiện gợi ý đồng bộ và không phát calendar-updated khi xóa bản ghi lịch sử có 0 sự kiện bị xóa', async () => {
    const history: ImportHistoryItemDto[] = [
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        fileName: 'tkb-rong.csv',
        fileFormat: 'csv',
        fileSizeBytes: 512,
        totalEvents: 3,
        remainingEventsCount: 0,
        status: 'success',
        createdAt: '2026-12-24T10:00:00.000Z',
      },
    ];

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'GET' && url.endsWith('/events/imports')) {
        return Promise.resolve(jsonResponse({ data: { imports: history } }));
      }
      if (
        method === 'DELETE' &&
        url.endsWith('/events/imports/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
      ) {
        return Promise.resolve(
          jsonResponse({
            data: {
              importedFileId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
              deletedEventsCount: 0,
              message: 'Đã hoàn tác đợt nhập lịch (không còn sự kiện cố định nào thuộc đợt này)',
            },
          }),
        );
      }
      return Promise.resolve(jsonResponse({ data: {} }));
    });
    globalThis.fetch = fetchMock;

    const syncListener = vi.fn();
    const unsubscribe = subscribeScheduleUpdated(syncListener);

    try {
      render(
        <MemoryRouter initialEntries={['/calendar/import']}>
          <ImportCalendarPage />
        </MemoryRouter>,
      );

      const historySection = screen.getByRole('region', { name: 'Lịch sử tệp đã nạp' });
      await waitFor(() => {
        expect(within(historySection).getByText('tkb-rong.csv')).toBeInTheDocument();
      });

      fireEvent.click(within(historySection).getByRole('button', { name: 'Xóa lịch sử' }));
      const dialog = screen.getByRole('dialog');
      expect(within(dialog).getByText('0 sự kiện')).toHaveClass('whitespace-nowrap');

      fireEvent.click(within(dialog).getByRole('button', { name: 'Xác nhận xóa' }));
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });

      const statusBanner = within(historySection).getByRole('status');
      expect(statusBanner).toHaveTextContent('tkb-rong.csv');
      expect(statusBanner).not.toHaveTextContent('Dữ liệu lịch tuần đã được làm mới');
      expect(syncListener).not.toHaveBeenCalled();
    } finally {
      unsubscribe();
    }
  });
});
