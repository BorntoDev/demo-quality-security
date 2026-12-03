/**
 * Client-side validation for request forms.
 * Same rules and messages as the API (apps/api/src/requests/domain/request.rules.ts);
 * the API validates again, because client-side checks can be bypassed.
 */
export const REQUEST_LIMITS = {
  TITLE_MAX_LENGTH: 150,
  DESCRIPTION_MAX_LENGTH: 2000,
  REJECTION_REASON_MAX_LENGTH: 500,
} as const;

export const VALIDATION_MESSAGES = {
  // 👉 ลองทำ (Case 1): แก้เป็น 'Title is needed' → create-request-form.validation.test.tsx Fail → แก้คืน → Pass
  TITLE_REQUIRED: 'Title is required',
  TITLE_TOO_LONG: `Title must be at most ${REQUEST_LIMITS.TITLE_MAX_LENGTH} characters`,
  DESCRIPTION_REQUIRED: 'Description is required',
  DESCRIPTION_TOO_LONG: `Description must be at most ${REQUEST_LIMITS.DESCRIPTION_MAX_LENGTH} characters`,
  REJECTION_REASON_REQUIRED: 'Rejection reason is required',
  REJECTION_REASON_TOO_LONG: `Rejection reason must be at most ${REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH} characters`,
} as const;

export interface RequestFormValues {
  title: string;
  description: string;
}

/** One message per invalid field; an empty object means the form is valid. */
export type RequestFormErrors = Partial<Record<keyof RequestFormValues, string>>;

export function validateRequestForm(values: RequestFormValues): RequestFormErrors {
  const errors: RequestFormErrors = {};
  const title = values.title.trim(); // 👉 ลองทำ (Case 1): ลบ .trim() → Test whitespace-only Fail → ใส่คืน
  const description = values.description.trim();

  if (title.length === 0) {
    errors.title = VALIDATION_MESSAGES.TITLE_REQUIRED;
  } else if (title.length > REQUEST_LIMITS.TITLE_MAX_LENGTH) {
    errors.title = VALIDATION_MESSAGES.TITLE_TOO_LONG;
  }

  if (description.length === 0) {
    errors.description = VALIDATION_MESSAGES.DESCRIPTION_REQUIRED;
  } else if (description.length > REQUEST_LIMITS.DESCRIPTION_MAX_LENGTH) {
    errors.description = VALIDATION_MESSAGES.DESCRIPTION_TOO_LONG;
  }

  return errors;
}

export function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0;
}

/** Returns an error message, or undefined when the reason is valid. */
export function validateRejectionReason(reason: string): string | undefined {
  const value = reason.trim();
  if (value.length === 0) {
    return VALIDATION_MESSAGES.REJECTION_REASON_REQUIRED;
  }
  if (value.length > REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH) {
    return VALIDATION_MESSAGES.REJECTION_REASON_TOO_LONG;
  }
  return undefined;
}
