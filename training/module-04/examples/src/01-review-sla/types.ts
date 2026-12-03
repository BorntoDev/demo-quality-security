// Public contract shared by the Before and After versions — the tests only use these types.
export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface SlaRequest {
  id: number;
  status: RequestStatus;
  createdAt: Date;
  /** null while the request is PENDING */
  reviewedAt: Date | null;
}

/**
 * Review SLA for the admin dashboard: an admin must review a request within 48 hours.
 * - PENDING: ON_TRACK, DUE_SOON (fewer than 8 hours left) or OVERDUE (48 hours or more)
 * - APPROVED / REJECTED: reviewed on time (within 48 hours) or late
 */
export interface SlaReport {
  onTrack: number;
  dueSoon: number;
  overdue: number;
  reviewedOnTime: number;
  reviewedLate: number;
  /** Overdue requests, longest waiting first, e.g. ["REQ-0003", "REQ-0010"] */
  overdueCodes: string[];
  /** % of reviewed requests that met the SLA (1 decimal); null when nothing has been reviewed */
  onTimeRate: number | null;
}
