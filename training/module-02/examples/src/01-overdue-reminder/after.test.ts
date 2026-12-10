// CASE 1 — Refactor for testability (training/module-02/1_case_refactor_for_testability.md)
// Unit tests for after.ts: no vi.useFakeTimers, no vi.stubEnv, no vi.stubGlobal.
// Each dependency is passed in, and each test double has a different job:
//
//   Stub — returns canned answers, the test never asks it questions   (clock, random, config)
//   Mock — records calls, the test VERIFIES how it was called          (http: vi.fn())
//   Fake — a small working implementation with a shortcut              (FakeClock.advance, RecordingWebhook)
import { describe, expect, it, vi } from 'vitest';
import {
  type Clock,
  configFromEnv,
  decideReminder,
  formatReminderId,
  type ReminderDeps,
  sendOverdueReminder,
  type WebhookClient,
} from './after';
import type { PendingRequest } from './types';

const NOW = new Date('2026-12-03T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;
const WEBHOOK_URL = 'https://hooks.example.test/rms-reminders';

const request: PendingRequest = {
  id: 7,
  code: 'REQ-0007',
  title: 'New laptop for development',
  createdAt: '2026-12-01T12:00:00.000Z', // exactly 48 h before NOW
};

/** Stubs for everything + a Mock HTTP client. Override only what a test cares about. */
function buildDeps(overrides: Partial<ReminderDeps> = {}): ReminderDeps {
  return {
    clock: { now: () => NOW }, // Stub
    random: () => 0.5, // Stub
    config: { webhookUrl: WEBHOOK_URL }, // Stub
    http: { postJson: vi.fn().mockResolvedValue({ ok: true, status: 204 }) }, // Mock
    ...overrides,
  };
}

/** Fake: a real clock you can move forward — no waiting 48 hours in a test. */
class FakeClock implements Clock {
  constructor(private current: Date) {}
  now(): Date {
    return this.current;
  }
  advanceHours(hours: number): void {
    this.current = new Date(this.current.getTime() + hours * HOUR);
  }
}

/** Fake: an in-memory webhook that keeps every message it receives. */
class RecordingWebhook implements WebhookClient {
  readonly received: { url: string; body: unknown }[] = [];
  async postJson(url: string, body: unknown) {
    this.received.push({ url, body });
    return { ok: true, status: 204 };
  }
}

describe('decideReminder (pure business logic — plain values in, plain values out)', () => {
  it.each([
    ['47 h 59 min → not overdue (47)', 48 - 1 / 60, { overdue: false, waitedHours: 47 }],
    ['exactly 48 h → overdue (48)', 48, { overdue: true, waitedHours: 48 }],
    ['72 h → overdue (72)', 72, { overdue: true, waitedHours: 72 }],
  ])('%s', (_label, hours, expected) => {
    const createdAt = new Date(NOW.getTime() - hours * HOUR).toISOString();
    expect(decideReminder(createdAt, NOW)).toEqual(expected);
  });
});

describe('formatReminderId', () => {
  it.each([
    [0, 'RMD-000000'],
    [0.123456, 'RMD-123456'],
    [0.9999999, 'RMD-999999'],
  ])('random %d → %s', (random, expected) => {
    expect(formatReminderId(random)).toBe(expected);
  });
});

describe('configFromEnv (environment variable passed in as a plain object)', () => {
  it('reads REMINDER_WEBHOOK_URL', () => {
    expect(configFromEnv({ REMINDER_WEBHOOK_URL: WEBHOOK_URL })).toEqual({ webhookUrl: WEBHOOK_URL });
  });

  it('leaves webhookUrl undefined when the variable is missing', () => {
    expect(configFromEnv({})).toEqual({ webhookUrl: undefined });
  });
});

describe('sendOverdueReminder (injected dependencies)', () => {
  it('does nothing when no webhook URL is configured (Stub config)', async () => {
    const deps = buildDeps({ config: {} });

    await expect(sendOverdueReminder(request, deps)).resolves.toEqual({ sent: false, reason: 'DISABLED' });
    expect(deps.http.postJson).not.toHaveBeenCalled();
  });

  it('posts the event to the webhook at 48 hours (Mock http — verify the call)', async () => {
    const deps = buildDeps();

    const result = await sendOverdueReminder(request, deps);

    expect(result).toEqual({ sent: true, reminderId: 'RMD-500000', waitedHours: 48 });
    expect(deps.http.postJson).toHaveBeenCalledWith(WEBHOOK_URL, {
      type: 'request.overdue',
      reminderId: 'RMD-500000',
      code: 'REQ-0007',
      title: 'New laptop for development',
      waitedHours: 48,
      sentAt: '2026-12-03T12:00:00.000Z',
    });
  });

  it('returns WEBHOOK_FAILED with the HTTP status (Stub http answer)', async () => {
    const deps = buildDeps({ http: { postJson: async () => ({ ok: false, status: 503 }) } });

    await expect(sendOverdueReminder(request, deps)).resolves.toEqual({
      sent: false,
      reason: 'WEBHOOK_FAILED',
      status: 503,
    });
  });

  it('returns status 0 when the HTTP client throws', async () => {
    const deps = buildDeps({
      http: { postJson: vi.fn().mockRejectedValue(new Error('ECONNREFUSED')) },
    });

    await expect(sendOverdueReminder(request, deps)).resolves.toMatchObject({ status: 0 });
  });

  it('starts reminding once the clock passes 48 hours (Fake clock + Fake webhook)', async () => {
    const clock = new FakeClock(new Date('2026-12-01T12:00:00.000Z')); // the moment the request was created
    const webhook = new RecordingWebhook();
    const deps = buildDeps({ clock, http: webhook });

    clock.advanceHours(47);
    await expect(sendOverdueReminder(request, deps)).resolves.toMatchObject({ reason: 'NOT_OVERDUE' });

    clock.advanceHours(1);
    await expect(sendOverdueReminder(request, deps)).resolves.toMatchObject({ sent: true });

    expect(webhook.received).toHaveLength(1);
    expect(webhook.received[0]).toMatchObject({ url: WEBHOOK_URL, body: { waitedHours: 48 } });
  });
});
