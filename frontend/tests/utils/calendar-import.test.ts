import { describe, expect, it } from 'vitest';
import {
  countTitleCodePoints,
  formatFileSizeVietnamese,
  formatTaskDurationHours,
  MAX_IMPORT_FILE_SIZE_BYTES,
  normalizeTitleNfc,
  parseTaskDurationInputToMinutes,
  stripInternalRuleCodes,
  validateIcsFileBeforeUpload,
} from '../../src/utils/calendar-import';

describe('calendar-import utilities', () => {
  it('kiểm tra chính xác giới hạn biên 5 MB (5.242.880 byte) và đuôi mở rộng .ics', () => {
    expect(MAX_IMPORT_FILE_SIZE_BYTES).toBe(5 * 1024 * 1024);

    // Biên 5 MB - 1 byte và đúng 5 MB: hợp lệ
    expect(
      validateIcsFileBeforeUpload({
        name: 'tkb-hk1.ics',
        size: MAX_IMPORT_FILE_SIZE_BYTES - 1,
      }),
    ).toEqual({ ok: true });

    expect(
      validateIcsFileBeforeUpload({
        name: 'TKB-UPPER.ICS',
        size: MAX_IMPORT_FILE_SIZE_BYTES,
      }),
    ).toEqual({ ok: true });

    // Biên 5 MB + 1 byte: từ chối và không hiển thị mã BR-05
    const overLimitResult = validateIcsFileBeforeUpload({
      name: 'tkb-qua-lon.ics',
      size: MAX_IMPORT_FILE_SIZE_BYTES + 1,
    });
    expect(overLimitResult.ok).toBe(false);
    if (!overLimitResult.ok) {
      expect(overLimitResult.code).toBe('FILE_TOO_LARGE');
      expect(overLimitResult.message).toContain('5 MB');
      expect(overLimitResult.message).not.toMatch(/BR-\d+/i);
    }

    // Sai đuôi mở rộng (.csv, .pdf, không có đuôi)
    for (const invalidName of ['lich.csv', 'lich.pdf', 'lich.txt', 'khong-duoi']) {
      const extResult = validateIcsFileBeforeUpload({ name: invalidName, size: 1024 });
      expect(extResult.ok).toBe(false);
      if (!extResult.ok) {
        expect(extResult.code).toBe('INVALID_EXTENSION');
        expect(extResult.message).not.toMatch(/BR-\d+/i);
      }
    }
  });

  it('tự động áp dụng thời lượng mặc định 1 giờ khi bỏ trống và phân tích đúng số thập phân', () => {
    expect(parseTaskDurationInputToMinutes('')).toEqual({
      ok: true,
      minutes: 60,
      isDefaultApplied: true,
    });
    expect(parseTaskDurationInputToMinutes('   ')).toEqual({
      ok: true,
      minutes: 60,
      isDefaultApplied: true,
    });
    expect(parseTaskDurationInputToMinutes('1')).toEqual({
      ok: true,
      minutes: 60,
      isDefaultApplied: false,
    });
    expect(parseTaskDurationInputToMinutes('1,5')).toEqual({
      ok: true,
      minutes: 90,
      isDefaultApplied: false,
    });
    expect(parseTaskDurationInputToMinutes('2.5')).toEqual({
      ok: true,
      minutes: 150,
      isDefaultApplied: false,
    });
    expect(parseTaskDurationInputToMinutes('0,5')).toEqual({
      ok: true,
      minutes: 30,
      isDefaultApplied: false,
    });
    expect(parseTaskDurationInputToMinutes('24')).toEqual({
      ok: true,
      minutes: 1440,
      isDefaultApplied: false,
    });
    expect(parseTaskDurationInputToMinutes('1 giờ')).toEqual({
      ok: true,
      minutes: 60,
      isDefaultApplied: false,
    });
    expect(parseTaskDurationInputToMinutes('1,5 giờ')).toEqual({
      ok: true,
      minutes: 90,
      isDefaultApplied: false,
    });

    for (const invalidValue of ['0', '0,1', '0.25', '0,49', '-1', '25', 'abc', '1.5h']) {
      const res = parseTaskDurationInputToMinutes(invalidValue);
      expect(res.ok).toBe(false);
    }

    expect(formatTaskDurationHours(60)).toBe('1 giờ');
    expect(formatTaskDurationHours(60)).not.toBe('1,0 giờ');
    expect(formatTaskDurationHours(90)).toBe('1,5 giờ');
    expect(formatTaskDurationHours(30)).toBe('0,5 giờ');
  });

  it('chuẩn hóa NFC, trim khoảng trắng và đếm đúng Unicode code point tối đa 200 ký tự', () => {
    const nfdExact200 = '  ' + 'a\u0301'.repeat(200) + '   ';
    expect(normalizeTitleNfc(nfdExact200)).toBe('\u00e1'.repeat(200));
    expect(countTitleCodePoints(nfdExact200)).toBe(200);

    const emoji200 = '😀'.repeat(200);
    expect(countTitleCodePoints(emoji200)).toBe(200);

    const over200 = 'a\u0301'.repeat(201);
    expect(countTitleCodePoints(over200)).toBe(201);
  });

  it('loại bỏ hoàn toàn các mã BR-xx khỏi thông báo người dùng', () => {
    expect(stripInternalRuleCodes('Dung lượng tệp vượt quá giới hạn tối đa 5 MB (BR-05)')).toBe(
      'Dung lượng tệp vượt quá giới hạn tối đa 5 MB',
    );
    expect(stripInternalRuleCodes('Tên việc quá 200 ký tự (BR-04, BR-08).')).toBe(
      'Tên việc quá 200 ký tự.',
    );
    expect(stripInternalRuleCodes('Có 3 cặp sự kiện trùng lịch · BR-01')).toBe(
      'Có 3 cặp sự kiện trùng lịch',
    );
  });

  it('định dạng dung lượng tệp rõ ràng theo đơn vị B / KB / MB', () => {
    expect(formatFileSizeVietnamese(512)).toBe('512 B');
    expect(formatFileSizeVietnamese(248 * 1024)).toBe('248 KB');
    expect(formatFileSizeVietnamese(5 * 1024 * 1024)).toBe('5,00 MB');
  });
});
