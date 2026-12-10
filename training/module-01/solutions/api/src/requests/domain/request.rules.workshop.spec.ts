// Module 1 — Case 2 (reference solution): status transitions + request code boundary values.
// Copy to apps/api/src/requests/domain/ and run: npx vitest run request.rules.workshop
import { describe, expect, it } from 'vitest';
import {
  canTransition,
  formatRequestCode,
  isFinalStatus,
  parseRequestCode,
  RequestStatus,
} from './request.rules.js';

describe('canTransition', () => {
  // Every (from, to) pair — 3 x 3 = 9 rows. A table makes a missing rule easy to spot.
  it.each([
    ['PENDING', 'APPROVED', true],
    ['PENDING', 'REJECTED', true],
    ['PENDING', 'PENDING', false],
    ['APPROVED', 'PENDING', false],
    ['APPROVED', 'APPROVED', false],
    ['APPROVED', 'REJECTED', false],
    ['REJECTED', 'PENDING', false],
    ['REJECTED', 'APPROVED', false],
    ['REJECTED', 'REJECTED', false],
  ] as const)('%s -> %s is %s', (from, to, expected) => {
    expect(canTransition(from, to)).toBe(expected);
  });
});

describe('isFinalStatus', () => {
  it.each([
    [RequestStatus.PENDING, false],
    [RequestStatus.APPROVED, true],
    [RequestStatus.REJECTED, true],
  ] as const)('%s is final: %s', (status, expected) => {
    expect(isFinalStatus(status)).toBe(expected);
  });
});

describe('formatRequestCode', () => {
  it.each([
    [1, 'REQ-0001'],
    [7, 'REQ-0007'],
    [9999, 'REQ-9999'],
    [10000, 'REQ-10000'], // more than 4 digits: no truncation
  ])('formats %i as %s', (id, expected) => {
    expect(formatRequestCode(id)).toBe(expected);
  });
});

describe('parseRequestCode', () => {
  describe('happy path', () => {
    it.each([
      ['12', 12],
      ['REQ-12', 12],
      ['REQ-0012', 12],
      ['req-0012', 12],
    ])('parses "%s" as %i', (input, expected) => {
      expect(parseRequestCode(input)).toBe(expected);
    });

    it('round-trips with formatRequestCode', () => {
      expect(parseRequestCode(formatRequestCode(42))).toBe(42);
    });
  });

  describe('edge case', () => {
    it.each([
      ['1', 1], // smallest valid id
      ['  REQ-7  ', 7], // surrounding spaces are trimmed
      ['999999999', 999_999_999], // 9 digits = largest accepted
      ['0000000001', 1], // leading zeros do not count towards the 9 digits
    ])('parses "%s" as %i', (input, expected) => {
      expect(parseRequestCode(input)).toBe(expected);
    });
  });

  describe('error case', () => {
    it.each([
      ['', 'empty'],
      ['   ', 'whitespace only'],
      ['0', 'zero is not a valid id'],
      ['REQ-0000', 'zero with prefix'],
      ['1000000000', '10 digits (over the limit)'],
      ['-1', 'negative'],
      ['1.5', 'decimal'],
      ['REQ12', 'prefix without dash'],
      ['REQ-', 'prefix only'],
      ['12abc', 'trailing text'],
      ['REQ-12; DROP TABLE', 'injection-looking text'],
    ])('returns null for "%s" (%s)', (input) => {
      expect(parseRequestCode(input)).toBeNull();
    });
  });
});
