// Baseline unit tests (Module 1 / Module 3 extend these)
import { describe, expect, it } from 'vitest';
import { validateRejectionReason, validateRequestForm } from './validation';

describe('validateRequestForm', () => {
  it('requires a title and a description', () => {
    expect(validateRequestForm({ title: '', description: '' })).toEqual({
      title: 'Title is required',
      description: 'Description is required',
    });
  });

  it('treats whitespace-only input as empty', () => {
    expect(validateRequestForm({ title: '   ', description: 'ok' })).toEqual({
      title: 'Title is required',
    });
  });

  it('accepts valid values', () => {
    expect(validateRequestForm({ title: 'Laptop', description: 'Needed for work' })).toEqual({});
  });
});

describe('validateRejectionReason', () => {
  it('requires a reason', () => {
    expect(validateRejectionReason('  ')).toBe('Rejection reason is required');
  });
});
