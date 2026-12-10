// CASE 5 — ANTI-PATTERN: runs every line and every branch, checks nothing.
// Line coverage 100%, branch coverage 100% — and it can never fail (unless the code throws).
// Countermeasures: review tests, lint rule `vitest/expect-expect`, `expect.hasAssertions()`, mutation testing.
import { it } from 'vitest';
import { slaStatus } from './sla-status';

it('runs slaStatus for every branch (no assertion!)', () => {
  slaStatus(10);
  slaStatus(45);
  slaStatus(50);
});
