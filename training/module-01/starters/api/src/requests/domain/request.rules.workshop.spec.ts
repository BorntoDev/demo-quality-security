// Module 1 — Case 2 (starter): status transitions + request code boundary values.
// Copy to apps/api/src/requests/domain/ then: cd apps/api && npx vitest run request.rules.workshop
// Reference: training/module-01/solutions/
import { describe, expect, it } from 'vitest';
import { canTransition, parseRequestCode } from './request.rules.js';

describe('canTransition', () => {
  // Fill in the remaining rows: 3 statuses x 3 statuses = 9 rows in total.
  it.each([
    ['PENDING', 'APPROVED', true],
    ['APPROVED', 'REJECTED', false],
  ] as const)('%s -> %s is %s', (from, to, expected) => {
    expect(canTransition(from, to)).toBe(expected);
  });
});

describe('parseRequestCode', () => {
  describe('happy path', () => {
    it.each([['REQ-0012', 12]])('parses "%s" as %i', (input, expected) => {
      expect(parseRequestCode(input)).toBe(expected);
    });
  });

  describe('edge case', () => {
    it.todo('parses the smallest valid id "1"');
    it.todo('parses the largest accepted id "999999999" (9 digits)');
    it.todo('trims surrounding spaces ("  REQ-7  " -> 7)');
  });

  describe('error case', () => {
    it.todo('returns null for "0" and "REQ-0000"');
    it.todo('returns null for "1000000000" (10 digits)');
    it.todo('returns null for "", "-1", "1.5", "REQ12", "12abc"');
  });
});
