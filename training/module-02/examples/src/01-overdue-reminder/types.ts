/** A request that is still waiting for an admin (same idea as RMS `PENDING` requests). */
export interface PendingRequest {
  id: number;
  code: string;
  title: string;
  /** ISO 8601, e.g. '2026-12-01T09:00:00.000Z' */
  createdAt: string;
}

export type ReminderResult =
  | { sent: true; reminderId: string; waitedHours: number }
  | { sent: false; reason: 'DISABLED' }
  | { sent: false; reason: 'NOT_OVERDUE'; waitedHours: number }
  /** status 0 = network error (no HTTP response at all) */
  | { sent: false; reason: 'WEBHOOK_FAILED'; status: number };

/** Body posted to the webhook. */
export interface OverdueReminderEvent {
  type: 'request.overdue';
  reminderId: string;
  code: string;
  title: string;
  waitedHours: number;
  sentAt: string;
}
