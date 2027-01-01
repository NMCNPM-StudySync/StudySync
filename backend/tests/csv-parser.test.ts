import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  getMaxImportFileBytes,
  isImportFileSizeAllowed,
} from '../src/modules/events/calendar-import.service';
import {
  CsvParser,
  MAX_CSV_ERRORS,
  MAX_CSV_OCCURRENCES_PER_ROW,
  MAX_CSV_TOTAL_EVENTS,
  detectCsvDelimiter,
  parseCsvSchedule,
  stripCsvFormulaPrefix,
} from '../src/utils/csv-parser';
import { countCodePoints } from '../src/utils/validation';

const SAMPLES_CSV_DIR = path.resolve(__dirname, '../../samples/import/csv');

const CSV_HEADER =
  'Tên môn học,Thứ trong tuần,Ngày bắt đầu,Ngày kết thúc,Giờ bắt đầu,Giờ kết thúc,Phòng học,Ghi chú';

function readSampleCsv(fileName: string): Buffer {
  return fs.readFileSync(path.join(SAMPLES_CSV_DIR, fileName));
}

describe('CSV Schedule Parser (Issue #203 - BR-05, BR-06, BR-07, BR-08)', () => {
  const parser = new CsvParser();
  const originalMaxMb = process.env.MAX_IMPORT_FILE_MB;

  afterEach(() => {
    if (originalMaxMb === undefined) {
      delete process.env.MAX_IMPORT_FILE_MB;
    } else {
      process.env.MAX_IMPORT_FILE_MB = originalMaxMb;
    }
  });

  // -------------------------------------------------------------------------
  // 1. Toàn bộ 21 tệp mẫu trong samples/import/csv/
  // -------------------------------------------------------------------------
  describe('Bộ 21 tệp mẫu kiểm thử CSV (samples/import/csv)', () => {
    it('nạp thành công 00_valid_standard.csv với source = csv, ngoặc kép RFC 4180 và phòng học mặc định (Trực tuyến)', () => {
      const result = parser.parse(readSampleCsv('00_valid_standard.csv'));

      expect(result.errors).toHaveLength(0);
      expect(result.totalErrors).toBe(0);
      expect(result.events.length).toBeGreaterThan(7);
      expect(result.events.every((e) => e.source === 'csv')).toBe(true);
      expect(result.events.every((e) => e.kind === 'class')).toBe(true);

      const webCourse = result.events.find((e) => e.title === 'Lập trình Web, Nhóm 1');
      expect(webCourse).toBeDefined();
      expect(webCourse?.location).toBe('Phòng máy C.31, Tầng 3');

      const onlineCourse = result.events.find((e) => e.title === 'Chuyên đề Doanh nghiệp');
      expect(onlineCourse).toBeDefined();
      expect(onlineCourse?.location).toBe('(Trực tuyến)');
      expect(onlineCourse?.notes).toContain('Lớp học trực tuyến');
    });

    it('chấp nhận valid_D1_nfd_exact_200.csv (NFD sau NFC đúng 200 ký tự theo BR-08)', () => {
      const result = parser.parse(readSampleCsv('valid_D1_nfd_exact_200.csv'));

      expect(result.errors).toHaveLength(0);
      expect(result.totalErrors).toBe(0);
      expect(result.events.length).toBeGreaterThan(0);
      const firstTitle = result.events[0]?.title ?? '';
      expect(countCodePoints(firstTitle)).toBe(200);
      expect(firstTitle).toBe(firstTitle.normalize('NFC'));
      expect(result.events[0]?.source).toBe('csv');
    });

    it('bỏ qua các dòng chỉ chứa khoảng trắng hoặc tab trong valid_D3_whitespace_rows.csv', () => {
      const result = parser.parse(readSampleCsv('valid_D3_whitespace_rows.csv'));

      expect(result.errors).toHaveLength(0);
      expect(result.totalErrors).toBe(0);
      expect(result.events.length).toBeGreaterThan(0);
    });

    it('từ chối err_A1_empty_file.csv (0 byte)', () => {
      const result = parser.parse(readSampleCsv('err_A1_empty_file.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(1);
      expect(result.errors[0]?.line).toBeUndefined();
      expect(result.errors[0]?.issue).toContain('Tệp không đúng định dạng hoặc tệp rỗng');
    });

    it('từ chối err_A2_header_only.csv (chỉ có dòng tiêu đề)', () => {
      const result = parser.parse(readSampleCsv('err_A2_header_only.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(1);
      expect(result.errors[0]?.line).toBeUndefined();
      expect(result.errors[0]?.issue).toContain('Tệp không chứa bản ghi thời khóa biểu nào');
    });

    it('từ chối err_A3_missing_required_cols.csv và báo đúng dòng 1', () => {
      const result = parser.parse(readSampleCsv('err_A3_missing_required_cols.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(2);
      expect(result.errors.every((e) => e.line === 1)).toBe(true);
      expect(result.errors.some((e) => e.issue.includes("'Tên môn học'"))).toBe(true);
      expect(result.errors.some((e) => e.issue.includes("'Giờ kết thúc'"))).toBe(true);
    });

    it('từ chối err_A4_column_mismatch.csv tại đúng dòng 3 và dòng 4', () => {
      const result = parser.parse(readSampleCsv('err_A4_column_mismatch.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(2);
      expect(result.errors.map((e) => e.line)).toEqual([3, 4]);
    });

    it('từ chối err_A5_unbalanced_quotes.csv tại đúng dòng 2', () => {
      const result = parser.parse(readSampleCsv('err_A5_unbalanced_quotes.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(1);
      expect(result.errors[0]?.line).toBe(2);
      expect(result.errors[0]?.issue).toContain('Dấu ngoặc kép không đóng');
    });

    it('từ chối err_A6_missing_time_values.csv tại đúng dòng 2 và dòng 3', () => {
      const result = parser.parse(readSampleCsv('err_A6_missing_time_values.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(2);
      expect(result.errors.map((e) => e.line)).toEqual([2, 3]);
      expect(result.errors[0]?.issue).toContain(
        'Thiếu giá trị bắt buộc ở cột Giờ bắt đầu hoặc Giờ kết thúc',
      );
    });

    it('từ chối err_B1_dtend_before_dtstart.csv tại dòng 2', () => {
      const result = parser.parse(readSampleCsv('err_B1_dtend_before_dtstart.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(1);
      expect(result.errors[0]?.line).toBe(2);
      expect(result.errors[0]?.issue).toContain('Thời gian kết thúc phải sau thời gian bắt đầu');
    });

    it('từ chối err_B2_dtend_equals_dtstart.csv tại dòng 2', () => {
      const result = parser.parse(readSampleCsv('err_B2_dtend_equals_dtstart.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(1);
      expect(result.errors[0]?.line).toBe(2);
      expect(result.errors[0]?.issue).toContain('Thời gian kết thúc phải sau thời gian bắt đầu');
    });

    it('từ chối err_C1_invalid_time_format.csv tại đúng các dòng 2, 3, 4', () => {
      const result = parser.parse(readSampleCsv('err_C1_invalid_time_format.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(3);
      expect(result.errors.map((e) => e.line)).toEqual([2, 3, 4]);
      expect(result.errors.every((e) => e.issue.includes('Định dạng giờ không hợp lệ'))).toBe(true);
    });

    it('từ chối err_C2_invalid_date_format.csv tại đúng các dòng 2, 3', () => {
      const result = parser.parse(readSampleCsv('err_C2_invalid_date_format.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(2);
      expect(result.errors.map((e) => e.line)).toEqual([2, 3]);
      expect(result.errors.every((e) => e.issue.includes('Định dạng ngày không hợp lệ'))).toBe(
        true,
      );
    });

    it('từ chối err_C3_invalid_calendar_date.csv tại đúng các dòng 2, 3', () => {
      const result = parser.parse(readSampleCsv('err_C3_invalid_calendar_date.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(2);
      expect(result.errors.map((e) => e.line)).toEqual([2, 3]);
      expect(result.errors.every((e) => e.issue.includes('không tồn tại trên thực tế'))).toBe(true);
    });

    it('từ chối err_C4_invalid_weekday.csv tại đúng các dòng 2, 3', () => {
      const result = parser.parse(readSampleCsv('err_C4_invalid_weekday.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(2);
      expect(result.errors.map((e) => e.line)).toEqual([2, 3]);
      expect(result.errors.every((e) => e.issue.includes('Thứ trong tuần không hợp lệ'))).toBe(
        true,
      );
    });

    it('từ chối err_C5_start_date_after_end_date.csv tại dòng 2', () => {
      const result = parser.parse(readSampleCsv('err_C5_start_date_after_end_date.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(1);
      expect(result.errors[0]?.line).toBe(2);
      expect(result.errors[0]?.issue).toContain(
        'Ngày bắt đầu đợt học phải trước hoặc bằng ngày kết thúc',
      );
    });

    it('từ chối err_C6_no_matching_weekday.csv tại dòng 2', () => {
      const result = parser.parse(readSampleCsv('err_C6_no_matching_weekday.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(1);
      expect(result.errors[0]?.line).toBe(2);
      expect(result.errors[0]?.issue).toContain('không chứa ngày Thứ');
    });

    it('từ chối err_D1_title_over_200.csv tại dòng 2 (NFD sau NFC là 201 ký tự)', () => {
      const result = parser.parse(readSampleCsv('err_D1_title_over_200.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(1);
      expect(result.errors[0]?.line).toBe(2);
      expect(result.errors[0]?.issue).toContain('200 ký tự');
    });

    it('từ chối err_D2_broken_encoding_ansi.csv khi tệp không phải UTF-8', () => {
      const result = parser.parse(readSampleCsv('err_D2_broken_encoding_ansi.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(1);
      expect(result.errors[0]?.issue).toContain('UTF-8');
    });

    it('từ chối nguyên tử err_D4_multi_errors_batch.csv: báo đủ 4 lỗi tại dòng 3, 4, 5, 6 và không trả về dòng 2 hợp lệ', () => {
      const result = parser.parse(readSampleCsv('err_D4_multi_errors_batch.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(4);
      expect(result.errors.map((e) => e.line)).toEqual([3, 4, 5, 6]);
    });

    it('cắt danh sách lỗi tại đúng 20 phần tử khi err_D5_over_20_errors.csv có 22 lỗi', () => {
      const result = parser.parse(readSampleCsv('err_D5_over_20_errors.csv'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(22);
      expect(result.errors).toHaveLength(MAX_CSV_ERRORS);
    });
  });

  // -------------------------------------------------------------------------
  // 2. Nhận diện dấu phân cách ',' và ';' & RFC 4180
  // -------------------------------------------------------------------------
  describe('Tự động nhận diện dấu phân cách (comma và semicolon) & RFC 4180', () => {
    it('nhận diện dấu chấm phẩy (;) có và không có UTF-8 BOM', () => {
      const csvNoBom = [
        'Tên môn học;Thứ trong tuần;Ngày bắt đầu;Ngày kết thúc;Giờ bắt đầu;Giờ kết thúc;Phòng học',
        'Cơ sở dữ liệu;Tư;09/09/2026;09/09/2026;13:30;16:30;F.201',
      ].join('\r\n');
      const csvWithBom = Buffer.from(`\uFEFF${csvNoBom}`, 'utf-8');

      expect(detectCsvDelimiter(csvNoBom)).toBe(';');

      const resNoBom = parseCsvSchedule(csvNoBom);
      const resWithBom = parser.parse(csvWithBom);

      for (const res of [resNoBom, resWithBom]) {
        expect(res.errors).toHaveLength(0);
        expect(res.events).toHaveLength(1);
        expect(res.events[0]?.title).toBe('Cơ sở dữ liệu');
        expect(res.events[0]?.source).toBe('csv');
        expect(res.events[0]?.location).toBe('F.201');
      }
    });

    it('bảo vệ dấu phẩy trong ngoặc kép của tệp phân cách dấu chấm phẩy và ngược lại', () => {
      const semicolonWithCommaInQuotes = [
        'Tên môn học;Thứ trong tuần;Ngày bắt đầu;Ngày kết thúc;Giờ bắt đầu;Giờ kết thúc;Phòng học;Ghi chú;Thông tin thêm (nếu có, tùy chọn)',
        '"Lập trình Web, Nhóm 1";Hai;07/09/2026;07/09/2026;07:30;09:30;"C.31, Tầng 3";"Mang theo ""thẻ SV""";Tùy chọn',
      ].join('\n');

      const commaWithSemicolonInQuotes = [
        'Tên môn học,Thứ trong tuần,Ngày bắt đầu,Ngày kết thúc,Giờ bắt đầu,Giờ kết thúc,Phòng học,Ghi chú (nếu có; tùy chọn)',
        '"Mạng máy tính; Thực hành",Ba,08/09/2026,08/09/2026,09:30,11:30,"Phòng F.102; CS1",',
      ].join('\n');

      expect(detectCsvDelimiter(semicolonWithCommaInQuotes)).toBe(';');
      expect(detectCsvDelimiter(commaWithSemicolonInQuotes)).toBe(',');

      const resSemi = parser.parse(semicolonWithCommaInQuotes);
      expect(resSemi.errors).toHaveLength(0);
      expect(resSemi.events[0]?.title).toBe('Lập trình Web, Nhóm 1');
      expect(resSemi.events[0]?.location).toBe('C.31, Tầng 3');
      expect(resSemi.events[0]?.notes).toBe('Mang theo "thẻ SV"');

      const resComma = parser.parse(commaWithSemicolonInQuotes);
      expect(resComma.errors).toHaveLength(0);
      expect(resComma.events[0]?.title).toBe('Mạng máy tính; Thực hành');
      expect(resComma.events[0]?.location).toBe('Phòng F.102; CS1');
    });

    it('giữ chính xác số dòng gốc sau ô ngoặc kép nhiều dòng (multiline quoted cell)', () => {
      const csv = [
        CSV_HEADER,
        '"Nhập môn\r\nCông nghệ\r\nPhần mềm",Hai,07/09/2026,07/09/2026,07:30,09:30,GĐ1,Hợp lệ 3 dòng',
        'Môn lỗi logic giờ,Ba,08/09/2026,08/09/2026,11:00,09:00,C.31,Phải báo đúng dòng 5',
      ].join('\r\n');

      const result = parser.parse(csv);

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(1);
      expect(result.errors[0]?.line).toBe(5);
    });
  });

  // -------------------------------------------------------------------------
  // 3. Kiểm tra biên BR-05, BR-06, BR-07, BR-08
  // -------------------------------------------------------------------------
  describe('Quy định nghiệp vụ BR-05, BR-06, BR-07, BR-08', () => {
    it('BR-05: kiểm tra ngưỡng 5 MB (5.242.880 byte hợp lệ, 5.242.881 byte từ chối) và cấu hình động MAX_IMPORT_FILE_MB', () => {
      expect(getMaxImportFileBytes()).toBe(5 * 1024 * 1024);
      expect(isImportFileSizeAllowed(5_242_880)).toBe(true);
      expect(isImportFileSizeAllowed(5_242_881)).toBe(false);

      process.env.MAX_IMPORT_FILE_MB = '2';
      expect(getMaxImportFileBytes()).toBe(2 * 1024 * 1024);
      expect(isImportFileSizeAllowed(2 * 1024 * 1024)).toBe(true);
      expect(isImportFileSizeAllowed(2 * 1024 * 1024 + 1)).toBe(false);
    });

    it('BR-06 (TC-14): tệp có đúng 20 dòng lỗi trả đủ 20 lỗi (dòng 2 đến 21) và totalErrors = 20; tệp 21 lỗi cắt đúng 20 lỗi đầu tiên và totalErrors = 21', () => {
      const makeErrorRows = (count: number) =>
        [
          CSV_HEADER,
          ...Array.from(
            { length: count },
            (_, idx) => `Môn ${idx + 1},Hai,07/09/2026,07/09/2026,12:00,09:00,C.31,Lỗi`,
          ),
        ].join('\n');

      const res20 = parser.parse(makeErrorRows(20));
      expect(res20.events).toHaveLength(0);
      expect(res20.totalErrors).toBe(20);
      expect(res20.errors).toHaveLength(20);
      expect(res20.errors.map((e) => e.line)).toEqual(Array.from({ length: 20 }, (_, i) => i + 2));

      const res21 = parser.parse(makeErrorRows(21));
      expect(res21.events).toHaveLength(0);
      expect(res21.totalErrors).toBe(21);
      expect(res21.errors).toHaveLength(20);
      expect(res21.errors.map((e) => e.line)).toEqual(Array.from({ length: 20 }, (_, i) => i + 2));
    });

    it('BR-06 (TC-13): 99 dòng hợp lệ và dòng thứ 100 bị lỗi -> từ chối toàn bộ tệp', () => {
      const rows = [CSV_HEADER];
      for (let i = 0; i < 99; i++) {
        rows.push(`Môn học ${i + 1},Hai,07/09/2026,07/09/2026,07:30,09:30,C.31,`);
      }
      rows.push('Môn lỗi cuối tệp,Ba,31/02/2026,31/02/2026,07:30,09:30,C.31,');

      const result = parser.parse(rows.join('\n'));

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(1);
      expect(result.errors[0]?.line).toBe(101);
    });

    it('BR-07: chuyển đổi chính xác giờ Việt Nam (UTC+7) sang UTC, kể cả ca sớm vắt qua ngày UTC trước đó', () => {
      const csv = [
        CSV_HEADER,
        'Tiết sáng chuẩn,Hai,07/09/2026,07/09/2026,07:30,11:30,GĐ1,',
        'Tiết sáng sớm 06:30,Hai,07/09/2026,07/09/2026,06:30,08:00,C.31,',
      ].join('\n');

      const result = parser.parse(csv);

      expect(result.errors).toHaveLength(0);
      expect(result.events).toHaveLength(2);
      expect(result.events[0]?.startsAt.toISOString()).toBe('2026-09-07T00:30:00.000Z');
      expect(result.events[0]?.endsAt.toISOString()).toBe('2026-09-07T04:30:00.000Z');
      expect(result.events[1]?.startsAt.toISOString()).toBe('2026-09-06T23:30:00.000Z');
      expect(result.events[1]?.endsAt.toISOString()).toBe('2026-09-07T01:00:00.000Z');
    });

    it('BR-08: chuẩn hóa NFC tiêu đề NFD/header, cắt khoảng trắng, từ chối chuỗi rỗng và đếm đúng emoji theo code point', () => {
      const nfd200 = 'e\u0302\u0301'.repeat(200);
      const nfd201 = 'e\u0302\u0301'.repeat(201);
      const emoji200 = `${'a'.repeat(199)}🎓`;
      const emoji201 = `${'a'.repeat(200)}🎓`;
      const nfdHeader =
        'Te\u0302n mo\u0302n ho\u0323c,Thu\u031b\u0301 trong tua\u0302\u0300n,Nga\u0300y ba\u0306\u0301t đa\u0302\u0300u,Nga\u0300y ke\u0302\u0301t thu\u0301c,Gio\u031b\u0300 ba\u0306\u0301t đa\u0302\u0300u,Gio\u031b\u0300 ke\u0302\u0301t thu\u0301c,Pho\u0300ng ho\u0323c';

      const validRes = parser.parse(
        [
          nfdHeader,
          `  ${nfd200}  ,Chủ Nhật,06/09/2026,06/09/2026,08:00,10:00,`,
          `${emoji200},Hai,07/09/2026,07/09/2026,08:00,10:00,C.31`,
        ].join('\n'),
      );

      expect(validRes.errors).toHaveLength(0);
      expect(validRes.events).toHaveLength(2);
      expect(validRes.events[0]?.title).toBe(nfd200.normalize('NFC'));
      expect(countCodePoints(validRes.events[0]?.title ?? '')).toBe(200);
      expect(validRes.events[0]?.location).toBe('(Trực tuyến)');
      expect(countCodePoints(validRes.events[1]?.title ?? '')).toBe(200);

      const invalidRes = parser.parse(
        [
          CSV_HEADER,
          `${nfd201},Hai,07/09/2026,07/09/2026,08:00,10:00,C.31,`,
          `${emoji201},Hai,07/09/2026,07/09/2026,08:00,10:00,C.31,`,
          '"   \t  ",Hai,07/09/2026,07/09/2026,08:00,10:00,C.31,',
        ].join('\n'),
      );

      expect(invalidRes.events).toHaveLength(0);
      expect(invalidRes.totalErrors).toBe(3);
      expect(invalidRes.errors.map((e) => e.line)).toEqual([2, 3, 4]);
    });

    it('TC-25 (BR-06, BR-08): từ chối tệp .csv có dòng số 3 thiếu Tên môn học hoặc chỉ chứa dấu cách', () => {
      const emptyTitleCsv = [
        CSV_HEADER,
        'Nhập môn CNPM,Hai,07/09/2026,07/09/2026,07:30,09:30,GĐ1,',
        ',Ba,08/09/2026,08/09/2026,07:30,09:30,C.31,',
      ].join('\n');

      const resEmpty = parser.parse(emptyTitleCsv);
      expect(resEmpty.events).toHaveLength(0);
      expect(resEmpty.totalErrors).toBe(1);
      expect(resEmpty.errors[0]?.line).toBe(3);
      expect(resEmpty.errors[0]?.issue).toContain('Thiếu tên môn học');

      const spacesTitleCsv = [
        CSV_HEADER,
        'Nhập môn CNPM,Hai,07/09/2026,07/09/2026,07:30,09:30,GĐ1,',
        '   ,Ba,08/09/2026,08/09/2026,07:30,09:30,C.31,',
      ].join('\n');

      const resSpaces = parser.parse(spacesTitleCsv);
      expect(resSpaces.events).toHaveLength(0);
      expect(resSpaces.totalErrors).toBe(1);
      expect(resSpaces.errors[0]?.line).toBe(3);
      expect(resSpaces.errors[0]?.issue).toContain('Thiếu tên môn học');
    });

    it('TC-77 (BR-06, BR-08): chấp nhận dòng .csv có Tên môn học "e\\u0323\\u0302".repeat(200) (NFD 600 code point thô -> NFC đúng 200 code point)', () => {
      const nfd600 = 'e\u0323\u0302'.repeat(200);
      expect([...nfd600].length).toBe(600);

      const csv = [CSV_HEADER, `${nfd600},Hai,07/09/2026,07/09/2026,07:30,09:30,GĐ1,`].join('\n');

      const result = parser.parse(csv);
      expect(result.errors).toHaveLength(0);
      expect(result.totalErrors).toBe(0);
      expect(result.events).toHaveLength(1);
      expect(result.events[0]?.title).toBe('ệ'.repeat(200));
      expect(countCodePoints(result.events[0]?.title ?? '')).toBe(200);
    });

    it('từ chối chuỗi ngày/giờ có ký tự rác ở đuôi và kiểm tra năm nhuận chặt chẽ', () => {
      const invalidFormatCsv = [
        CSV_HEADER,
        'Ngày có chữ ở đuôi,Hai,07abc/09/2026,07/09/2026,07:30,09:30,C.31,',
        'Giờ có chữ ở đuôi,Hai,07/09/2026,07/09/2026,08x:30,09:30,C.31,',
        'Phút 1 chữ số,Hai,07/09/2026,07/09/2026,08:3,09:30,C.31,',
        'Năm không nhuận 29/02/2026,Chủ Nhật,29/02/2026,29/02/2026,08:00,10:00,C.31,',
      ].join('\n');

      const invalidRes = parser.parse(invalidFormatCsv);
      expect(invalidRes.events).toHaveLength(0);
      expect(invalidRes.totalErrors).toBe(4);
      expect(invalidRes.errors.map((e) => e.line)).toEqual([2, 3, 4, 5]);

      const leapYearCsv = [
        CSV_HEADER,
        'Năm nhuận 29/02/2028,Ba,29/02/2028,29/02/2028,08:00,10:00,C.31,',
      ].join('\n');
      const leapRes = parser.parse(leapYearCsv);
      expect(leapRes.errors).toHaveLength(0);
      expect(leapRes.events).toHaveLength(1);
    });

    it('hỗ trợ giá trị đầy đủ Thứ Hai..Thứ Bảy, chuẩn hóa câu lỗi ngày không khớp và từ chối dấu tách ngày hỗn hợp', () => {
      const fullWeekdaysCsv = [
        CSV_HEADER,
        'Môn 1,Thứ Hai,07/09/2026,07/09/2026,07:30,09:30,GĐ1,',
        'Môn 2,  Thứ   Ba  ,08/09/2026,08/09/2026,07:30,09:30,GĐ1,',
        'Môn 3,Thu Tu,09/09/2026,09/09/2026,07:30,09:30,GĐ1,',
        'Môn 4,Thứ Năm,10/09/2026,10/09/2026,07:30,09:30,GĐ1,',
        'Môn 5,Thứ Sáu,11/09/2026,11/09/2026,07:30,09:30,GĐ1,',
        'Môn 6,Thứ Bảy,12/09/2026,12/09/2026,07:30,09:30,GĐ1,',
      ].join('\n');

      const fullRes = parser.parse(fullWeekdaysCsv);
      expect(fullRes.errors).toHaveLength(0);
      expect(fullRes.events).toHaveLength(6);

      const invalidWeekdayAndMixedDateCsv = [
        CSV_HEADER,
        'Sai thứ,Thứ Chủ Nhật,07/09/2026,07/09/2026,07:30,09:30,C.31,',
        'Dấu tách ngày hỗn hợp,Thứ Hai,07/09-2026,07/09/2026,07:30,09:30,C.31,',
        'Không khớp Chủ Nhật,Chủ Nhật,07/09/2026,08/09/2026,07:30,09:30,C.31,',
        'Không khớp Thứ Hai,Thứ Hai,03/11/2026,06/11/2026,07:30,09:30,C.31,',
      ].join('\n');

      const errRes = parser.parse(invalidWeekdayAndMixedDateCsv);
      expect(errRes.events).toHaveLength(0);
      expect(errRes.totalErrors).toBe(4);
      expect(errRes.errors[0]?.line).toBe(2);
      expect(errRes.errors[1]?.line).toBe(3);
      expect(errRes.errors[1]?.issue).toContain('Định dạng ngày không hợp lệ');
      expect(errRes.errors[2]?.issue).toContain('không chứa ngày Chủ Nhật nào');
      expect(errRes.errors[2]?.issue).not.toContain('Thứ Chủ Nhật');
      expect(errRes.errors[3]?.issue).toContain('không chứa ngày Thứ Hai nào');
      expect(errRes.errors[3]?.issue).not.toContain('Thứ Thứ Hai');
    });

    it('áp trần an toàn số buổi bung lặp mỗi dòng (150) và tổng số sự kiện mỗi tệp (5000)', () => {
      const overRowCapCsv = [
        CSV_HEADER,
        'Môn kéo dài 5 năm,Thứ Hai,07/09/2026,07/09/2031,07:30,09:30,GĐ1,',
      ].join('\n');

      const rowCapRes = parser.parse(overRowCapCsv);
      expect(rowCapRes.events).toHaveLength(0);
      expect(rowCapRes.totalErrors).toBe(1);
      expect(rowCapRes.errors[0]?.line).toBe(2);
      expect(rowCapRes.errors[0]?.issue).toContain(`${MAX_CSV_OCCURRENCES_PER_ROW} buổi học`);

      // 35 dòng x 145 buổi/dòng = 5075 sự kiện (> MAX_CSV_TOTAL_EVENTS = 5000)
      const totalCapRows = [CSV_HEADER];
      for (let i = 0; i < 35; i++) {
        totalCapRows.push(`Môn ${i + 1},Thứ Hai,07/09/2026,15/06/2029,07:30,09:30,GĐ1,`);
      }

      const totalCapRes = parser.parse(totalCapRows.join('\n'));
      expect(totalCapRes.events).toHaveLength(0);
      expect(totalCapRes.totalErrors).toBe(1);
      expect(totalCapRes.errors[0]?.line).toBe(36);
      expect(totalCapRes.errors[0]?.issue).toContain(`${MAX_CSV_TOTAL_EVENTS} sự kiện`);
    });
  });

  // -------------------------------------------------------------------------
  // 4. Ca biên bổ sung cho độ phủ nhánh (Issue #342)
  // -------------------------------------------------------------------------
  describe('Ca biên nhận diện dấu phân cách, dòng rỗng và kiểm tra ngày/giờ (Issue #342)', () => {
    it('detectCsvDelimiter xử lý UTF-8 BOM, dòng trắng đầu tệp, ô tiêu đề trong ngoặc kép có "" và ưu tiên số lượng khi hòa', () => {
      // Gọi trực tiếp detectCsvDelimiter với chuỗi có UTF-8 BOM + dấu chấm phẩy
      const bomSemi =
        '\uFEFFTên môn học;Thứ trong tuần;Ngày bắt đầu;Ngày kết thúc;Giờ bắt đầu;Giờ kết thúc;Phòng học';
      expect(detectCsvDelimiter(bomSemi)).toBe(';');

      // Dòng trắng đầu tệp + tiêu đề bọc ngoặc kép có dấu "" escaped và chứa cả ',' lẫn ';' ngoài ngoặc
      const leadingBlankAndQuotedMixed = [
        '',
        '   ',
        '"Tên ""môn"" học",Thứ trong tuần,Ngày bắt đầu,Ngày kết thúc,Giờ bắt đầu,Giờ kết thúc,Phòng học,Ghi chú; tùy chọn',
        'Nhập môn CNPM,Hai,07/09/2026,07/09/2026,07:30,09:30,GĐ1,',
      ].join('\r\n');
      expect(detectCsvDelimiter(leadingBlankAndQuotedMixed)).toBe(',');

      // Không khớp cột bắt buộc nào nhưng có cả ',' và ';': chọn dấu xuất hiện nhiều hơn
      expect(detectCsvDelimiter('cot1;cot2;cot3,cot4')).toBe(';');
      expect(detectCsvDelimiter('cot1,cot2,cot3;cot4')).toBe(',');
      expect(detectCsvDelimiter('cot1,cot2;cot3')).toBe(',');

      // Dòng tiêu đề không chứa cả ',' lẫn ';' (hoặc chuỗi rỗng) -> mặc định ','
      expect(detectCsvDelimiter('ChiCoMotCot')).toBe(',');
      expect(detectCsvDelimiter('')).toBe(',');
    });

    it('từ chối tệp chỉ chứa dấu phẩy hoặc ô ngoặc kép rỗng và bỏ qua dòng cuối chỉ chứa khoảng trắng/dấu phẩy không có newline', () => {
      const onlyDelimiters = parser.parse(',,,\n,,,');
      expect(onlyDelimiters.events).toHaveLength(0);
      expect(onlyDelimiters.totalErrors).toBe(1);
      expect(onlyDelimiters.errors[0]?.issue).toBe('Tệp không đúng định dạng hoặc tệp rỗng');

      const onlyEmptyQuotes = parser.parse('""');
      expect(onlyEmptyQuotes.events).toHaveLength(0);
      expect(onlyEmptyQuotes.totalErrors).toBe(1);
      expect(onlyEmptyQuotes.errors[0]?.issue).toBe('Tệp không đúng định dạng hoặc tệp rỗng');

      // Dòng cuối không có '\n' kết thúc, chỉ gồm khoảng trắng hoặc dấu phẩy trống -> bỏ qua hợp lệ
      const trailingWhitespaceNoNewline =
        `${CSV_HEADER}\n` +
        'Cơ sở dữ liệu,Hai,07/09/2026,07/09/2026,07:30,09:30,F.201,\n' +
        '   \t  ';
      const resTrailingWs = parser.parse(trailingWhitespaceNoNewline);
      expect(resTrailingWs.errors).toHaveLength(0);
      expect(resTrailingWs.events).toHaveLength(1);

      const trailingEmptyCellsNoNewline =
        `${CSV_HEADER}\n` +
        'Cơ sở dữ liệu,Hai,07/09/2026,07/09/2026,07:30,09:30,F.201,\n' +
        ',,,,,,,';
      const resTrailingCells = parser.parse(trailingEmptyCellsNoNewline);
      expect(resTrailingCells.errors).toHaveLength(0);
      expect(resTrailingCells.events).toHaveLength(1);
    });

    it('báo lỗi đúng cho năm ngoài khoảng [1900, 2100], tháng không tồn tại, Ngày kết thúc sai và Giờ kết thúc sai', () => {
      const csv = [
        CSV_HEADER,
        'Năm quá nhỏ,Hai,07/09/1899,07/09/1899,07:30,09:30,C.31,',
        'Năm quá lớn,Hai,07/09/2101,07/09/2101,07:30,09:30,C.31,',
        'Tháng 0 không tồn tại,Hai,07/00/2026,07/09/2026,07:30,09:30,C.31,',
        'Tháng 13 không tồn tại,Hai,07/13/2026,07/09/2026,07:30,09:30,C.31,',
        'Ngày kết thúc không tồn tại,Hai,07/09/2026,31/02/2026,07:30,09:30,C.31,',
        'Giờ kết thúc sai định dạng,Hai,07/09/2026,07/09/2026,07:30,25:00,C.31,',
      ].join('\n');

      const result = parser.parse(csv);

      expect(result.events).toHaveLength(0);
      expect(result.totalErrors).toBe(6);
      expect(result.errors.map((e) => e.line)).toEqual([2, 3, 4, 5, 6, 7]);
      expect(result.errors[0]?.issue).toContain('Định dạng ngày không hợp lệ');
      expect(result.errors[1]?.issue).toContain('Định dạng ngày không hợp lệ');
      expect(result.errors[2]?.issue).toContain('Tháng 0 không tồn tại');
      expect(result.errors[3]?.issue).toContain('Tháng 13 không tồn tại');
      expect(result.errors[4]?.issue).toContain('Ngày 31/2/2026 không tồn tại trên thực tế');
      expect(result.errors[5]?.issue).toContain('Định dạng giờ không hợp lệ');
    });

    it('bóc đúng 1 dấu nháy đơn chống formula injection trước khi chuẩn hóa và kiểm 200 ký tự (BR-08)', () => {
      expect(stripCsvFormulaPrefix("'=Toán")).toBe('=Toán');
      expect(stripCsvFormulaPrefix("'+123")).toBe('+123');
      expect(stripCsvFormulaPrefix("'-A101")).toBe('-A101');
      expect(stripCsvFormulaPrefix("'@Room")).toBe('@Room');
      expect(stripCsvFormulaPrefix("'\tTab")).toBe('\tTab');
      expect(stripCsvFormulaPrefix("'\rCR")).toBe('\rCR');
      expect(stripCsvFormulaPrefix("'Lớp học")).toBe("'Lớp học");

      const title200 = `=${'A'.repeat(199)}`;
      const csv = [
        CSV_HEADER,
        `'=Toán cao cấp,Hai,07/09/2026,07/09/2026,07:30,09:30,'-F.201,'@Lưu ý đặc biệt`,
        `'${title200},Ba,08/09/2026,08/09/2026,07:30,09:30,'+C.31,'=Ghi chú`,
        `'Lớp đặc biệt,Tư,09/09/2026,09/09/2026,07:30,09:30,"'\tPhòng B","'\rGhi chú B"`,
      ].join('\n');

      const result = parser.parse(csv);
      expect(result.errors).toHaveLength(0);
      expect(result.events).toHaveLength(3);

      expect(result.events[0]?.title).toBe('=Toán cao cấp');
      expect(result.events[0]?.location).toBe('-F.201');
      expect(result.events[0]?.notes).toBe('@Lưu ý đặc biệt');

      expect(result.events[1]?.title).toBe(title200);
      expect(countCodePoints(result.events[1]?.title ?? '')).toBe(200);
      expect(result.events[1]?.location).toBe('+C.31');
      expect(result.events[1]?.notes).toBe('=Ghi chú');

      expect(result.events[2]?.title).toBe("'Lớp đặc biệt");
      expect(result.events[2]?.location).toBe('Phòng B');
      expect(result.events[2]?.notes).toBe('Ghi chú B');
    });
  });
});
