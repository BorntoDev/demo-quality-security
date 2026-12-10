// Module 1 — Case 4 (starter): request form validation boundaries.
// Copy to apps/web/src/features/requests/ then: cd apps/web && npx vitest run validation.workshop
// Reference: training/module-01/solutions/
import { describe, expect, it } from 'vitest';
import { REQUEST_LIMITS, validateRequestForm } from './validation';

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
    });
  });

  describe('edge case', () => {
    it('accepts a title of exactly 150 characters', () => {
      const title = 'a'.repeat(REQUEST_LIMITS.TITLE_MAX_LENGTH);

      expect(validateRequestForm({ title, description: VALID_DESCRIPTION })).toEqual({});
    });

    it.todo('measures the title after trimming (150 chars + spaces is valid)');
    it.todo('accepts a description of exactly 2000 characters');
  });

  describe('error case', () => {
    it.todo('rejects a title of 151 characters with the "too long" message');
    it.todo('rejects a description of 2001 characters with the "too long" message');
    it.todo('treats tabs and new lines as empty, like spaces');
  });
});

describe('validateRejectionReason', () => {
  it.todo('accepts exactly 500 characters');
  it.todo('rejects 501 characters with the "too long" message');
});
