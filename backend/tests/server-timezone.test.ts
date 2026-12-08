/**
 * TC-37 (BR-07, TS-49c trong docs/testing/strategy.md): kết quả xử lý thời gian không phụ thuộc múi
 * giờ của hệ điều hành máy chủ (US-11, US-17, US-23).
 *
 * Mỗi ca gán process.env.TZ (Node đổi múi giờ của tiến trình ngay khi gán) rồi chạy lại cùng các
 * phép tính: thư viện khoảng thời gian, hàm parse .ics (giờ có Z, có TZID và không kèm múi giờ),
 * engine xếp lịch TV3, Finder tìm giờ họp TV4 và JSON trả về của API xếp lịch. Không đổi
 * APP_TIMEZONE (mặc định Asia/Ho_Chi_Minh).
 */
import express from 'express';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { errorHandler } from '../src/middlewares/error-handler';
import { IcsParser } from '../src/modules/events/parsers/ics-parser';
import {
  dailyWindows as meetingWindows,
  findCommonFreeSlots,
} from '../src/modules/meetings/meeting-slot.finder';
import { SchedulerEngine } from '../src/modules/scheduler/scheduler.engine';
import { SchedulerService } from '../src/modules/scheduler/scheduler.service';
import { createApiRouter } from '../src/routes/api';
import type { AuthenticatedRequest } from '../src/shared/auth-user';
import { mergeIntervals, subtractIntervals, toInterval, toSlot } from '../src/utils/interval';
import { FakeStore } from './scheduler/fake-store';
import { vn } from './scheduler/helpers';

const SERVER_TZS = ['UTC', 'America/New_York'] as const;
/** getTimezoneOffset() ngày 23/11/2026: New York đã hết giờ mùa hè (EST, UTC-5). */
const OFFSET_MINUTES: Record<(typeof SERVER_TZS)[number], number> = {
  UTC: 0,
  'America/New_York': 300,
};
const ORIGINAL_TZ = process.env.TZ;

afterAll(() => {
  if (ORIGINAL_TZ === undefined) delete process.env.TZ;
  else process.env.TZ = ORIGINAL_TZ;
});

const USER = '0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10';
const TASK = '55555555-6666-4777-8888-999999999999';

/** Cùng một buổi 20:00-22:00 giờ Việt Nam 05/11/2026 viết theo bốn cách. */
const ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'PRODID:-//StudySync//TC-37//VI',
  ...[
    ['tc37-z', 'Giờ UTC có Z', 'DTSTART:20261105T130000Z', 'DTEND:20261105T150000Z'],
    [
      'tc37-vn',
      'TZID Asia/Ho_Chi_Minh',
      'DTSTART;TZID=Asia/Ho_Chi_Minh:20261105T200000',
      'DTEND;TZID=Asia/Ho_Chi_Minh:20261105T220000',
    ],
    ['tc37-floating', 'Không kèm múi giờ', 'DTSTART:20261105T200000', 'DTEND:20261105T220000'],
    [
      'tc37-ny',
      'TZID America/New_York',
      'DTSTART;TZID=America/New_York:20261105T080000',
      'DTEND;TZID=America/New_York:20261105T100000',
    ],
  ].flatMap(([uid, summary, start, end]) => [
    'BEGIN:VEVENT',
    `UID:${uid}@studysync.test`,
    'DTSTAMP:20261101T000000Z',
    `SUMMARY:${summary}`,
    start as string,
    end as string,
    'END:VEVENT',
  ]),
  'END:VCALENDAR',
].join('\r\n');

function appWithUser(service: SchedulerService) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    (req as AuthenticatedRequest).userId = USER;
    next();
  });
  app.use('/api', createApiRouter({ schedulerService: service }));
  app.use(errorHandler);
  return app;
}

/** Chạy mọi phép tính cần so sánh, chỉ giữ chuỗi và số để so sánh được giữa hai môi trường. */
async function snapshot() {
  // Thư viện khoảng thời gian (TV3, TV4 dùng chung).
  const day = toInterval({ startsAt: '2026-11-23T00:00:00Z', endsAt: '2026-11-23T15:00:00.000Z' });
  const busy = [
    toInterval({ startsAt: '2026-11-23T01:00:00.000Z', endsAt: '2026-11-23T03:00:00.000Z' }),
    toInterval({ startsAt: '2026-11-23T02:30:00Z', endsAt: '2026-11-23T05:00:00Z' }),
  ];
  let offsetRejected = false;
  try {
    toInterval({ startsAt: '2026-11-23T07:00:00+07:00', endsAt: '2026-11-23T22:00:00+07:00' });
  } catch (err) {
    offsetRejected = err instanceof RangeError;
  }
  const interval = {
    day: toSlot(day),
    merged: mergeIntervals(busy).map(toSlot),
    free: subtractIntervals([day], busy).map(toSlot),
    offsetRejected,
  };

  // Hàm parse .ics.
  const parsed = new IcsParser().parse(ICS);
  const ics = {
    errors: parsed.errors,
    events: parsed.events.map((e) => ({
      title: e.title,
      startsAt: e.startsAt.toISOString(),
      endsAt: e.endsAt.toISOString(),
    })),
  };

  // Engine TV3: khung 07:00-22:00 giờ Việt Nam và Ví dụ 1 yêu cầu 3.2 (TC-175).
  const engine = new SchedulerEngine();
  const from = Date.parse('2026-11-22T17:00:00.000Z'); // 00:00 Thứ Hai 23/11 giờ Việt Nam
  const to = Date.parse('2026-11-24T17:00:00.000Z');
  const plan = engine.planSlots(
    [
      {
        id: 'A',
        priority: 'low',
        difficulty: 'medium',
        durationMinutes: 120,
        dueAt: vn('2026-11-23 12:00'),
        createdAt: new Date('2026-11-01T00:00:00.000Z'),
      },
      {
        id: 'B',
        priority: 'high',
        difficulty: 'medium',
        durationMinutes: 120,
        dueAt: vn('2026-11-24 20:00'),
        createdAt: new Date('2026-11-01T00:01:00.000Z'),
      },
    ],
    {
      fixed: [
        toInterval({ startsAt: '2026-11-23T00:00:00Z', endsAt: '2026-11-23T01:00:00Z' }),
        toInterval({ startsAt: '2026-11-23T03:00:00Z', endsAt: '2026-11-23T07:00:00Z' }),
        toInterval({ startsAt: '2026-11-23T09:00:00Z', endsAt: '2026-11-29T15:00:00Z' }),
      ],
      slots: [],
    },
    engine.planWindow(new Date('2026-11-23T00:00:00.000Z')),
  );
  const scheduler = {
    windows: engine.dailyWindows(from, to).map(toSlot),
    dayOfMonday0700: engine.dayOf(Date.parse('2026-11-23T00:00:00.000Z')),
    dayOfSundayUtc2330: engine.dayOf(Date.parse('2026-11-22T23:30:00.000Z')),
    slots: plan.slots.map((s) => ({ taskId: s.taskId, ...toSlot(s.interval) })),
    results: plan.taskResults.map((r) => `${r.taskId}:${r.result}`),
  };

  // Finder TV4: khung 07:00-22:00 giờ Việt Nam và giờ rảnh chung của 2 thành viên.
  const range = { start: new Date(from), end: new Date(from + 86_400_000) };
  const found = findCommonFreeSlots(
    [
      { userId: 'u1', displayName: 'An', busy },
      { userId: 'u2', displayName: 'Bình', busy: [] },
    ],
    { range, durationMinutes: 60, now: new Date(from), sortBy: 'time' },
  );
  const meetings = {
    windows: meetingWindows(range).map(toSlot),
    allFree: found.allFreeSlots.map((s) => toSlot(s.interval)),
  };

  // API TV3: JSON trả về của POST /api/scheduler/auto-plan.
  const store = new FakeStore();
  store.addTask({ id: TASK, userId: USER, title: 'Ôn chương 3 Giải tích' });
  const res = await request(
    appWithUser(new SchedulerService(store.deps(vn('2026-11-23 06:50')))),
  ).post('/api/scheduler/auto-plan');
  const api = {
    status: res.status,
    freeMinutes: res.body.data.freeMinutes,
    slots: res.body.data.proposal.slots.map((s: { startsAt: string; endsAt: string }) => ({
      startsAt: s.startsAt,
      endsAt: s.endsAt,
    })),
    results: res.body.data.proposal.taskResults.map((r: { result: string }) => r.result),
  };

  return { interval, ics, scheduler, meetings, api };
}

describe('TC-37 (BR-07): đổi múi giờ hệ điều hành máy chủ không làm đổi kết quả', () => {
  it.each(SERVER_TZS)(
    'TZ=%s: quy đổi UTC và khung 07:00-22:00 giờ Việt Nam đúng giá trị mong đợi',
    async (tz) => {
      process.env.TZ = tz;
      // Xác nhận tiến trình đã thật sự chạy với múi giờ này (giờ địa phương của Date đổi theo).
      expect(new Date('2026-11-23T00:00:00.000Z').getTimezoneOffset()).toBe(OFFSET_MINUTES[tz]);

      const s = await snapshot();

      expect(s.interval).toEqual({
        day: { startsAt: '2026-11-23T00:00:00.000Z', endsAt: '2026-11-23T15:00:00.000Z' },
        merged: [{ startsAt: '2026-11-23T01:00:00.000Z', endsAt: '2026-11-23T05:00:00.000Z' }],
        free: [
          { startsAt: '2026-11-23T00:00:00.000Z', endsAt: '2026-11-23T01:00:00.000Z' },
          { startsAt: '2026-11-23T05:00:00.000Z', endsAt: '2026-11-23T15:00:00.000Z' },
        ],
        offsetRejected: true,
      });

      expect(s.ics.errors).toEqual([]);
      expect(s.ics.events).toHaveLength(4);
      for (const event of s.ics.events) {
        expect(event, event.title).toMatchObject({
          startsAt: '2026-11-05T13:00:00.000Z',
          endsAt: '2026-11-05T15:00:00.000Z',
        });
      }

      expect(s.scheduler.windows).toEqual([
        { startsAt: '2026-11-23T00:00:00.000Z', endsAt: '2026-11-23T15:00:00.000Z' },
        { startsAt: '2026-11-24T00:00:00.000Z', endsAt: '2026-11-24T15:00:00.000Z' },
      ]);
      // 23:30 Chủ Nhật UTC đã là 06:30 Thứ Hai giờ Việt Nam: cùng ngày với 07:00 Thứ Hai.
      expect(s.scheduler.dayOfSundayUtc2330).toBe(s.scheduler.dayOfMonday0700);
      expect(s.scheduler.slots).toEqual([
        { taskId: 'A', startsAt: '2026-11-23T01:00:00.000Z', endsAt: '2026-11-23T03:00:00.000Z' },
        { taskId: 'B', startsAt: '2026-11-23T07:00:00.000Z', endsAt: '2026-11-23T09:00:00.000Z' },
      ]);
      expect(s.scheduler.results).toEqual(['B:full', 'A:full']);

      expect(s.meetings.windows).toEqual([
        { startsAt: '2026-11-23T00:00:00.000Z', endsAt: '2026-11-23T15:00:00.000Z' },
      ]);
      expect(s.meetings.allFree.length).toBeGreaterThan(0);
      for (const slot of s.meetings.allFree) {
        expect(slot.startsAt >= '2026-11-23T00:00:00.000Z').toBe(true);
        expect(slot.endsAt <= '2026-11-23T15:00:00.000Z').toBe(true);
      }

      expect(s.api).toEqual({
        status: 200,
        freeMinutes: 1680,
        slots: [{ startsAt: '2026-11-23T00:00:00.000Z', endsAt: '2026-11-23T01:00:00.000Z' }],
        results: ['full'],
      });
    },
  );

  it('kết quả khi máy chủ đặt TZ=UTC và TZ=America/New_York trùng khớp hoàn toàn', async () => {
    const results = [];
    for (const tz of SERVER_TZS) {
      process.env.TZ = tz;
      results.push(await snapshot());
    }
    expect(results[1]).toEqual(results[0]);
  });
});
