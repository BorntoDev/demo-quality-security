import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { parseRequestCode, RequestStatus } from './domain/request.rules.js';
import type { ReviewChanges } from './domain/review.js';
import type { SortOrder } from './dto/list-requests-query.dto.js';

const userSummarySelect = { id: true, name: true, email: true } as const;

const requestInclude = {
  createdBy: { select: userSummarySelect },
  reviewedBy: { select: userSummarySelect },
} satisfies Prisma.RequestInclude;

/** A request row together with the creator / reviewer summaries. */
export type RequestWithUsers = Prisma.RequestGetPayload<{ include: typeof requestInclude }>;

export interface RequestListFilter {
  createdById?: number;
  status?: RequestStatus;
  search?: string;
}

export interface NewRequest {
  title: string;
  description: string;
  createdById: number;
}

export type StatusCounts = Record<RequestStatus, number>;

/** All database access for requests. Services never call Prisma directly. */
@Injectable()
export class RequestsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(
    filter: RequestListFilter,
    page: { skip: number; take: number },
    sort: SortOrder,
  ): Promise<{ items: RequestWithUsers[]; total: number }> {
    const where = this.buildWhere(filter);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.request.findMany({
        where,
        include: requestInclude,
        orderBy: [{ createdAt: sort }, { id: sort }],
        skip: page.skip,
        take: page.take,
      }),
      this.prisma.request.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: number): Promise<RequestWithUsers | null> {
    return this.prisma.request.findUnique({ where: { id }, include: requestInclude });
  }

  create(data: NewRequest): Promise<RequestWithUsers> {
    return this.prisma.request.create({ data, include: requestInclude });
  }

  /**
   * Applies a review only if the request is still PENDING, in a single UPDATE … WHERE.
   * Two admins clicking at the same time cannot both succeed: the second gets null.
   */
  async applyReview(id: number, changes: ReviewChanges): Promise<RequestWithUsers | null> {
    const { count } = await this.prisma.request.updateMany({
      where: { id, status: RequestStatus.PENDING },
      data: changes,
    });
    return count === 0 ? null : this.findById(id);
  }

  async countByStatus(filter: { createdById?: number }): Promise<StatusCounts> {
    const groups = await this.prisma.request.groupBy({
      by: ['status'],
      where: filter,
      _count: { _all: true },
    });

    const counts: StatusCounts = { PENDING: 0, APPROVED: 0, REJECTED: 0 };
    for (const group of groups) {
      counts[group.status] = group._count._all;
    }
    return counts;
  }

  private buildWhere(filter: RequestListFilter): Prisma.RequestWhereInput {
    const where: Prisma.RequestWhereInput = {
      createdById: filter.createdById,
      status: filter.status,
    };

    if (filter.search) {
      const idFromCode = parseRequestCode(filter.search);
      where.OR = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
        ...(idFromCode ? [{ id: idFromCode }] : []),
      ];
    }

    return where;
  }
}
