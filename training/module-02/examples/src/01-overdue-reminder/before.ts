// CASE 1 — Refactor for testability (training/module-02/1_case_refactor_for_testability.md)
// BEFORE — works, but is hard to test: the function reaches out to four things it does not own.
//   1. process.env    → result depends on the machine / CI settings
//   2. new Date()     → result changes every second
//   3. Math.random()  → reminderId changes every run
//   4. fetch()        → real network call (slow, flaky, may notify a real chat channel)
// The only way to test it is to patch globals (see characterization.test.ts).
import type { PendingRequest, ReminderResult } from './types';

export async function sendOverdueReminder(request: PendingRequest): Promise<ReminderResult> {
  const webhookUrl = process.env.REMINDER_WEBHOOK_URL;
  if (!webhookUrl) {
    return { sent: false, reason: 'DISABLED' };
  }

  const now = new Date();
  const waitedHours = Math.floor((now.getTime() - new Date(request.createdAt).getTime()) / 3600000);
  if (waitedHours < 48) {
    return { sent: false, reason: 'NOT_OVERDUE', waitedHours };
  }

  // Correlation id for the chat message only — not a secret (use crypto.randomUUID() for anything secret)
  const reminderId = 'RMD-' + String(Math.floor(Math.random() * 1000000)).padStart(6, '0');

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        type: 'request.overdue',
        reminderId,
        code: request.code,
        title: request.title,
        waitedHours,
        sentAt: now.toISOString(),
      }),
    });
    if (!response.ok) {
      return { sent: false, reason: 'WEBHOOK_FAILED', status: response.status };
    }
  } catch {
    return { sent: false, reason: 'WEBHOOK_FAILED', status: 0 };
  }

  return { sent: true, reminderId, waitedHours };
}
