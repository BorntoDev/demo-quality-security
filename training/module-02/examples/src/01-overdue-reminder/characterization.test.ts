// CASE 1 — Refactor for testability (training/module-02/1_case_refactor_for_testability.md)
// Characterization tests: write them BEFORE refactoring to pin down what the code does TODAY
// (even the odd parts), then run the same tests against the refactored version.
//
// before.ts cannot receive dependencies, so these tests have to patch globals:
//   new Date()    → vi.useFakeTimers + vi.setSystemTime
//   Math.random() → vi.spyOn(Math, 'random')
//   process.env   → vi.stubEnv
//   fetch()       → vi.stubGlobal('fetch', vi.fn())
// It works, but every test now knows HOW the code is written (it uses fetch, Math.random ...).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendOverdueReminderWithDefaults as after } from './after';
import { sendOverdueReminder as before } from './before';
import type { PendingRequest } from './types';

const NOW = new Date('2026-12-03T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;
const WEBHOOK_URL = 'https://hooks.example.test/rms-reminders';

function pendingFor(hours: number): PendingRequest {
  return {
    id: 7,
    code: 'REQ-0007',
    title: 'New laptop for development',
    createdAt: new Date(NOW.getTime() - hours * HOUR).toISOString(),
  };
}

describe.each([
  ['before', before],
  ['after (default deps)', after],
])('sendOverdueReminder — %s', (_version, sendOverdueReminder) => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // ลองทำ (Case 1): ลบ 2 บรรทัด useFakeTimers/setSystemTime แล้วรัน → createdAt อิง NOW ปี 2026 แต่ "ตอนนี้" เป็นเวลาจริง
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    vi.stubEnv('REMINDER_WEBHOOK_URL', WEBHOOK_URL);
    // ลองทำ (Case 1): ลบบรรทัด spyOn(Math, 'random') แล้วรัน → reminderId สุ่มใหม่ทุกครั้ง
    vi.spyOn(Math, 'random').mockReturnValue(0.123456);
    fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    // ลองทำ (Case 1): ลบบรรทัด stubGlobal('fetch', ...) แล้วรัน → ยิง Network จริงไปที่ hooks.example.test
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('does nothing when REMINDER_WEBHOOK_URL is not set', async () => {
    vi.stubEnv('REMINDER_WEBHOOK_URL', '');

    await expect(sendOverdueReminder(pendingFor(100))).resolves.toEqual({ sent: false, reason: 'DISABLED' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not remind before 48 hours (47 h 59 min → waitedHours 47)', async () => {
    await expect(sendOverdueReminder(pendingFor(48 - 1 / 60))).resolves.toEqual({
      sent: false,
      reason: 'NOT_OVERDUE',
      waitedHours: 47,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts the reminder at exactly 48 hours', async () => {
    await expect(sendOverdueReminder(pendingFor(48))).resolves.toEqual({
      sent: true,
      reminderId: 'RMD-123456',
      waitedHours: 48,
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(WEBHOOK_URL);
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'content-type': 'application/json' });
    expect(JSON.parse(init.body as string)).toEqual({
      type: 'request.overdue',
      reminderId: 'RMD-123456',
      code: 'REQ-0007',
      title: 'New laptop for development',
      waitedHours: 48,
      sentAt: '2026-12-03T12:00:00.000Z',
    });
  });

  it('reports the HTTP status when the webhook answers with an error', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 503 }));

    await expect(sendOverdueReminder(pendingFor(72))).resolves.toEqual({
      sent: false,
      reason: 'WEBHOOK_FAILED',
      status: 503,
    });
  });

  it('reports status 0 when the network call itself fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    await expect(sendOverdueReminder(pendingFor(72))).resolves.toEqual({
      sent: false,
      reason: 'WEBHOOK_FAILED',
      status: 0,
    });
  });
});
