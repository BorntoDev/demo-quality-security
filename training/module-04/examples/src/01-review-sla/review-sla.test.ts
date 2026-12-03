// CASE 1 — Refactoring with Confidence (training/module-04/1_case_refactoring_with_tests.md)
// 👉 ลองทำ (Case 1): ไม่ต้องแก้ไฟล์นี้ — test ชุดเดียวกันต้อง Pass ทั้ง before และ after
// Behaviour tests: they only call the public function buildSlaReport() and check its result.
// The same tests run against BOTH versions — that is what makes the refactoring safe.
import { describe, expect, it } from 'vitest';
import { buildSlaReport as after } from './after';
import { buildSlaReport as before } from './before';
import type { SlaRequest } from './types';

const NOW = new Date('2026-12-03T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * HOUR);

function pending(id: number, waitedHours: number): SlaRequest {
  return { id, status: 'PENDING', createdAt: hoursAgo(waitedHours), reviewedAt: null };
}

function reviewed(id: number, tookHours: number, status: 'APPROVED' | 'REJECTED' = 'APPROVED'): SlaRequest {
  const createdAt = hoursAgo(100);
  return { id, status, createdAt, reviewedAt: new Date(createdAt.getTime() + tookHours * HOUR) };
}

describe.each([
  ['before', before],
  ['after', after],
])('buildSlaReport — %s', (_version, buildSlaReport) => {
  it('returns an empty report when there are no requests', () => {
    expect(buildSlaReport([], NOW)).toEqual({
      onTrack: 0,
      dueSoon: 0,
      overdue: 0,
      reviewedOnTime: 0,
      reviewedLate: 0,
      overdueCodes: [],
      onTimeRate: null,
    });
  });

  it('classifies pending requests at the SLA boundaries (40 h = due soon, 48 h = overdue)', () => {
    const report = buildSlaReport(
      [pending(1, 39.9), pending(2, 40), pending(3, 47.9), pending(4, 48), pending(5, 72)],
      NOW,
    );

    expect(report).toMatchObject({ onTrack: 1, dueSoon: 2, overdue: 2 });
  });

  it('lists overdue requests as REQ codes, longest waiting first', () => {
    const report = buildSlaReport([pending(7, 50), pending(12, 120), pending(3, 49)], NOW);

    expect(report.overdueCodes).toEqual(['REQ-0012', 'REQ-0007', 'REQ-0003']);
  });

  it('does not pad codes that already have more than four digits', () => {
    expect(buildSlaReport([pending(12345, 60)], NOW).overdueCodes).toEqual(['REQ-12345']);
  });

  it('counts a review within 48 hours (inclusive) as on time', () => {
    const report = buildSlaReport(
      [reviewed(1, 2), reviewed(2, 48, 'REJECTED'), reviewed(3, 48.5)],
      NOW,
    );

    expect(report).toMatchObject({ reviewedOnTime: 2, reviewedLate: 1, onTimeRate: 66.7 });
  });

  it('ignores reviewed requests without a review date instead of crashing', () => {
    const broken: SlaRequest = { id: 9, status: 'APPROVED', createdAt: hoursAgo(5), reviewedAt: null };

    expect(buildSlaReport([broken], NOW)).toMatchObject({ reviewedOnTime: 0, reviewedLate: 0, onTimeRate: null });
  });
});
