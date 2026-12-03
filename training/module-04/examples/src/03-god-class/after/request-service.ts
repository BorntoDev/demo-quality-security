// Orchestration only: each step is delegated to a class or function with one responsibility.
import type { DashboardCounts, Email, RequestView, RequestWorkflow, Result, User } from '../types';
import type { RequestMailer } from './request-mailer';
import { canReviewRequests, canSubmitRequest, canViewRequest } from './request-permissions';
import { formatRequestCode, validateNewRequest, validateRejectionReason } from './request-rules';
import type { InMemoryRequestStore, StoredRequest } from './request-store';

type ReviewDecision = { status: 'APPROVED'; reason: null } | { status: 'REJECTED'; reason: string };

export function toRequestView(request: StoredRequest): RequestView {
  return {
    id: request.id,
    code: formatRequestCode(request.id),
    title: request.title,
    description: request.description,
    status: request.status,
    createdById: request.createdById,
    rejectionReason: request.rejectionReason,
  };
}

export class RequestService implements RequestWorkflow {
  constructor(
    private readonly users: User[],
    private readonly store: InMemoryRequestStore,
    private readonly mailer: RequestMailer,
    private readonly now: () => Date,
  ) {}

  submit(userId: number, title: string, description: string): Result<RequestView> {
    const user = this.findUser(userId);
    if (!user) {
      return { ok: false, error: 'User not found' };
    }
    if (!canSubmitRequest(user)) {
      return { ok: false, error: 'Only users can submit requests' };
    }
    const input = validateNewRequest(title, description);
    if (!input.ok) {
      return input;
    }

    const request = this.store.add({ ...input.value, createdById: user.id, createdAt: this.now() });
    this.mailer.requestSubmitted(request, this.users.filter(canReviewRequests));
    return { ok: true, value: toRequestView(request) };
  }

  approve(adminId: number, requestId: number): Result<RequestView> {
    return this.review(adminId, requestId, () => ({ ok: true, value: { status: 'APPROVED', reason: null } }));
  }

  reject(adminId: number, requestId: number, reason: string): Result<RequestView> {
    return this.review(adminId, requestId, () => {
      const validReason = validateRejectionReason(reason);
      return validReason.ok ? { ok: true, value: { status: 'REJECTED', reason: validReason.value } } : validReason;
    });
  }

  list(userId: number): RequestView[] {
    const user = this.findUser(userId);
    if (!user) {
      return [];
    }
    return this.store
      .findAll()
      .filter((request) => canViewRequest(user, request))
      .map(toRequestView);
  }

  dashboard(userId: number): DashboardCounts {
    const visible = this.list(userId);
    const count = (status: RequestView['status']) => visible.filter((request) => request.status === status).length;
    return { total: visible.length, pending: count('PENDING'), approved: count('APPROVED'), rejected: count('REJECTED') };
  }

  sentEmails(): Email[] {
    return this.mailer.sent();
  }

  /** Shared by approve and reject: permission -> request exists -> still pending -> decision. */
  private review(adminId: number, requestId: number, decide: () => Result<ReviewDecision>): Result<RequestView> {
    const found = this.findReviewableRequest(adminId, requestId);
    if (!found.ok) {
      return found;
    }
    const decision = decide();
    if (!decision.ok) {
      return decision;
    }

    const request = found.value;
    request.status = decision.value.status;
    request.reviewedById = adminId;
    request.reviewedAt = this.now();
    request.rejectionReason = decision.value.reason;

    this.mailer.requestReviewed(request, this.findUser(request.createdById));
    return { ok: true, value: toRequestView(request) };
  }

  private findReviewableRequest(adminId: number, requestId: number): Result<StoredRequest> {
    const admin = this.findUser(adminId);
    if (!admin || !canReviewRequests(admin)) {
      return { ok: false, error: 'Only admins can review requests' };
    }
    const request = this.store.findById(requestId);
    if (!request) {
      return { ok: false, error: 'Request not found' };
    }
    if (request.status !== 'PENDING') {
      return { ok: false, error: `This request has already been ${request.status.toLowerCase()}` };
    }
    return { ok: true, value: request };
  }

  private findUser(id: number): User | undefined {
    return this.users.find((user) => user.id === id);
  }
}
