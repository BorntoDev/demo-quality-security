// CASE 1 — Refactor for testability (training/module-02/1_case_refactor_for_testability.md)
// AFTER — same behaviour (characterization.test.ts passes for both versions), but every
// dependency comes in through a parameter, so unit tests (after.test.ts) need no global patching.
//
//   Business logic (pure)     decideReminder(), formatReminderId()   ← no I/O, test with plain values
//   Orchestration             sendOverdueReminder(request, deps)     ← test with Stub / Mock / Fake deps
//   Composition root          createDefaultDeps()                    ← the ONLY place that touches
//                                                                       process.env, new Date(), Math.random, fetch
import type { OverdueReminderEvent, PendingRequest, ReminderResult } from './types';

const MS_PER_HOUR = 60 * 60 * 1000;
export const OVERDUE_AFTER_HOURS = 48;

// ---------------------------------------------------------------- dependencies (ports)

/** Same idea as `Clock` in apps/api/src/common/clock/clock.ts */
export interface Clock {
  now(): Date;
}

/** Returns a number in [0, 1) — the signature of Math.random */
export type RandomSource = () => number;

/** Same idea as `HttpClient` in apps/api/src/common/http/http-client.ts */
export interface WebhookClient {
  postJson(url: string, body: unknown): Promise<{ ok: boolean; status: number }>;
}

/** Settings read from the environment once, at the edge of the app */
export interface ReminderConfig {
  webhookUrl?: string;
}

export interface ReminderDeps {
  clock: Clock;
  random: RandomSource;
  config: ReminderConfig;
  http: WebhookClient;
}

// ---------------------------------------------------------------- business logic (pure)

export function decideReminder(createdAt: string, now: Date): { overdue: boolean; waitedHours: number } {
  const waitedHours = Math.floor((now.getTime() - new Date(createdAt).getTime()) / MS_PER_HOUR);
  // ลองทำ (Case 1): เปลี่ยน >= เป็น > แล้วรัน npm test → Fail ทั้ง characterization และ unit test ที่ 48 ชม.
  return { overdue: waitedHours >= OVERDUE_AFTER_HOURS, waitedHours };
}

/** 0.123456 → 'RMD-123456' (correlation id for the chat message — not a secret) */
export function formatReminderId(random: number): string {
  return 'RMD-' + String(Math.floor(random * 1000000)).padStart(6, '0');
}

// ---------------------------------------------------------------- orchestration (I/O through deps)

export async function sendOverdueReminder(
  request: PendingRequest,
  deps: ReminderDeps,
): Promise<ReminderResult> {
  const { webhookUrl } = deps.config;
  if (!webhookUrl) {
    return { sent: false, reason: 'DISABLED' };
  }

  const now = deps.clock.now();
  const { overdue, waitedHours } = decideReminder(request.createdAt, now);
  if (!overdue) {
    return { sent: false, reason: 'NOT_OVERDUE', waitedHours };
  }

  const reminderId = formatReminderId(deps.random());
  const event: OverdueReminderEvent = {
    type: 'request.overdue',
    reminderId,
    code: request.code,
    title: request.title,
    waitedHours,
    sentAt: now.toISOString(),
  };

  try {
    const response = await deps.http.postJson(webhookUrl, event);
    if (!response.ok) {
      return { sent: false, reason: 'WEBHOOK_FAILED', status: response.status };
    }
  } catch {
    return { sent: false, reason: 'WEBHOOK_FAILED', status: 0 };
  }

  return { sent: true, reminderId, waitedHours };
}

// ---------------------------------------------------------------- composition root (real implementations)

export const systemClock: Clock = { now: () => new Date() };

export const fetchWebhookClient: WebhookClient = {
  async postJson(url, body) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    return { ok: response.ok, status: response.status };
  },
};

/** Takes the env object as a parameter (default: process.env), so a test can pass a plain object. */
export function configFromEnv(env: NodeJS.ProcessEnv = process.env): ReminderConfig {
  return { webhookUrl: env.REMINDER_WEBHOOK_URL };
}

/** Reads globals at call time (not at import time), so a later env change is still picked up. */
export function createDefaultDeps(): ReminderDeps {
  return {
    clock: systemClock,
    random: () => Math.random(),
    config: configFromEnv(),
    http: fetchWebhookClient,
  };
}

/** Same signature as before.ts — what existing callers use after the refactoring. */
export function sendOverdueReminderWithDefaults(request: PendingRequest): Promise<ReminderResult> {
  return sendOverdueReminder(request, createDefaultDeps());
}
