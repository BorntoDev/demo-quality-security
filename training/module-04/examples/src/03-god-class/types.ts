// Public contract shared by the Before (God Class) and After (split by responsibility) versions.
export type Role = 'USER' | 'ADMIN';
export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface RequestView {
  id: number;
  code: string;
  title: string;
  description: string;
  status: RequestStatus;
  createdById: number;
  rejectionReason: string | null;
}

export interface Email {
  to: string;
  subject: string;
}

export interface DashboardCounts {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

/** What the rest of the application (controllers, tests) is allowed to use. */
export interface RequestWorkflow {
  submit(userId: number, title: string, description: string): Result<RequestView>;
  approve(adminId: number, requestId: number): Result<RequestView>;
  reject(adminId: number, requestId: number, reason: string): Result<RequestView>;
  list(userId: number): RequestView[];
  dashboard(userId: number): DashboardCounts;
  sentEmails(): Email[];
}
