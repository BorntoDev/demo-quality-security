// CASE 5 — WEAK: has assertions and 100% coverage, but only tests values far from the boundaries.
// Moving a boundary (>= → >) still passes, because 48 and 40 themselves are never tested.
import { expect, it } from 'vitest';
import { slaStatus } from './sla-status';

it('classifies typical waiting times', () => {
  expect(slaStatus(10)).toBe('ON_TRACK');
  expect(slaStatus(45)).toBe('DUE_SOON');
  expect(slaStatus(50)).toBe('OVERDUE');
});
