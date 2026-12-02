// Baseline service test showing the mocking pattern used in Module 2:
// repository, clock and notifier are replaced through Nest's dependency injection.
import { ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../common/auth/auth-user.js';
import { Clock } from '../common/clock/clock.js';
import { ReviewNotifier } from '../notifications/review-notifier.js';
import { RequestsRepository, type RequestWithUsers } from './requests.repository.js';
import { RequestsService } from './requests.service.js';

const NOW = new Date('2026-12-02T10:00:00.000Z');
const admin: AuthUser = { id: 1, email: 'admin@example.com', name: 'Admin', role: 'ADMIN' };

function buildRequest(overrides: Partial<RequestWithUsers> = {}): RequestWithUsers {
  return {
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
    ...overrides,
  };
}

describe('RequestsService', () => {
  let service: RequestsService;
  const repository = { findById: vi.fn(), applyReview: vi.fn() };
  const notifier = { requestReviewed: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        RequestsService,
        { provide: RequestsRepository, useValue: repository },
        { provide: Clock, useValue: { now: () => NOW } },
        { provide: ReviewNotifier, useValue: notifier },
      ],
    }).compile();
    service = moduleRef.get(RequestsService);
  });

  it('approves a pending request using the injected clock', async () => {
    repository.findById.mockResolvedValue(buildRequest());
    repository.applyReview.mockResolvedValue(
      buildRequest({ status: 'APPROVED', reviewedById: 1, reviewedAt: NOW }),
    );

    const result = await service.approve(admin, 7);

    expect(result.status).toBe('APPROVED');
    expect(repository.applyReview).toHaveBeenCalledWith(7, {
      status: 'APPROVED',
      reviewedById: 1,
      reviewedAt: NOW,
      rejectionReason: null,
    });
    expect(notifier.requestReviewed).toHaveBeenCalledOnce();
  });

  it('rejects a second review with 409 Conflict', async () => {
    repository.findById.mockResolvedValue(buildRequest({ status: 'APPROVED' }));

    await expect(service.approve(admin, 7)).rejects.toBeInstanceOf(ConflictException);
    expect(repository.applyReview).not.toHaveBeenCalled();
  });
});
