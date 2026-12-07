import type { Request } from 'express';
import { FileInvalidError, ValidationError } from '../shared/errors';

export interface UploadedFile {
  buffer: Buffer;
  fileName: string;
}

/**
 * Bóc tách tệp tải lên từ Request (hỗ trợ multipart/form-data hoặc raw binary buffer).
 */
export function extractUploadedFile(req: Request, expectedExtension: 'ics' | 'csv'): UploadedFile {
  const contentType = req.headers['content-type'] || '';

  // 1. Trường hợp multipart/form-data (tiêu chuẩn REST API)
  if (contentType.includes('multipart/form-data')) {
    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    if (!boundaryMatch) {
      throw new ValidationError('Yêu cầu multipart/form-data thiếu tham số boundary');
    }
    const boundary = (boundaryMatch[1] || boundaryMatch[2])?.trim();
    if (!boundary) {
      throw new ValidationError('Yêu cầu multipart/form-data thiếu tham số boundary');
    }

    let bodyBuffer: Buffer;
    if (Buffer.isBuffer(req.body)) {
      bodyBuffer = req.body;
    } else if (typeof req.body === 'string') {
      bodyBuffer = Buffer.from(req.body, 'binary');
    } else {
      throw new ValidationError('Không tìm thấy dữ liệu tệp trong nội dung yêu cầu');
    }

    const boundaryBuffer = Buffer.from(`--${boundary}`);
    let partPos = bodyBuffer.indexOf(boundaryBuffer);
    if (partPos === -1) {
      throw new ValidationError('Không tìm thấy dữ liệu phân đoạn boundary trong multipart');
    }

    const crlfCrlf = Buffer.from('\r\n\r\n');
    const lfLf = Buffer.from('\n\n');
    let chosenPart: { headerStr: string; data: Buffer } | null = null;
    let chosenPriority = 0;
    let sawAnyHeader = false;

    while (partPos !== -1) {
      const afterBoundary = partPos + boundaryBuffer.length;
      if (
        afterBoundary + 1 < bodyBuffer.length &&
        bodyBuffer[afterBoundary] === 0x2d &&
        bodyBuffer[afterBoundary + 1] === 0x2d
      ) {
        break;
      }

      const nextBoundary = bodyBuffer.indexOf(boundaryBuffer, afterBoundary);
      const crlfHeaderEnd = bodyBuffer.indexOf(crlfCrlf, afterBoundary);
      const lfHeaderEnd = bodyBuffer.indexOf(lfLf, afterBoundary);

      let headerEnd = -1;
      let headerEndLen = 0;
      if (crlfHeaderEnd !== -1 && (lfHeaderEnd === -1 || crlfHeaderEnd <= lfHeaderEnd)) {
        headerEnd = crlfHeaderEnd;
        headerEndLen = 4;
      } else if (lfHeaderEnd !== -1) {
        headerEnd = lfHeaderEnd;
        headerEndLen = 2;
      }

      if (headerEnd === -1 || (nextBoundary !== -1 && headerEnd > nextBoundary)) {
        partPos = nextBoundary;
        continue;
      }

      sawAnyHeader = true;
      const headerStr = bodyBuffer.subarray(afterBoundary, headerEnd).toString('utf-8');
      const contentStart = headerEnd + headerEndLen;
      let contentEnd = nextBoundary !== -1 ? nextBoundary : bodyBuffer.length;
      if (nextBoundary !== -1) {
        if (
          contentEnd >= contentStart + 2 &&
          bodyBuffer[contentEnd - 2] === 0x0d &&
          bodyBuffer[contentEnd - 1] === 0x0a
        ) {
          contentEnd -= 2;
        } else if (contentEnd >= contentStart + 1 && bodyBuffer[contentEnd - 1] === 0x0a) {
          contentEnd -= 1;
        }
      }

      const hasFileFieldName = /\bname="file"/i.test(headerStr);
      const hasFilename = /\bfilename=/i.test(headerStr);
      const priority =
        hasFileFieldName && hasFilename ? 3 : hasFileFieldName ? 2 : hasFilename ? 1 : 0;

      if (priority > chosenPriority) {
        chosenPart = { headerStr, data: bodyBuffer.subarray(contentStart, contentEnd) };
        chosenPriority = priority;
        if (priority === 3) {
          break;
        }
      }

      partPos = nextBoundary;
    }

    if (!sawAnyHeader) {
      throw new ValidationError('Phân đoạn multipart bị hỏng hoặc thiếu phần header');
    }

    if (!chosenPart) {
      throw new ValidationError(
        `Không tìm thấy tệp đính kèm. Vui lòng gửi tệp có định dạng .${expectedExtension}`,
        [{ field: 'file', issue: 'bắt buộc tải lên tệp' }],
      );
    }

    const filenameMatch = chosenPart.headerStr.match(/filename="?([^";\r\n]+)"?/i);
    const fileName =
      filenameMatch && filenameMatch[1]
        ? filenameMatch[1].trim().replace(/^["']|["']$/g, '')
        : expectedExtension === 'ics'
          ? 'schedule.ics'
          : 'schedule.csv';

    if (!fileName.toLowerCase().endsWith(`.${expectedExtension}`)) {
      throw new FileInvalidError(
        `Tệp không đúng định dạng, vui lòng chọn tệp có đuôi mở rộng .${expectedExtension}`,
        [{ issue: `Tệp không có đuôi mở rộng .${expectedExtension}` }],
        1,
      );
    }

    if (fileName.length > 255) {
      throw new ValidationError('Tên tệp không được vượt quá 255 ký tự', [
        { field: 'file', issue: 'Tên tệp không được vượt quá 255 ký tự' },
      ]);
    }

    return { buffer: chosenPart.data, fileName };
  }

  // 2. Trường hợp gửi dạng Buffer nhị phân trực tiếp (express.raw)
  if (Buffer.isBuffer(req.body)) {
    const headerFileName = (req.headers['x-filename'] as string | undefined)?.trim();
    if (headerFileName && !headerFileName.toLowerCase().endsWith(`.${expectedExtension}`)) {
      throw new FileInvalidError(
        `Tệp không đúng định dạng, vui lòng chọn tệp có đuôi mở rộng .${expectedExtension}`,
        [{ issue: `Tệp không có đuôi mở rộng .${expectedExtension}` }],
        1,
      );
    }

    const fileName =
      headerFileName || (expectedExtension === 'ics' ? 'schedule.ics' : 'schedule.csv');

    if (fileName.length > 255) {
      throw new ValidationError('Tên tệp không được vượt quá 255 ký tự', [
        { field: 'file', issue: 'Tên tệp không được vượt quá 255 ký tự' },
      ]);
    }

    return { buffer: req.body, fileName };
  }

  // 3. Nếu gửi chuỗi văn bản (raw text/calendar hoặc text/csv)
  if (typeof req.body === 'string') {
    const headerFileName = (req.headers['x-filename'] as string | undefined)?.trim();
    if (headerFileName && !headerFileName.toLowerCase().endsWith(`.${expectedExtension}`)) {
      throw new FileInvalidError(
        `Tệp không đúng định dạng, vui lòng chọn tệp có đuôi mở rộng .${expectedExtension}`,
        [{ issue: `Tệp không có đuôi mở rộng .${expectedExtension}` }],
        1,
      );
    }

    const fileName =
      headerFileName || (expectedExtension === 'ics' ? 'schedule.ics' : 'schedule.csv');

    if (fileName.length > 255) {
      throw new ValidationError('Tên tệp không được vượt quá 255 ký tự', [
        { field: 'file', issue: 'Tên tệp không được vượt quá 255 ký tự' },
      ]);
    }

    return { buffer: Buffer.from(req.body, 'utf-8'), fileName };
  }

  throw new ValidationError(
    `Không tìm thấy tệp đính kèm. Vui lòng gửi tệp có định dạng .${expectedExtension}`,
    [{ field: 'file', issue: 'bắt buộc tải lên tệp' }],
  );
}
