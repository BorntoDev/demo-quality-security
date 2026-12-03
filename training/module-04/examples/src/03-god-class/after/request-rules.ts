// Business rules only: no storage, no e-mail, no users. Easy to unit test (Module 1).
import type { Result } from '../types';

export const REQUEST_LIMITS = {
  TITLE_MAX_LENGTH: 150,
  DESCRIPTION_MAX_LENGTH: 2000,
  REJECTION_REASON_MAX_LENGTH: 500,
} as const;

export const REQUEST_MESSAGES = {
  TITLE_REQUIRED: 'Title is required',
  TITLE_TOO_LONG: `Title must be at most ${REQUEST_LIMITS.TITLE_MAX_LENGTH} characters`,
  DESCRIPTION_REQUIRED: 'Description is required',
  DESCRIPTION_TOO_LONG: `Description must be at most ${REQUEST_LIMITS.DESCRIPTION_MAX_LENGTH} characters`,
  REJECTION_REASON_REQUIRED: 'Rejection reason is required',
  REJECTION_REASON_TOO_LONG: `Rejection reason must be at most ${REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH} characters`,
} as const;

/** Trims the value and checks it is present and not too long. */
function requiredText(value: string, maxLength: number, required: string, tooLong: string): Result<string> {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: required };
  }
  if (trimmed.length > maxLength) {
    return { ok: false, error: tooLong };
  }
  return { ok: true, value: trimmed };
}

export function validateNewRequest(title: string, description: string): Result<{ title: string; description: string }> {
  const validTitle = requiredText(title, REQUEST_LIMITS.TITLE_MAX_LENGTH, REQUEST_MESSAGES.TITLE_REQUIRED, REQUEST_MESSAGES.TITLE_TOO_LONG);
  if (!validTitle.ok) {
    return validTitle;
  }
  const validDescription = requiredText(
    description,
    REQUEST_LIMITS.DESCRIPTION_MAX_LENGTH,
    REQUEST_MESSAGES.DESCRIPTION_REQUIRED,
    REQUEST_MESSAGES.DESCRIPTION_TOO_LONG,
  );
  if (!validDescription.ok) {
    return validDescription;
  }
  return { ok: true, value: { title: validTitle.value, description: validDescription.value } };
}

export function validateRejectionReason(reason: string): Result<string> {
  return requiredText(
    reason,
    REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH,
    REQUEST_MESSAGES.REJECTION_REASON_REQUIRED,
    REQUEST_MESSAGES.REJECTION_REASON_TOO_LONG,
  );
}

/** 7 -> "REQ-0007" */
export function formatRequestCode(id: number): string {
  return `REQ-${String(id).padStart(4, '0')}`;
}
