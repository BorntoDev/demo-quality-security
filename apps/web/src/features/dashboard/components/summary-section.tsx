'use client';

import { RefreshCw } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/feedback';
import { requestsApi } from '@/features/requests/api';
import type { DashboardSummary } from '@/features/requests/types';
import { type QueryResult, useApiQuery } from '@/lib/use-api-query';
import { SummaryCards, SummaryCardsSkeleton } from './summary-cards';

/** GET /dashboard/summary — counts are scoped by the API (own for users, all for admins). */
export function useDashboardSummary(): QueryResult<DashboardSummary> {
  return useApiQuery('dashboard-summary', (signal) => requestsApi.summary(signal));
}

/** Summary cards with loading and error states. */
export function SummarySection({ query }: { query: QueryResult<DashboardSummary> }) {
  if (query.status === 'loading') {
    return (
      <LoadingState label="Loading summary…">
        <SummaryCardsSkeleton />
      </LoadingState>
    );
  }
  if (query.status === 'error') {
    return (
      <Alert
        tone="error"
        title="Could not load the summary"
        action={
          <Button variant="secondary" size="sm" onClick={query.reload} icon={<RefreshCw className="size-4" aria-hidden="true" />}>
            Try again
          </Button>
        }
      >
        {query.error.message}
      </Alert>
    );
  }
  return <SummaryCards summary={query.data} />;
}
