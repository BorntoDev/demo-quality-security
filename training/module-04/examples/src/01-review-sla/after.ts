// CASE 1 — Refactoring with Confidence (training/module-04/1_case_refactoring_with_tests.md)
// CASE 2 — SonarQube issue on this file (training/module-04/2_case_sonarqube_read_issues.md)
// AFTER — same behaviour (same tests), refactored in small steps:
// named constants, intention-revealing names, guard clauses, one small function per idea.
import type { SlaReport, SlaRequest } from './types';

const MS_PER_HOUR = 60 * 60 * 1000;
// 👉 ลองทำ (Case 2): เปลี่ยนบรรทัดถัดไปเป็น  export const REVIEW_SLA_HOURS = parseInt('48');
//    npm test ยัง Pass แต่ SonarQube จะขึ้น issue ใหม่ typescript:S7773 → แล้วคืนค่าเดิม
export const REVIEW_SLA_HOURS = 48;
export const DUE_SOON_WINDOW_HOURS = 8;

type PendingSla = 'ON_TRACK' | 'DUE_SOON' | 'OVERDUE';
type ReviewedRequest = SlaRequest & { reviewedAt: Date };

export function formatRequestCode(id: number): string {
  return `REQ-${String(id).padStart(4, '0')}`;
}

function hoursBetween(from: Date, to: Date): number {
  return (to.getTime() - from.getTime()) / MS_PER_HOUR;
}

function pendingSlaOf(request: SlaRequest, now: Date): PendingSla {
  const waitedHours = hoursBetween(request.createdAt, now);
  // 👉 ลองทำ (Case 1): เปลี่ยน >= เป็น > แล้วรัน npm test → Fail 1 ข้อ (ขอบเขต 48 ชม.) แล้วแก้กลับ
  if (waitedHours >= REVIEW_SLA_HOURS) {
    return 'OVERDUE';
  }
  if (waitedHours >= REVIEW_SLA_HOURS - DUE_SOON_WINDOW_HOURS) {
    return 'DUE_SOON';
  }
  return 'ON_TRACK';
}

function isReviewed(request: SlaRequest): request is ReviewedRequest {
  return request.status !== 'PENDING' && request.reviewedAt !== null;
}

function wasReviewedOnTime(request: ReviewedRequest): boolean {
  return hoursBetween(request.createdAt, request.reviewedAt) <= REVIEW_SLA_HOURS;
}

function percentage(part: number, whole: number): number | null {
  return whole === 0 ? null : Math.round((part / whole) * 1000) / 10;
}

export function buildSlaReport(requests: SlaRequest[], now: Date): SlaReport {
  const pending = requests.filter((request) => request.status === 'PENDING');
  const countPending = (sla: PendingSla) =>
    pending.filter((request) => pendingSlaOf(request, now) === sla).length;

  const overdueCodes = pending
    .filter((request) => pendingSlaOf(request, now) === 'OVERDUE')
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()) // longest waiting first
    .map((request) => formatRequestCode(request.id));

  const reviewed = requests.filter(isReviewed);
  const reviewedOnTime = reviewed.filter(wasReviewedOnTime).length;

  return {
    onTrack: countPending('ON_TRACK'),
    dueSoon: countPending('DUE_SOON'),
    overdue: overdueCodes.length,
    reviewedOnTime,
    reviewedLate: reviewed.length - reviewedOnTime,
    overdueCodes,
    onTimeRate: percentage(reviewedOnTime, reviewed.length),
  };
}
