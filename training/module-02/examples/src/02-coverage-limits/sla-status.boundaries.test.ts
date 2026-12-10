// CASE 5 — GOOD: same 100% coverage as the other two files, but tests each boundary
// from both sides (Module 1: boundary value analysis). This is the one that catches >= → >.
import { expect, it } from 'vitest';
import { slaStatus } from './sla-status';

it.each([
  [0, 'ON_TRACK'],
  [39.9, 'ON_TRACK'],
  [40, 'DUE_SOON'],
  [47.9, 'DUE_SOON'],
  [48, 'OVERDUE'],
  [100, 'OVERDUE'],
])('%d h → %s', (waitedHours, expected) => {
  expect(slaStatus(waitedHours)).toBe(expected);
});
