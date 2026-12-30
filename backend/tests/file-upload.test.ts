import type { Request } from 'express';
import { describe, expect, it } from 'vitest';
import { FileInvalidError, ValidationError } from '../src/shared/errors';
import { extractUploadedFile } from '../src/utils/file-upload';

function makeRequest(headers: Record<string, string | undefined> = {}, body?: unknown): Request {
  return {
    headers,
    body,
  } as unknown as Request;
}

describe('extractUploadedFile (src/utils/file-upload.ts)', () => {
  // -------------------------------------------------------------------------
  // 1. multipart/form-data
  // -------------------------------------------------------------------------
  describe('Chế độ multipart/form-data', () => {
    const boundary = '----StudySyncBoundary7MA4YWxkTrZu0gW';

    it('từ chối yêu cầu multipart/form-data thiếu tham số boundary hoặc boundary chỉ gồm khoảng trắng', () => {
      const noBoundaryReq = makeRequest({ 'content-type': 'multipart/form-data' }, Buffer.from(''));
      expect(() => extractUploadedFile(noBoundaryReq, 'ics')).toThrow(ValidationError);
      expect(() => extractUploadedFile(noBoundaryReq, 'ics')).toThrow(
        'Yêu cầu multipart/form-data thiếu tham số boundary',
      );

      const blankBoundaryReq = makeRequest(
        { 'content-type': 'multipart/form-data; boundary="   "' },
        Buffer.from(''),
      );
      expect(() => extractUploadedFile(blankBoundaryReq, 'csv')).toThrow(ValidationError);
      expect(() => extractUploadedFile(blankBoundaryReq, 'csv')).toThrow(
        'Yêu cầu multipart/form-data thiếu tham số boundary',
      );
    });

    it('hỗ trợ boundary nằm trong dấu ngoặc kép và trả về buffer kèm tên tệp hợp lệ', () => {
      const raw = [
        `--${boundary}`,
        'Content-Disposition: form-data; name="file"; filename="tkb-hk1.ics"',
        'Content-Type: text/calendar',
        '',
        'BEGIN:VCALENDAR',
        'END:VCALENDAR',
        `--${boundary}--`,
        '',
      ].join('\r\n');

      const req = makeRequest(
        { 'content-type': `multipart/form-data; boundary="${boundary}"` },
        Buffer.from(raw, 'utf-8'),
      );

      const result = extractUploadedFile(req, 'ics');
      expect(result.fileName).toBe('tkb-hk1.ics');
      expect(result.buffer.toString('utf-8')).toBe('BEGIN:VCALENDAR\r\nEND:VCALENDAR');
    });

    it('hỗ trợ req.body dạng string nhị phân trong multipart và từ chối req.body không phải Buffer/string', () => {
      const rawStr = [
        `--${boundary}`,
        'Content-Disposition: form-data; name="file"; filename="schedule.csv"',
        'Content-Type: text/csv',
        '',
        'A,B,C',
        `--${boundary}--`,
      ].join('\r\n');

      const stringReq = makeRequest(
        { 'content-type': `multipart/form-data; boundary=${boundary}` },
        rawStr,
      );
      const parsed = extractUploadedFile(stringReq, 'csv');
      expect(parsed.fileName).toBe('schedule.csv');
      expect(parsed.buffer.toString('utf-8')).toBe('A,B,C');

      const invalidBodyReq = makeRequest(
        { 'content-type': `multipart/form-data; boundary=${boundary}` },
        { notABuffer: true },
      );
      expect(() => extractUploadedFile(invalidBodyReq, 'csv')).toThrow(ValidationError);
      expect(() => extractUploadedFile(invalidBodyReq, 'csv')).toThrow(
        'Không tìm thấy dữ liệu tệp trong nội dung yêu cầu',
      );
    });

    it('từ chối khi nội dung multipart không chứa chuỗi boundary khai báo', () => {
      const req = makeRequest(
        { 'content-type': `multipart/form-data; boundary=${boundary}` },
        Buffer.from('plain payload without boundary'),
      );

      expect(() => extractUploadedFile(req, 'ics')).toThrow(ValidationError);
      expect(() => extractUploadedFile(req, 'ics')).toThrow(
        'Không tìm thấy dữ liệu phân đoạn boundary trong multipart',
      );
    });

    it('bóc tách đúng phần header và nội dung dùng xuống dòng LF (\\n\\n) cũng như khi nội dung có xen \\r\\n\\r\\n hoặc \\n\\n', () => {
      // 1. Hoàn toàn dùng LF (\n\n cho header, \n trước boundary kế tiếp)
      const lfPayload = [
        `--${boundary}`,
        'Content-Disposition: form-data; name="file"; filename="lf-only.csv"',
        'Content-Type: text/csv',
        '',
        'row1\nrow2',
        `--${boundary}--`,
      ].join('\n');

      const lfRes = extractUploadedFile(
        makeRequest(
          { 'content-type': `multipart/form-data; boundary=${boundary}` },
          Buffer.from(lfPayload, 'utf-8'),
        ),
        'csv',
      );
      expect(lfRes.fileName).toBe('lf-only.csv');
      expect(lfRes.buffer.toString('utf-8')).toBe('row1\nrow2');

      // 2. Header dùng CRLF (\r\n\r\n) trong khi phần thân chứa \n\n (crlfHeaderEnd <= lfHeaderEnd)
      const crlfHeaderWithLfBody =
        `--${boundary}\r\n` +
        'Content-Disposition: form-data; name="file"; filename="mixed-1.ics"\r\n\r\n' +
        'LINE1\n\nLINE2\r\n' +
        `--${boundary}--`;
      const mixed1 = extractUploadedFile(
        makeRequest(
          { 'content-type': `multipart/form-data; boundary=${boundary}` },
          Buffer.from(crlfHeaderWithLfBody, 'utf-8'),
        ),
        'ics',
      );
      expect(mixed1.buffer.toString('utf-8')).toBe('LINE1\n\nLINE2');

      // 3. Header dùng LF (\n\n) trong khi phần thân chứa \r\n\r\n (lfHeaderEnd < crlfHeaderEnd)
      const lfHeaderWithCrlfBody =
        `--${boundary}\n` +
        'Content-Disposition: form-data; name="file"; filename="mixed-2.ics"\n\n' +
        'LINE1\r\n\r\nLINE2\n' +
        `--${boundary}--`;
      const mixed2 = extractUploadedFile(
        makeRequest(
          { 'content-type': `multipart/form-data; boundary=${boundary}` },
          Buffer.from(lfHeaderWithCrlfBody, 'utf-8'),
        ),
        'ics',
      );
      expect(mixed2.buffer.toString('utf-8')).toBe('LINE1\r\n\r\nLINE2');
    });

    it('xử lý phân đoạn thiếu boundary kết thúc, phân đoạn không có xuống dòng trước boundary sau và phân đoạn rỗng', () => {
      // Thiếu boundary đóng (nextBoundary === -1)
      const noClosingBoundary =
        `--${boundary}\r\n` +
        'Content-Disposition: form-data; name="file"; filename="open.csv"\r\n\r\n' +
        'col1,col2';
      const openRes = extractUploadedFile(
        makeRequest(
          { 'content-type': `multipart/form-data; boundary=${boundary}` },
          Buffer.from(noClosingBoundary, 'utf-8'),
        ),
        'csv',
      );
      expect(openRes.buffer.toString('utf-8')).toBe('col1,col2');

      // Không có \r\n hay \n trước boundary kế tiếp
      const tightBoundary =
        `--${boundary}\r\n` +
        'Content-Disposition: form-data; name="file"; filename="tight.csv"\r\n\r\n' +
        `col1,col2--${boundary}--`;
      const tightRes = extractUploadedFile(
        makeRequest(
          { 'content-type': `multipart/form-data; boundary=${boundary}` },
          Buffer.from(tightBoundary, 'utf-8'),
        ),
        'csv',
      );
      expect(tightRes.buffer.toString('utf-8')).toBe('col1,col2');

      // Nội dung rỗng (0 byte) sát boundary kế tiếp
      const emptyPart =
        `--${boundary}\r\n` +
        'Content-Disposition: form-data; name="file"; filename="empty.csv"\r\n\r\n' +
        `--${boundary}--`;
      const emptyRes = extractUploadedFile(
        makeRequest(
          { 'content-type': `multipart/form-data; boundary=${boundary}` },
          Buffer.from(emptyPart, 'utf-8'),
        ),
        'csv',
      );
      expect(emptyRes.buffer.length).toBe(0);
    });

    it('bỏ qua phân đoạn hỏng không có dấu tách header và báo lỗi khi không có phân đoạn nào có header hợp lệ', () => {
      // Phân đoạn đầu hỏng (không có \r\n\r\n trước boundary tiếp theo), phân đoạn sau hợp lệ
      const partialCorrupt =
        `--${boundary}\r\n` +
        'broken-header-without-separator' +
        `--${boundary}\r\n` +
        'Content-Disposition: form-data; name="file"; filename="recovered.ics"\r\n\r\n' +
        'BEGIN:VCALENDAR\r\n' +
        `--${boundary}--`;
      const recovered = extractUploadedFile(
        makeRequest(
          { 'content-type': `multipart/form-data; boundary=${boundary}` },
          Buffer.from(partialCorrupt, 'utf-8'),
        ),
        'ics',
      );
      expect(recovered.fileName).toBe('recovered.ics');
      expect(recovered.buffer.toString('utf-8')).toBe('BEGIN:VCALENDAR');

      // Toàn bộ phân đoạn đều thiếu header separator -> !sawAnyHeader
      const allCorrupt = `--${boundary}\r\njust-garbage-no-blank-line--${boundary}--`;
      expect(() =>
        extractUploadedFile(
          makeRequest(
            { 'content-type': `multipart/form-data; boundary=${boundary}` },
            Buffer.from(allCorrupt, 'utf-8'),
          ),
          'ics',
        ),
      ).toThrow('Phân đoạn multipart bị hỏng hoặc thiếu phần header');
    });

    it('chọn phân đoạn theo đúng thứ tự ưu tiên (name="file"+filename > name="file" > filename) và dùng tên mặc định khi thiếu filename', () => {
      // 1. Priority 2: có name="file" nhưng không có filename -> mặc định schedule.ics / schedule.csv
      const noFilenamePart =
        `--${boundary}\r\n` +
        'Content-Disposition: form-data; name="file"\r\n\r\n' +
        'PAYLOAD\r\n' +
        `--${boundary}--`;

      const defaultIcs = extractUploadedFile(
        makeRequest(
          { 'content-type': `multipart/form-data; boundary=${boundary}` },
          Buffer.from(noFilenamePart, 'utf-8'),
        ),
        'ics',
      );
      expect(defaultIcs.fileName).toBe('schedule.ics');
      expect(defaultIcs.buffer.toString('utf-8')).toBe('PAYLOAD');

      const defaultCsv = extractUploadedFile(
        makeRequest(
          { 'content-type': `multipart/form-data; boundary=${boundary}` },
          Buffer.from(noFilenamePart, 'utf-8'),
        ),
        'csv',
      );
      expect(defaultCsv.fileName).toBe('schedule.csv');

      // 2. Priority 1: không có name="file" nhưng có filename
      const otherFieldWithFilename =
        `--${boundary}\r\n` +
        'Content-Disposition: form-data; name="upload"; filename="alt.csv"\r\n\r\n' +
        'ALT_DATA\r\n' +
        `--${boundary}--`;
      const altRes = extractUploadedFile(
        makeRequest(
          { 'content-type': `multipart/form-data; boundary=${boundary}` },
          Buffer.from(otherFieldWithFilename, 'utf-8'),
        ),
        'csv',
      );
      expect(altRes.fileName).toBe('alt.csv');
      expect(altRes.buffer.toString('utf-8')).toBe('ALT_DATA');

      // 3. Priority 3 đứng sau Priority 1 -> vẫn ưu tiên chọn Priority 3
      const multiParts =
        `--${boundary}\r\n` +
        'Content-Disposition: form-data; name="note"\r\n\r\n' +
        'metadata\r\n' +
        `--${boundary}\r\n` +
        'Content-Disposition: form-data; name="attachment"; filename="other.csv"\r\n\r\n' +
        'WRONG\r\n' +
        `--${boundary}\r\n` +
        'Content-Disposition: form-data; name="file"; filename="preferred.csv"\r\n\r\n' +
        'RIGHT\r\n' +
        `--${boundary}--`;
      const preferred = extractUploadedFile(
        makeRequest(
          { 'content-type': `multipart/form-data; boundary=${boundary}` },
          Buffer.from(multiParts, 'utf-8'),
        ),
        'csv',
      );
      expect(preferred.fileName).toBe('preferred.csv');
      expect(preferred.buffer.toString('utf-8')).toBe('RIGHT');

      // 4. Priority 0 (chỉ có trường văn bản thường) -> không tìm thấy tệp đính kèm
      const metadataOnly =
        `--${boundary}\r\n` +
        'Content-Disposition: form-data; name="note"\r\n\r\n' +
        'only text\r\n' +
        `--${boundary}--`;
      expect(() =>
        extractUploadedFile(
          makeRequest(
            { 'content-type': `multipart/form-data; boundary=${boundary}` },
            Buffer.from(metadataOnly, 'utf-8'),
          ),
          'ics',
        ),
      ).toThrow('Không tìm thấy tệp đính kèm. Vui lòng gửi tệp có định dạng .ics');
    });

    it('từ chối đuôi tệp sai (422 FileInvalidError) và tên tệp vượt quá 255 ký tự (400 ValidationError) trong multipart', () => {
      const wrongExtPayload =
        `--${boundary}\r\n` +
        'Content-Disposition: form-data; name="file"; filename="lich_hoc.pdf"\r\n\r\n' +
        '%PDF-1.7\r\n' +
        `--${boundary}--`;
      try {
        extractUploadedFile(
          makeRequest(
            { 'content-type': `multipart/form-data; boundary=${boundary}` },
            Buffer.from(wrongExtPayload, 'utf-8'),
          ),
          'ics',
        );
        expect.unreachable('Phải ném FileInvalidError khi đuôi tệp sai');
      } catch (err) {
        expect(err).toBeInstanceOf(FileInvalidError);
        const fileErr = err as FileInvalidError;
        expect(fileErr.statusCode).toBe(422);
        expect(fileErr.code).toBe('FILE_INVALID');
        expect(fileErr.totalErrors).toBe(1);
      }

      const name256 = `${'a'.repeat(252)}.csv`;
      expect(name256.length).toBe(256);
      const longNamePayload =
        `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="file"; filename="${name256}"\r\n\r\n` +
        'data\r\n' +
        `--${boundary}--`;
      expect(() =>
        extractUploadedFile(
          makeRequest(
            { 'content-type': `multipart/form-data; boundary=${boundary}` },
            Buffer.from(longNamePayload, 'utf-8'),
          ),
          'csv',
        ),
      ).toThrow('Tên tệp không được vượt quá 255 ký tự');
    });
  });

  // -------------------------------------------------------------------------
  // 2. Raw Buffer (express.raw)
  // -------------------------------------------------------------------------
  describe('Chế độ Buffer nhị phân trực tiếp', () => {
    it('chấp nhận Buffer kèm x-filename hợp lệ và dùng tên mặc định khi thiếu x-filename hoặc content-type', () => {
      const payload = Buffer.from('BEGIN:VCALENDAR', 'utf-8');

      const withName = extractUploadedFile(
        makeRequest({ 'x-filename': '  custom.ics  ' }, payload),
        'ics',
      );
      expect(withName.fileName).toBe('custom.ics');
      expect(withName.buffer).toBe(payload);

      const defaultIcs = extractUploadedFile(makeRequest({}, payload), 'ics');
      expect(defaultIcs.fileName).toBe('schedule.ics');

      const defaultCsv = extractUploadedFile(makeRequest({}, Buffer.from('a,b')), 'csv');
      expect(defaultCsv.fileName).toBe('schedule.csv');
    });

    it('từ chối x-filename sai đuôi mở rộng (422) hoặc vượt quá 255 ký tự (400) ở chế độ Buffer', () => {
      const wrongExtReq = makeRequest({ 'x-filename': 'schedule.txt' }, Buffer.from('abc'));
      expect(() => extractUploadedFile(wrongExtReq, 'csv')).toThrow(FileInvalidError);

      const exact255 = `${'b'.repeat(251)}.ics`;
      expect(exact255.length).toBe(255);
      expect(
        extractUploadedFile(makeRequest({ 'x-filename': exact255 }, Buffer.from('ok')), 'ics')
          .fileName,
      ).toBe(exact255);

      const over255 = `${'b'.repeat(252)}.ics`;
      expect(over255.length).toBe(256);
      expect(() =>
        extractUploadedFile(makeRequest({ 'x-filename': over255 }, Buffer.from('ok')), 'ics'),
      ).toThrow('Tên tệp không được vượt quá 255 ký tự');
    });
  });

  // -------------------------------------------------------------------------
  // 3. Raw String (text/calendar, text/csv)
  // -------------------------------------------------------------------------
  describe('Chế độ chuỗi văn bản thô (raw string)', () => {
    it('chuyển đổi chuỗi UTF-8 thành Buffer, nhận x-filename hợp lệ và gán tên mặc định khi không gửi x-filename', () => {
      const withName = extractUploadedFile(
        makeRequest({ 'content-type': 'text/csv', 'x-filename': '  tkb.csv  ' }, 'Tên môn học,Thứ'),
        'csv',
      );
      expect(withName.fileName).toBe('tkb.csv');
      expect(withName.buffer.toString('utf-8')).toBe('Tên môn học,Thứ');

      const defaultIcs = extractUploadedFile(
        makeRequest({ 'content-type': 'text/calendar' }, 'BEGIN:VCALENDAR'),
        'ics',
      );
      expect(defaultIcs.fileName).toBe('schedule.ics');
      expect(defaultIcs.buffer.toString('utf-8')).toBe('BEGIN:VCALENDAR');

      const defaultCsv = extractUploadedFile(
        makeRequest({ 'content-type': 'text/csv' }, 'a,b,c'),
        'csv',
      );
      expect(defaultCsv.fileName).toBe('schedule.csv');
    });

    it('từ chối x-filename sai đuôi mở rộng (422) hoặc vượt quá 255 ký tự (400) ở chế độ chuỗi thô', () => {
      const wrongExtReq = makeRequest(
        { 'content-type': 'text/plain', 'x-filename': 'timetable.docx' },
        'content',
      );
      expect(() => extractUploadedFile(wrongExtReq, 'ics')).toThrow(FileInvalidError);

      const exact255 = `${'c'.repeat(251)}.csv`;
      expect(
        extractUploadedFile(
          makeRequest({ 'content-type': 'text/csv', 'x-filename': exact255 }, 'a,b'),
          'csv',
        ).fileName,
      ).toBe(exact255);

      const over255 = `${'c'.repeat(252)}.csv`;
      expect(() =>
        extractUploadedFile(
          makeRequest({ 'content-type': 'text/csv', 'x-filename': over255 }, 'a,b'),
          'csv',
        ),
      ).toThrow('Tên tệp không được vượt quá 255 ký tự');
    });
  });

  // -------------------------------------------------------------------------
  // 4. Thiếu dữ liệu tệp hoàn toàn
  // -------------------------------------------------------------------------
  describe('Khi yêu cầu không chứa tệp đính kèm', () => {
    it('ném ValidationError (400) kèm details field=file khi req.body là undefined hoặc object thường', () => {
      const missingBodyReq = makeRequest({ 'content-type': 'application/json' }, undefined);
      expect(() => extractUploadedFile(missingBodyReq, 'ics')).toThrow(ValidationError);

      try {
        extractUploadedFile(makeRequest({ 'content-type': 'application/json' }, {}), 'csv');
        expect.unreachable('Phải ném ValidationError khi req.body không chứa tệp');
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const valErr = err as ValidationError;
        expect(valErr.statusCode).toBe(400);
        expect(valErr.message).toContain('.csv');
        expect(valErr.details).toEqual([{ field: 'file', issue: 'bắt buộc tải lên tệp' }]);
      }
    });
  });
});
