// BEFORE — a God Class: one class knows about users, validation, permissions,
// storage, e-mail wording, dashboard numbers and the response format.
// Every change (new rule, new storage, new e-mail text) touches this one file.
// Smells: God Class, Single Responsibility / Separation of Concerns violated,
// Duplicated Code (approve vs reject), Magic Numbers, Long Methods.
import type { DashboardCounts, Email, RequestStatus, RequestView, RequestWorkflow, Result, User } from './types';

interface StoredRequest {
  id: number;
  title: string;
  description: string;
  status: RequestStatus;
  createdById: number;
  createdAt: Date;
  reviewedById: number | null;
  reviewedAt: Date | null;
  rejectionReason: string | null;
}

export class RequestManager implements RequestWorkflow {
  private readonly requests: StoredRequest[] = [];
  private readonly outbox: Email[] = [];
  private nextId = 1;

  constructor(
    private readonly users: User[],
    private readonly now: () => Date,
  ) {}

  submit(userId: number, title: string, description: string): Result<RequestView> {
    const user = this.users.find((u) => u.id === userId);
    if (!user) {
      return { ok: false, error: 'User not found' };
    }
    if (user.role !== 'USER') {
      return { ok: false, error: 'Only users can submit requests' };
    }
    const t = title.trim();
    const d = description.trim();
    if (t.length === 0) {
      return { ok: false, error: 'Title is required' };
    }
    if (t.length > 150) {
      return { ok: false, error: 'Title must be at most 150 characters' };
    }
    if (d.length === 0) {
      return { ok: false, error: 'Description is required' };
    }
    if (d.length > 2000) {
      return { ok: false, error: 'Description must be at most 2000 characters' };
    }
    const req: StoredRequest = {
      id: this.nextId++,
      title: t,
      description: d,
      status: 'PENDING',
      createdById: user.id,
      createdAt: this.now(),
      reviewedById: null,
      reviewedAt: null,
      rejectionReason: null,
    };
    this.requests.push(req);
    for (const u of this.users) {
      if (u.role === 'ADMIN') {
        this.outbox.push({
          to: u.email,
          subject: 'New request REQ-' + String(req.id).padStart(4, '0') + ': ' + req.title,
        });
      }
    }
    return { ok: true, value: this.toView(req) };
  }

  approve(adminId: number, requestId: number): Result<RequestView> {
    const admin = this.users.find((u) => u.id === adminId);
    if (!admin || admin.role !== 'ADMIN') {
      return { ok: false, error: 'Only admins can review requests' };
    }
    const req = this.requests.find((r) => r.id === requestId);
    if (!req) {
      return { ok: false, error: 'Request not found' };
    }
    if (req.status !== 'PENDING') {
      return { ok: false, error: 'This request has already been ' + req.status.toLowerCase() };
    }
    req.status = 'APPROVED';
    req.reviewedById = admin.id;
    req.reviewedAt = this.now();
    const owner = this.users.find((u) => u.id === req.createdById);
    if (owner) {
      this.outbox.push({
        to: owner.email,
        subject: 'REQ-' + String(req.id).padStart(4, '0') + ' was approved',
      });
    }
    return { ok: true, value: this.toView(req) };
  }

  reject(adminId: number, requestId: number, reason: string): Result<RequestView> {
    const admin = this.users.find((u) => u.id === adminId);
    if (!admin || admin.role !== 'ADMIN') {
      return { ok: false, error: 'Only admins can review requests' };
    }
    const req = this.requests.find((r) => r.id === requestId);
    if (!req) {
      return { ok: false, error: 'Request not found' };
    }
    if (req.status !== 'PENDING') {
      return { ok: false, error: 'This request has already been ' + req.status.toLowerCase() };
    }
    const why = reason.trim();
    if (why.length === 0) {
      return { ok: false, error: 'Rejection reason is required' };
    }
    if (why.length > 500) {
      return { ok: false, error: 'Rejection reason must be at most 500 characters' };
    }
    req.status = 'REJECTED';
    req.reviewedById = admin.id;
    req.reviewedAt = this.now();
    req.rejectionReason = why;
    const owner = this.users.find((u) => u.id === req.createdById);
    if (owner) {
      this.outbox.push({
        to: owner.email,
        subject: 'REQ-' + String(req.id).padStart(4, '0') + ' was rejected',
      });
    }
    return { ok: true, value: this.toView(req) };
  }

  list(userId: number): RequestView[] {
    const user = this.users.find((u) => u.id === userId);
    if (!user) {
      return [];
    }
    const result: RequestView[] = [];
    for (const r of this.requests) {
      if (user.role === 'ADMIN' || r.createdById === user.id) {
        result.push(this.toView(r));
      }
    }
    return result;
  }

  dashboard(userId: number): DashboardCounts {
    const counts = { total: 0, pending: 0, approved: 0, rejected: 0 };
    for (const r of this.list(userId)) {
      counts.total++;
      if (r.status === 'PENDING') counts.pending++;
      if (r.status === 'APPROVED') counts.approved++;
      if (r.status === 'REJECTED') counts.rejected++;
    }
    return counts;
  }

  sentEmails(): Email[] {
    return [...this.outbox];
  }

  private toView(r: StoredRequest): RequestView {
    return {
      id: r.id,
      code: 'REQ-' + String(r.id).padStart(4, '0'),
      title: r.title,
      description: r.description,
      status: r.status,
      createdById: r.createdById,
      rejectionReason: r.rejectionReason,
    };
  }
}

export function createRequestWorkflow(users: User[], now: () => Date): RequestWorkflow {
  return new RequestManager(users, now);
}
