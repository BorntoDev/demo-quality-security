// CASE 3 — Module 4: review a small diff (training/module-04/3_case_code_review_small_diff.md)
// Security regression test: a user must not open another user's request.
// The API answers 404 (not 403) so nobody can discover which ids exist.
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../common/auth/auth-user.js';
import { Clock } from '../common/clock/clock.js';
import { ReviewNotifier } from '../notifications/review-notifier.js';
import { RequestsRepository, type RequestWithUsers } from './requests.repository.js';
import { RequestsService } from './requests.service.js';

const owner: AuthUser = { id: 2, email: 'user@example.com', name: 'User', role: 'USER' };
const otherUser: AuthUser = { id: 3, email: 'user2@example.com', name: 'User 2', role: 'USER' };
const admin: AuthUser = { id: 1, email: 'admin@example.com', name: 'Admin', role: 'ADMIN' };

const ownersRequest: RequestWithUsers = {
  id: 7,
  title: 'New laptop',
  description: 'Old one is slow',
  status: 'PENDING',
  createdById: owner.id,
  reviewedById: null,
  rejectionReason: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  reviewedAt: null,
  createdBy: { id: owner.id, name: 'User', email: 'user@example.com' },
  reviewedBy: null,
};

describe('RequestsService.getById — who may see a request', () => {
  let service: RequestsService;
  const repository = { findById: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    repository.findById.mockResolvedValue(ownersRequest);
    const moduleRef = await Test.createTestingModule({
      providers: [
        RequestsService,
        { provide: RequestsRepository, useValue: repository },
        { provide: Clock, useValue: { now: () => new Date() } },
        { provide: ReviewNotifier, useValue: { requestReviewed: vi.fn() } },
      ],
    }).compile();
    service = moduleRef.get(RequestsService);
  });

  it('returns the request to its owner and to admins', async () => {
    await expect(service.getById(owner, 7)).resolves.toMatchObject({ code: 'REQ-0007' });
    await expect(service.getById(admin, 7)).resolves.toMatchObject({ code: 'REQ-0007' });
  });

  // 👉 ลองทำ (Case 3): ใช้ diff ใน training/module-04/cases/case3-get-by-id.patch แล้วรันไฟล์นี้
  //    → test นี้ Fail เพราะ getById() ไม่ผ่าน findVisibleRequest() อีกต่อไป
  it("hides another user's request with 404 Not Found", async () => {
    await expect(service.getById(otherUser, 7)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns 404 when the request does not exist', async () => {
    repository.findById.mockResolvedValue(null);
    await expect(service.getById(owner, 99)).rejects.toBeInstanceOf(NotFoundException);
  });
});
