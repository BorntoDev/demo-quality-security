import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../common/auth/auth-user.js';
import { requestScopeFor } from '../requests/domain/request.permissions.js';
import { RequestsRepository } from '../requests/requests.repository.js';
import type { DashboardSummaryDto } from './dashboard.dto.js';

@Injectable()
export class DashboardService {
  constructor(private readonly requests: RequestsRepository) {}

  async getSummary(actor: AuthUser): Promise<DashboardSummaryDto> {
    const scope = requestScopeFor(actor);
    const counts = await this.requests.countByStatus(scope);

    return {
      scope: scope.createdById === undefined ? 'all' : 'own',
      total: counts.PENDING + counts.APPROVED + counts.REJECTED,
      pending: counts.PENDING,
      approved: counts.APPROVED,
      rejected: counts.REJECTED,
    };
  }
}
