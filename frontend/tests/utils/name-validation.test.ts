/**
 * Unit tests cho kiểm tra tên theo BR-08 (giới hạn 100/200 Unicode code point, chuẩn hóa NFC).
 * Phục vụ Issue #213 (TC-47, TC-56).
 */
import { describe, expect, it } from 'vitest';
import {
  codePointLength,
  DISPLAY_NAME_MAX_LENGTH,
  getInitials,
  GROUP_NAME_MAX_LENGTH,
  KANBAN_CARD_TITLE_MAX_LENGTH,
  normalizeName,
  shortenNoticeEntityTitle,
  validateName,
} from '../../src/utils/name-validation';

describe('name-validation utilities (BR-08)', () => {
  it('chuẩn hóa NFC và cắt khoảng trắng, tab, xuống dòng, NBSP ở hai đầu', () => {
    const nfd = 'O\u0302n thi CSDL'; // Ô dạng NFD (2 code point cho Ô)
    expect(normalizeName(`\t\n  ${nfd}\u00A0 `)).toBe('Ôn thi CSDL');
    expect(codePointLength(normalizeName(nfd))).toBe(11);
  });

  it('từ chối chuỗi rỗng hoặc chỉ chứa khoảng trắng', () => {
    expect(validateName('', 'Tên nhóm', GROUP_NAME_MAX_LENGTH).error).toBe(
      'Tên nhóm không được để trống',
    );
    expect(validateName('   \t\n\u00A0  ', 'Tên hiển thị', DISPLAY_NAME_MAX_LENGTH).error).toBe(
      'Tên hiển thị không được để trống',
    );
  });

  it('kiểm tra đúng biên 100/101 và 200/201 theo Unicode code point (gồm emoji và NFD)', () => {
    const emojiAt200 = `${'a'.repeat(199)}📚`; // UTF-16 length = 201, code point = 200
    expect(emojiAt200.length).toBe(201);
    expect(codePointLength(emojiAt200)).toBe(200);
    expect(validateName(emojiAt200, 'Tên thẻ', KANBAN_CARD_TITLE_MAX_LENGTH).error).toBeUndefined();

    const emojiAt201 = `${'a'.repeat(200)}📚`;
    expect(validateName(emojiAt201, 'Tên thẻ', KANBAN_CARD_TITLE_MAX_LENGTH).error).toBe(
      'Tên thẻ tối đa 200 ký tự',
    );

    const skinToneAt100 = `${'a'.repeat(98)}👍🏽`; // 👍🏽 = 2 code points
    expect(validateName(skinToneAt100, 'Tên nhóm', GROUP_NAME_MAX_LENGTH).error).toBeUndefined();

    const skinToneAt101 = `${'a'.repeat(99)}👍🏽`;
    expect(validateName(skinToneAt101, 'Tên nhóm', GROUP_NAME_MAX_LENGTH).error).toBe(
      'Tên nhóm tối đa 100 ký tự',
    );
  });

  it('giữ nguyên toàn bộ chuỗi sau khi hợp lệ (không cắt bớt dữ liệu gốc)', () => {
    const exact200 = 'N'.repeat(200);
    const res = validateName(`  ${exact200}  `, 'Tên việc', KANBAN_CARD_TITLE_MAX_LENGTH);
    expect(res.error).toBeUndefined();
    expect(res.value).toBe(exact200);
    expect(codePointLength(res.value)).toBe(200);
  });

  it('trích xuất chữ cái viết tắt an toàn với chuỗi rỗng hoặc Unicode', () => {
    expect(getInitials('')).toBe('?');
    expect(getInitials('  Nguyễn Văn An  ')).toBe('NA');
    expect(getInitials('Kiên')).toBe('K');
  });

  it('rút gọn tên thực thể trong thông báo theo code point và giữ nguyên tên ngắn', () => {
    expect(shortenNoticeEntityTitle('Ôn thi CSDL')).toBe('Ôn thi CSDL');
    const exact40Emoji = `${'a'.repeat(39)}📚`;
    expect(shortenNoticeEntityTitle(exact40Emoji, 40)).toBe(exact40Emoji);

    const long100 = 'N'.repeat(100);
    expect(shortenNoticeEntityTitle(long100, 40)).toBe(`${'N'.repeat(40)}...`);
  });
});
