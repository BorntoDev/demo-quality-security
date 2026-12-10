// Module 1 — Case 4 (reference solution): request form validation boundaries.
// Copy to apps/web/src/features/requests/ and run: npx vitest run validation.workshop
import { describe, expect, it } from 'vitest';
import {
  hasErrors,
  REQUEST_LIMITS,
  validateRejectionReason,
  validateRequestForm,
} from './validation';

const VALID_DESCRIPTION = 'Needed for onboarding';

describe('validateRequestForm', () => {
  describe('happy path', () => {
    it('returns no errors for a normal title and description', () => {
      // Arrange
      const values = { title: 'New laptop', description: VALID_DESCRIPTION };

      // Act
      const errors = validateRequestForm(values);

      // Assert
      expect(errors).toEqual({});
      expect(hasErrors(errors)).toBe(false);
    });
  });

  describe('edge case', () => {
    it('accepts a title of exactly 150 characters', () => {
      const title = 'a'.repeat(REQUEST_LIMITS.TITLE_MAX_LENGTH);

      expect(validateRequestForm({ title, description: VALID_DESCRIPTION })).toEqual({});
    });

    it('measures the title after trimming (150 chars + spaces is valid)', () => {
      const title = `  ${'a'.repeat(REQUEST_LIMITS.TITLE_MAX_LENGTH)}  `;

      expect(validateRequestForm({ title, description: VALID_DESCRIPTION })).toEqual({});
    });

    it('accepts a description of exactly 2000 characters', () => {
      const description = 'd'.repeat(REQUEST_LIMITS.DESCRIPTION_MAX_LENGTH);

      expect(validateRequestForm({ title: 'New laptop', description })).toEqual({});
    });

    it('accepts a 1-character title (shortest valid)', () => {
      expect(validateRequestForm({ title: 'a', description: VALID_DESCRIPTION })).toEqual({});
    });
  });

  describe('error case', () => {
    it('rejects a title of 151 characters with the "too long" message', () => {
      const title = 'a'.repeat(REQUEST_LIMITS.TITLE_MAX_LENGTH + 1);

      expect(validateRequestForm({ title, description: VALID_DESCRIPTION })).toEqual({
        title: 'Title must be at most 150 characters',
      });
    });

    it('rejects a description of 2001 characters with the "too long" message', () => {
      const description = 'd'.repeat(REQUEST_LIMITS.DESCRIPTION_MAX_LENGTH + 1);

      expect(validateRequestForm({ title: 'New laptop', description })).toEqual({
        description: 'Description must be at most 2000 characters',
      });
    });

    it('treats tabs and new lines as empty, like spaces', () => {
      expect(validateRequestForm({ title: '\t\n', description: ' \n ' })).toEqual({
        title: 'Title is required',
        description: 'Description is required',
      });
    });

    it('reports both fields at once (one message per field)', () => {
      const errors = validateRequestForm({
        title: 'a'.repeat(REQUEST_LIMITS.TITLE_MAX_LENGTH + 1),
        description: '',
      });

      expect(errors).toEqual({
        title: 'Title must be at most 150 characters',
        description: 'Description is required',
      });
      expect(hasErrors(errors)).toBe(true);
    });
  });
});

describe('validateRejectionReason', () => {
  it('returns undefined for a valid reason', () => {
    expect(validateRejectionReason('Budget exceeded')).toBeUndefined();
  });

  it('accepts exactly 500 characters', () => {
    expect(
      validateRejectionReason('r'.repeat(REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH)),
    ).toBeUndefined();
  });

  it('rejects 501 characters with the "too long" message', () => {
    expect(
      validateRejectionReason('r'.repeat(REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH + 1)),
    ).toBe('Rejection reason must be at most 500 characters');
  });

  it('requires a reason (empty string)', () => {
    expect(validateRejectionReason('')).toBe('Rejection reason is required');
  });
});
