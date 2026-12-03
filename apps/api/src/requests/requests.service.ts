import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../common/auth/auth-user.js';
import { Clock } from '../common/clock/clock.js';
import { buildPageMeta, type Paginated, toSkipTake } from '../common/pagination/pagination.js';
import { ReviewNotifier } from '../notifications/review-notifier.js';
import { canCreateRequest, canViewRequest, requestScopeFor } from './domain/request.permissions.js';
import { formatRequestCode, REQUEST_MESSAGES } from './domain/request.rules.js';
import { decideReview, type ReviewDecision, type ReviewError } from './domain/review.js';
import type { CreateRequestDto } from './dto/create-request.dto.js';
import type { ListRequestsQueryDto } from './dto/list-requests-query.dto.js';
import type { RequestResponseDto } from './dto/request-response.dto.js';
import { toRequestResponse } from './request.mapper.js';
import { RequestsRepository, type RequestWithUsers } from './requests.repository.js';

/**
 * Request workflow. Every method receives the authenticated actor and checks
 * permissions itself — controllers and guards are not the only line of defence.
 */
@Injectable()
export class RequestsService {
  private readonly logger = new Logger(RequestsService.name);

  constructor(
    private readonly repository: RequestsRepository,
    private readonly clock: Clock,
    private readonly notifier: ReviewNotifier,
  ) {}

  async list(actor: AuthUser, query: ListRequestsQueryDto): Promise<Paginated<RequestResponseDto>> {
    const filter = { ...requestScopeFor(actor), status: query.status, search: query.search };
    const { items, total } = await this.repository.findMany(
      filter,
      toSkipTake(query.page, query.pageSize),
      query.sort,
    );
    return {
      data: items.map(toRequestResponse),
      meta: buildPageMeta(query.page, query.pageSize, total),
    };
  }

  async getById(actor: AuthUser, id: number): Promise<RequestResponseDto> {
    return toRequestResponse(await this.findVisibleRequest(actor, id));
  }

  async create(actor: AuthUser, input: CreateRequestDto): Promise<RequestResponseDto> {
    if (!canCreateRequest(actor)) {
      throw new ForbiddenException('Only users can submit requests');
    }

    const created = await this.repository.create({
      title: input.title,
      description: input.description,
      createdById: actor.id,
    });
    this.logger.log(`${formatRequestCode(created.id)} created by user ${actor.id}`);
    return toRequestResponse(created);
  }

  approve(actor: AuthUser, id: number): Promise<RequestResponseDto> {
    return this.review(actor, id, 'APPROVE');
  }

  reject(actor: AuthUser, id: number, reason: string): Promise<RequestResponseDto> {
    return this.review(actor, id, 'REJECT', reason);
  }

  private async review(
    actor: AuthUser,
    id: number,
    decision: ReviewDecision,
    reason?: string,
  ): Promise<RequestResponseDto> {
    const request = await this.findVisibleRequest(actor, id);
    if (actor.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can review requests');
    }

    const result = decideReview(request.status, {
      decision,
      reason,
      reviewerId: actor.id,
      now: this.clock.now(),
    });
    if (!result.ok) {
      throw this.toReviewException(result.error, request);
    }

    // Conditional update: returns null if another admin reviewed it in the meantime
    const updated = await this.repository.applyReview(id, result.changes);
    if (!updated) {
      throw new ConflictException('This request has already been reviewed');
    }

    this.logger.log(`${formatRequestCode(id)} ${updated.status} by admin ${actor.id}`);
    await this.notifier.requestReviewed({
      requestId: updated.id,
      code: formatRequestCode(updated.id),
      title: updated.title,
      status: result.changes.status,
      rejectionReason: updated.rejectionReason,
      reviewedAt: result.changes.reviewedAt.toISOString(),
      reviewedBy: { id: actor.id, email: actor.email },
      createdBy: { id: updated.createdBy.id, email: updated.createdBy.email },
    });

    return toRequestResponse(updated);
  }

  /**
   * Returns 404 both when the request does not exist and when the actor may not see it,
   * so users cannot discover which ids belong to other people.
   */
  private async findVisibleRequest(actor: AuthUser, id: number): Promise<RequestWithUsers> {
    const request = await this.repository.findById(id);
    // CASE 4 — Security regression (training/module-07/4_case_security_regression_test.md)
    // 👉 ลองทำ (Case 4): ลบ "|| !canViewRequest(actor, request)" แล้วรัน test → SEC-AUTHZ-02 Fail
    if (!request || !canViewRequest(actor, request)) {
      throw new NotFoundException(`Request ${formatRequestCode(id)} was not found`);
    }
    return request;
  }

  private toReviewException(error: ReviewError, request: RequestWithUsers): Error {
    switch (error) {
      case 'NOT_PENDING':
        return new ConflictException(
          `This request has already been ${request.status.toLowerCase()} and cannot be reviewed again`,
        );
      case 'REASON_REQUIRED':
        return new BadRequestException({
          message: 'Validation failed',
          errors: { reason: REQUEST_MESSAGES.REJECTION_REASON_REQUIRED },
        });
      case 'REASON_TOO_LONG':
        return new BadRequestException({
          message: 'Validation failed',
          errors: { reason: REQUEST_MESSAGES.REJECTION_REASON_TOO_LONG },
        });
    }
  }
}
