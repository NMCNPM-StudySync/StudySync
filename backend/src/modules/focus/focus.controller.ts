import type { NextFunction, Request, Response } from 'express';
import { requireUserId } from '../../shared/auth-user';
import { BaseController } from '../../shared/base-controller';
import { ValidationError } from '../../shared/errors';
import { UUID_REGEX } from '../../shared/uuid';
import {
  FOCUS_ACTIONS,
  FOCUS_MODES,
  FOCUS_SESSION_STATUSES,
  MAX_ACTUAL_MINUTES,
  MAX_COMPLETED_POMODOROS,
  MAX_PLANNED_MINUTES,
  MIN_ACTUAL_MINUTES,
  MIN_COMPLETED_POMODOROS,
  MIN_PLANNED_MINUTES,
  type FocusAction,
  type FocusMode,
  type FocusSessionStatus,
} from './focus-session.entity';
import {
  FocusService,
  type ListFocusSessionsInput,
  type StartFocusSessionInput,
  type UpdateFocusSessionInput,
} from './focus.service';

const ISO_UTC_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
const MAX_LIST_RANGE_MS = 366 * 24 * 60 * 60 * 1000;
const DEFAULT_LIST_LIMIT = 20;
const MAX_LIST_LIMIT = 100;

const MODE_DEFAULT_PLANNED_MINUTES: Partial<Record<FocusMode, number>> = {
  pomodoro_25_5: 25,
  pomodoro_50_10: 50,
};

/** Controller cho API Focus Timer (`/api/focus/sessions*`, Issue #339). */
export class FocusController extends BaseController {
  constructor(private readonly service: FocusService = new FocusService()) {
    super();
  }

  public startSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = requireUserId(req);
      const input = readStartInput(req.body);
      const session = await this.service.startSession(userId, input);
      this.created(res, session);
    } catch (err) {
      next(err);
    }
  };

  public getActiveSession = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = requireUserId(req);
      const session = await this.service.getActiveSession(userId);
      this.ok(res, { session });
    } catch (err) {
      next(err);
    }
  };

  public updateSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = requireUserId(req);
      const sessionId = readSessionIdParam(req.params.sessionId);
      const input = readUpdateInput(req.body);
      const session = await this.service.updateSession(userId, sessionId, input);
      this.ok(res, session);
    } catch (err) {
      next(err);
    }
  };

  public listSessions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = requireUserId(req);
      const filter = readListQuery(req.query);
      const sessions = await this.service.listSessions(userId, filter);
      this.ok(res, { sessions });
    } catch (err) {
      next(err);
    }
  };
}

function readJsonObject(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new ValidationError('Dữ liệu yêu cầu phải là một đối tượng JSON');
  }
  return body as Record<string, unknown>;
}

function readStartInput(body: unknown): StartFocusSessionInput {
  const raw = readJsonObject(body);

  const rawMode = raw.mode;
  if (rawMode === undefined || rawMode === null || rawMode === '') {
    throw new ValidationError('Thiếu chế độ tập trung', [{ field: 'mode', issue: 'bắt buộc' }]);
  }
  if (typeof rawMode !== 'string' || !(FOCUS_MODES as readonly string[]).includes(rawMode)) {
    throw new ValidationError('Chế độ tập trung không hợp lệ', [
      { field: 'mode', issue: 'ngoài danh mục' },
    ]);
  }
  const mode = rawMode as FocusMode;

  let plannedMinutes: number;
  if (raw.plannedMinutes === undefined || raw.plannedMinutes === null) {
    const fallback = MODE_DEFAULT_PLANNED_MINUTES[mode];
    if (fallback === undefined) {
      throw new ValidationError('Thời lượng dự kiến là bắt buộc cho chế độ này', [
        { field: 'plannedMinutes', issue: 'bắt buộc' },
      ]);
    }
    plannedMinutes = fallback;
  } else {
    plannedMinutes = readBoundedInteger(
      raw.plannedMinutes,
      'plannedMinutes',
      MIN_PLANNED_MINUTES,
      MAX_PLANNED_MINUTES,
      `Thời lượng dự kiến phải là số nguyên từ ${MIN_PLANNED_MINUTES} đến ${MAX_PLANNED_MINUTES} phút`,
    );
  }

  const studySlotId = readOptionalUuid(raw.studySlotId, 'studySlotId');
  const taskId = readOptionalUuid(raw.taskId, 'taskId');

  return { mode, plannedMinutes, studySlotId, taskId };
}

function readSessionIdParam(value: unknown): string {
  if (typeof value !== 'string' || !UUID_REGEX.test(value)) {
    throw new ValidationError('Mã phiên tập trung không đúng định dạng UUID', [
      { field: 'sessionId', issue: 'sai định dạng UUID' },
    ]);
  }
  return value.toLowerCase();
}

function readUpdateInput(body: unknown): UpdateFocusSessionInput {
  const raw = readJsonObject(body);

  const rawAction = raw.action;
  if (rawAction === undefined || rawAction === null || rawAction === '') {
    throw new ValidationError('Thiếu hành động cập nhật phiên tập trung', [
      { field: 'action', issue: 'bắt buộc' },
    ]);
  }
  if (typeof rawAction !== 'string' || !(FOCUS_ACTIONS as readonly string[]).includes(rawAction)) {
    throw new ValidationError('Hành động cập nhật phiên tập trung không hợp lệ', [
      { field: 'action', issue: 'ngoài danh mục' },
    ]);
  }

  const input: UpdateFocusSessionInput = { action: rawAction as FocusAction };

  if (raw.actualMinutes !== undefined) {
    input.actualMinutes = readBoundedInteger(
      raw.actualMinutes,
      'actualMinutes',
      MIN_ACTUAL_MINUTES,
      MAX_ACTUAL_MINUTES,
      `Số phút tập trung thực tế phải là số nguyên từ ${MIN_ACTUAL_MINUTES} đến ${MAX_ACTUAL_MINUTES}`,
    );
  }

  if (raw.completedPomodoros !== undefined) {
    input.completedPomodoros = readBoundedInteger(
      raw.completedPomodoros,
      'completedPomodoros',
      MIN_COMPLETED_POMODOROS,
      MAX_COMPLETED_POMODOROS,
      `Số chu kỳ Pomodoro hoàn thành phải là số nguyên từ ${MIN_COMPLETED_POMODOROS} đến ${MAX_COMPLETED_POMODOROS}`,
    );
  }

  return input;
}

function readListQuery(query: Request['query']): ListFocusSessionsInput {
  const { from: rawFrom, to: rawTo, limit: rawLimit, status: rawStatus } = query;

  if (rawFrom !== undefined && typeof rawFrom !== 'string') {
    throw new ValidationError('Tham số from không hợp lệ', [
      { field: 'from', issue: 'chỉ được truyền một giá trị chuỗi ISO 8601 UTC' },
    ]);
  }
  if (rawTo !== undefined && typeof rawTo !== 'string') {
    throw new ValidationError('Tham số to không hợp lệ', [
      { field: 'to', issue: 'chỉ được truyền một giá trị chuỗi ISO 8601 UTC' },
    ]);
  }

  const hasFrom = rawFrom !== undefined;
  const hasTo = rawTo !== undefined;
  if (hasFrom !== hasTo) {
    throw new ValidationError('Tham số from và to phải đi theo cặp hoặc cùng bỏ trống', [
      { field: !hasFrom ? 'from' : 'to', issue: 'phải truyền đủ cả from và to' },
    ]);
  }

  let from: Date | undefined;
  let to: Date | undefined;
  if (hasFrom && hasTo) {
    from = parseIsoUtcDate(rawFrom, 'from');
    to = parseIsoUtcDate(rawTo, 'to');
    if (to.getTime() <= from.getTime()) {
      throw new ValidationError('Mốc to phải lớn hơn mốc from', [
        { field: 'to', issue: 'phải lớn hơn from' },
      ]);
    }
    if (to.getTime() - from.getTime() > MAX_LIST_RANGE_MS) {
      throw new ValidationError('Khoảng thời gian tra cứu không được vượt quá 366 ngày', [
        { field: 'to', issue: 'vượt quá 366 ngày' },
      ]);
    }
  }

  let limit = DEFAULT_LIST_LIMIT;
  if (rawLimit !== undefined) {
    if (typeof rawLimit !== 'string' || !/^\d+$/.test(rawLimit)) {
      throw new ValidationError(`Tham số limit phải là số nguyên từ 1 đến ${MAX_LIST_LIMIT}`, [
        { field: 'limit', issue: `phải là số nguyên 1..${MAX_LIST_LIMIT}` },
      ]);
    }
    const parsedLimit = Number(rawLimit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_LIST_LIMIT) {
      throw new ValidationError(`Tham số limit phải là số nguyên từ 1 đến ${MAX_LIST_LIMIT}`, [
        { field: 'limit', issue: `ngoài khoảng 1..${MAX_LIST_LIMIT}` },
      ]);
    }
    limit = parsedLimit;
  }

  let statuses: FocusSessionStatus[] | undefined;
  if (rawStatus !== undefined) {
    if (typeof rawStatus !== 'string' || rawStatus.trim() === '') {
      throw new ValidationError('Tham số status phải chứa ít nhất một trạng thái hợp lệ', [
        { field: 'status', issue: 'không được để trống' },
      ]);
    }
    const parts = rawStatus.split(',').map((s) => s.trim());
    if (
      parts.some(
        (part) =>
          part.length === 0 || !(FOCUS_SESSION_STATUSES as readonly string[]).includes(part),
      )
    ) {
      throw new ValidationError('Tham số status chứa trạng thái không hợp lệ', [
        { field: 'status', issue: 'ngoài danh mục' },
      ]);
    }
    statuses = Array.from(new Set(parts)) as FocusSessionStatus[];
  }

  return { from, to, limit, statuses };
}

function readOptionalUuid(value: unknown, field: string): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string' || !UUID_REGEX.test(value)) {
    throw new ValidationError(`Trường ${field} không đúng định dạng UUID`, [
      { field, issue: 'sai định dạng UUID' },
    ]);
  }
  return value.toLowerCase();
}

function readBoundedInteger(
  value: unknown,
  field: string,
  min: number,
  max: number,
  message: string,
): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new ValidationError(message, [{ field, issue: `phải là số nguyên ${min}..${max}` }]);
  }
  return value;
}

function parseIsoUtcDate(value: string, field: string): Date {
  if (!ISO_UTC_REGEX.test(value)) {
    throw new ValidationError(`Tham số ${field} phải theo định dạng ISO 8601 UTC có hậu tố Z`, [
      { field, issue: 'sai định dạng ISO 8601 UTC (cần hậu tố Z)' },
    ]);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 19) !== value.slice(0, 19)) {
    throw new ValidationError(`Tham số ${field} chứa ngày giờ không hợp lệ`, [
      { field, issue: 'ngày giờ không hợp lệ' },
    ]);
  }
  return parsed;
}
