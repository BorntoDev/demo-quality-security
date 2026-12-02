import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpClient } from '../common/http/http-client.js';
import type { EnvironmentVariables } from '../config/env.validation.js';

export interface RequestReviewedEvent {
  requestId: number;
  code: string;
  title: string;
  status: 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
  reviewedAt: string;
  reviewedBy: { id: number; email: string };
  createdBy: { id: number; email: string };
}

/**
 * Sends a `request.reviewed` event to REVIEW_WEBHOOK_URL (if configured),
 * e.g. to notify a chat channel. A failing webhook never fails the review itself.
 */
@Injectable()
export class ReviewNotifier {
  private readonly logger = new Logger(ReviewNotifier.name);

  constructor(
    private readonly http: HttpClient,
    private readonly config: ConfigService<EnvironmentVariables, true>,
  ) {}

  async requestReviewed(event: RequestReviewedEvent): Promise<void> {
    const url = this.config.get('REVIEW_WEBHOOK_URL', { infer: true });
    if (!url) {
      return;
    }

    try {
      const result = await this.http.postJson(url, { type: 'request.reviewed', data: event });
      if (!result.ok) {
        this.logger.warn(`Webhook for ${event.code} returned HTTP ${result.status}`);
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Webhook for ${event.code} failed: ${reason}`);
    }
  }
}
