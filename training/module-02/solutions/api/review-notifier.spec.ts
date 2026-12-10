// CASE 2 — NestJS Testing Module (training/module-02/2_case_nestjs_testing_module.md)
// Copy to: apps/api/src/notifications/review-notifier.spec.ts
//
// ReviewNotifier has two dependencies, and each one is replaced differently:
//   ConfigService → Stub  (returns REVIEW_WEBHOOK_URL — the "environment variable")
//   HttpClient    → Mock  (vi.fn() — the test verifies what would have been sent)
// No real webhook is called and no .env file is read.
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CommonModule } from '../common/common.module.js';
import { HttpClient } from '../common/http/http-client.js';
import { ReviewNotifier, type RequestReviewedEvent } from './review-notifier.js';

const WEBHOOK_URL = 'https://hooks.example.test/rms-reviews';

const event: RequestReviewedEvent = {
  requestId: 7,
  code: 'REQ-0007',
  title: 'New laptop',
  status: 'APPROVED',
  rejectionReason: null,
  reviewedAt: '2026-12-02T10:00:00.000Z',
  reviewedBy: { id: 1, email: 'admin@example.com' },
  createdBy: { id: 2, email: 'user@example.com' },
};

/** Stub: answers config.get('REVIEW_WEBHOOK_URL') with whatever the test wants. */
function configStub(webhookUrl: string | undefined) {
  return { get: vi.fn().mockReturnValue(webhookUrl) };
}

describe('ReviewNotifier', () => {
  const http = { postJson: vi.fn() }; // Mock HttpClient

  async function createNotifier(webhookUrl: string | undefined): Promise<ReviewNotifier> {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReviewNotifier,
        { provide: HttpClient, useValue: http },
        { provide: ConfigService, useValue: configStub(webhookUrl) },
      ],
    }).compile();
    return moduleRef.get(ReviewNotifier);
  }

  beforeEach(() => {
    vi.resetAllMocks();
    // Keep the test output clean; the spy also lets us assert on the warning text.
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not call the webhook when REVIEW_WEBHOOK_URL is not set', async () => {
    const notifier = await createNotifier(undefined);

    await notifier.requestReviewed(event);

    expect(http.postJson).not.toHaveBeenCalled();
  });

  it('posts a request.reviewed event to the configured URL', async () => {
    http.postJson.mockResolvedValue({ ok: true, status: 204 });
    const notifier = await createNotifier(WEBHOOK_URL);

    await notifier.requestReviewed(event);

    expect(http.postJson).toHaveBeenCalledExactlyOnceWith(WEBHOOK_URL, {
      type: 'request.reviewed',
      data: event,
    });
  });

  it('logs a warning but does not fail the review when the webhook answers 500', async () => {
    http.postJson.mockResolvedValue({ ok: false, status: 500 });
    const notifier = await createNotifier(WEBHOOK_URL);

    await expect(notifier.requestReviewed(event)).resolves.toBeUndefined();
    expect(Logger.prototype.warn).toHaveBeenCalledWith('Webhook for REQ-0007 returned HTTP 500');
  });

  it('logs a warning but does not fail the review when the network call throws', async () => {
    http.postJson.mockRejectedValue(new Error('connect ECONNREFUSED'));
    const notifier = await createNotifier(WEBHOOK_URL);

    await expect(notifier.requestReviewed(event)).resolves.toBeUndefined();
    expect(Logger.prototype.warn).toHaveBeenCalledWith(
      'Webhook for REQ-0007 failed: connect ECONNREFUSED',
    );
  });

  it('can also start from the real module and override only the HTTP client (overrideProvider)', async () => {
    http.postJson.mockResolvedValue({ ok: true, status: 204 });
    // CommonModule binds HttpClient → FetchHttpClient (real network). overrideProvider swaps it.
    const moduleRef = await Test.createTestingModule({
      imports: [CommonModule],
      providers: [ReviewNotifier, { provide: ConfigService, useValue: configStub(WEBHOOK_URL) }],
    })
      .overrideProvider(HttpClient)
      .useValue(http)
      .compile();

    await moduleRef.get(ReviewNotifier).requestReviewed(event);

    expect(http.postJson).toHaveBeenCalledOnce();
  });
});
