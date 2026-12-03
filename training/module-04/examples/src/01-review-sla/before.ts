// CASE 1 — Refactoring with Confidence (training/module-04/1_case_refactoring_with_tests.md)
// 👉 ลองทำ (Case 1): นับ Smell ในไฟล์นี้ก่อนเปิด after.ts — Magic Number, ชื่อตัวแปร, if ซ้อน
// BEFORE — works and passes every test, but is hard to read and risky to change.
// Smells: Long Method, Magic Numbers, Deeply Nested Conditions, Unclear Naming, High Complexity
import type { SlaReport, SlaRequest } from './types';

export function buildSlaReport(list: SlaRequest[], d: Date): SlaReport {
  let a = 0;
  let b = 0;
  let c = 0;
  let e = 0;
  let f = 0;
  const tmp: { code: string; t: number }[] = [];

  for (let i = 0; i < list.length; i++) {
    const r = list[i];
    if (r.status === 'PENDING') {
      const t = d.getTime() - r.createdAt.getTime();
      if (t >= 172800000) {
        c++;
        let s = String(r.id);
        while (s.length < 4) {
          s = '0' + s;
        }
        tmp.push({ code: 'REQ-' + s, t: t });
      } else {
        if (t >= 144000000) {
          b++;
        } else {
          a++;
        }
      }
    } else {
      if (r.status === 'APPROVED' || r.status === 'REJECTED') {
        if (r.reviewedAt) {
          if (r.reviewedAt.getTime() - r.createdAt.getTime() <= 172800000) {
            e++;
          } else {
            f++;
          }
        }
      }
    }
  }

  tmp.sort((x, y) => y.t - x.t);
  const codes: string[] = [];
  for (let i = 0; i < tmp.length; i++) {
    codes.push(tmp[i].code);
  }

  let rate: number | null = null;
  if (e + f > 0) {
    rate = Math.round((e / (e + f)) * 1000) / 10;
  }

  return {
    onTrack: a,
    dueSoon: b,
    overdue: c,
    reviewedOnTime: e,
    reviewedLate: f,
    overdueCodes: codes,
    onTimeRate: rate,
  };
}
