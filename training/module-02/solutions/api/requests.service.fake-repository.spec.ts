// CASE 2 — NestJS Testing Module (training/module-02/2_case_nestjs_testing_module.md)
// Copy to: apps/api/src/requests/requests.service.fake-repository.spec.ts
//
// requests.service.spec.ts uses a MOCK repository: each test scripts the answers (mockResolvedValue).
// This file uses a FAKE repository: a small in-memory implementation that behaves like the real one
// — including the conditional "UPDATE ... WHERE status = PENDING" in applyReview().
// That lets us test a scenario that is awkward with mocks: two admins approving at the same time.
import { ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { AuthUser } from '../common/auth/auth-user.js';
import { Clock } from '../common/clock/clock.js';
import { type RequestReviewedEvent, ReviewNotifier } from '../notifications/review-notifier.js';
import type { ReviewChanges } from './domain/review.js';
import { RequestsRepository, type RequestWithUsers } from './requests.repository.js';
import { RequestsService } from './requests.service.js';

const NOW = new Date('2026-12-02T10:00:00.000Z');
const admin: AuthUser = { id: 1, email: 'admin@example.com', name: 'Admin', role: 'ADMIN' };
const secondAdmin: AuthUser = {
  id: 3,
  email: 'admin2@example.com',
  name: 'Admin 2',
  role: 'ADMIN',
};

/** Fake: keeps rows in a Map and returns copies, like a database would. */
class InMemoryRequestsRepository implements Pick<RequestsRepository, 'findById' | 'applyReview'> {
  private readonly rows = new Map<number, RequestWithUsers>();
  private readonly reviewers = new Map([admin, secondAdmin].map((a) => [a.id, a]));

  save(row: RequestWithUsers): void {
    this.rows.set(row.id, structuredClone(row));
  }

  findById(id: number): Promise<RequestWithUsers | null> {
    const row = this.rows.get(id);
    return Promise.resolve(row ? structuredClone(row) : null);
  }

  /** Same contract as the Prisma version: only updates a PENDING row, otherwise returns null. */
  applyReview(id: number, changes: ReviewChanges): Promise<RequestWithUsers | null> {
    const row = this.rows.get(id);
    // ลองทำ (Case 2): ลบ "|| row.status !== 'PENDING'" → Test "simultaneous approvals" Fail (ทั้งคู่ชนะ)
    if (!row || row.status !== 'PENDING') {
      return Promise.resolve(null);
    }
    const reviewer = this.reviewers.get(changes.reviewedById)!;
    Object.assign(row, changes, {
      updatedAt: changes.reviewedAt,
      reviewedBy: { id: reviewer.id, name: reviewer.name, email: reviewer.email },
    });
    return Promise.resolve(structuredClone(row));
  }
}

/** Fake notifier: remembers the events instead of calling a webhook. */
class RecordingNotifier implements Pick<ReviewNotifier, 'requestReviewed'> {
  readonly events: RequestReviewedEvent[] = [];
  requestReviewed(event: RequestReviewedEvent): Promise<void> {
    this.events.push(event);
    return Promise.resolve();
  }
}

const pendingRequest: RequestWithUsers = {
  id: 7,
  title: 'New laptop',
  description: 'Old one is slow',
  status: 'PENDING',
  createdById: 2,
  reviewedById: null,
  rejectionReason: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  reviewedAt: null,
  createdBy: { id: 2, name: 'User', email: 'user@example.com' },
  reviewedBy: null,
};

describe('RequestsService with a fake (in-memory) repository', () => {
  let service: RequestsService;
  let repository: InMemoryRequestsRepository;
  let notifier: RecordingNotifier;

  beforeEach(async () => {
    repository = new InMemoryRequestsRepository();
    repository.save(pendingRequest);
    notifier = new RecordingNotifier();

    const moduleRef = await Test.createTestingModule({
      providers: [
        RequestsService,
        { provide: RequestsRepository, useValue: repository },
        { provide: Clock, useValue: { now: () => NOW } }, // Stub clock: reviewedAt is predictable
        { provide: ReviewNotifier, useValue: notifier },
      ],
    }).compile();
    service = moduleRef.get(RequestsService);
  });

  it('stores the rejection with the reviewer, the reason and the injected time', async () => {
    await service.reject(admin, 7, '  Budget frozen  ');

    await expect(repository.findById(7)).resolves.toMatchObject({
      status: 'REJECTED',
      reviewedById: 1,
      reviewedAt: NOW,
      rejectionReason: 'Budget frozen',
    });
    expect(notifier.events).toEqual([
      expect.objectContaining({
        code: 'REQ-0007',
        status: 'REJECTED',
        reviewedAt: NOW.toISOString(),
      }),
    ]);
  });

  it('lets only one of two simultaneous approvals win (the other gets 409)', async () => {
    const results = await Promise.allSettled([
      service.approve(admin, 7),
      service.approve(secondAdmin, 7),
    ]);

    const winners = results.filter((r) => r.status === 'fulfilled');
    const losers = results.filter((r) => r.status === 'rejected');
    expect(winners).toHaveLength(1);
    expect(losers).toHaveLength(1);
    expect(losers[0]?.reason).toBeInstanceOf(ConflictException);
    expect((losers[0]?.reason as ConflictException).message).toBe(
      'This request has already been reviewed',
    );
    expect(notifier.events).toHaveLength(1);
  });
});
