// CASE 5 — Coverage → SonarQube (training/module-02/5_case_coverage_to_sonarqube.md)
// A tiny function with two boundaries. Three test files cover it 100% — but only one of them
// would notice if a boundary moved. Coverage says "this line ran", not "this line is right".
export type SlaStatus = 'ON_TRACK' | 'DUE_SOON' | 'OVERDUE';

export const DUE_SOON_AFTER_HOURS = 40;
export const OVERDUE_AFTER_HOURS = 48;

export function slaStatus(waitedHours: number): SlaStatus {
  // ลองทำ (Case 5): เปลี่ยน >= เป็น > แล้วรัน 3 ชุด → Coverage ยัง 100% ทุกชุด แต่ Fail แค่ชุด boundaries
  if (waitedHours >= OVERDUE_AFTER_HOURS) {
    return 'OVERDUE';
  }
  if (waitedHours >= DUE_SOON_AFTER_HOURS) {
    return 'DUE_SOON';
  }
  return 'ON_TRACK';
}
