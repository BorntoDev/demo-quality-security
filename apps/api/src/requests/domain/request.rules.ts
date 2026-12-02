/**
 * Business rules for requests — plain functions with no framework or database
 * dependency, so they can be unit tested directly (Module 1).
 */
import { RequestStatus } from '../../generated/prisma/enums.js';

export { RequestStatus };

export const REQUEST_LIMITS = {
  TITLE_MAX_LENGTH: 150,
  DESCRIPTION_MAX_LENGTH: 2000,
  REJECTION_REASON_MAX_LENGTH: 500,
  SEARCH_MAX_LENGTH: 100,
} as const;

/** User-facing validation messages (the web and mobile apps show the same text). */
export const REQUEST_MESSAGES = {
  TITLE_REQUIRED: 'Title is required',
  TITLE_TOO_LONG: `Title must be at most ${REQUEST_LIMITS.TITLE_MAX_LENGTH} characters`,
  DESCRIPTION_REQUIRED: 'Description is required',
  DESCRIPTION_TOO_LONG: `Description must be at most ${REQUEST_LIMITS.DESCRIPTION_MAX_LENGTH} characters`,
  REJECTION_REASON_REQUIRED: 'Rejection reason is required',
  REJECTION_REASON_TOO_LONG: `Rejection reason must be at most ${REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH} characters`,
} as const;

/**
 * Allowed status changes. A request starts as PENDING and can be reviewed once;
 * APPROVED and REJECTED are final.
 */
const ALLOWED_TRANSITIONS: Record<RequestStatus, readonly RequestStatus[]> = {
  PENDING: [RequestStatus.APPROVED, RequestStatus.REJECTED],
  APPROVED: [],
  REJECTED: [],
};

export function canTransition(from: RequestStatus, to: RequestStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function isFinalStatus(status: RequestStatus): boolean {
  return ALLOWED_TRANSITIONS[status].length === 0;
}

/** Human-friendly request number shown in every client, e.g. 7 -> "REQ-0007". */
export function formatRequestCode(id: number): string {
  return `REQ-${String(id).padStart(4, '0')}`;
}

/**
 * Accepts "12", "REQ-12" or "req-0012" and returns 12; returns null for anything else.
 * Lets users search by the code they see on screen.
 */
export function parseRequestCode(value: string): number | null {
  const match = /^(?:req-)?0*(\d{1,9})$/i.exec(value.trim());
  if (!match?.[1]) {
    return null;
  }
  const id = Number(match[1]);
  return id > 0 ? id : null;
}
