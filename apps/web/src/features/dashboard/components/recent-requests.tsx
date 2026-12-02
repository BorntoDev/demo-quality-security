'use client';

import { ArrowRight, Inbox, Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState, LoadingState, Skeleton } from '@/components/ui/feedback';
import { requestsApi } from '@/features/requests/api';
import { StatusBadge } from '@/features/requests/components/status-badge';
import type { RequestListParams } from '@/features/requests/types';
import { formatDate } from '@/lib/format';
import { useApiQuery } from '@/lib/use-api-query';

interface RecentRequestsProps {
  title: string;
  description: string;
  params: RequestListParams;
  detailHref: (id: number) => string;
  viewAll: { href: string; label: string };
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: ReactNode;
  /** Admin queue shows who asked. */
  showRequester?: boolean;
}

/** Compact list of requests for dashboards (recent requests / review queue). */
export function RecentRequests({
  title,
  description,
  params,
  detailHref,
  viewAll,
  emptyTitle,
  emptyDescription,
  emptyAction,
  showRequester = false,
}: RecentRequestsProps) {
  const query = useApiQuery(`recent:${JSON.stringify(params)}`, (signal) =>
    requestsApi.list(params, signal),
  );

  return (
    <Card aria-label={title}>
      <CardHeader
        title={title}
        description={description}
        action={
          <Link
            href={viewAll.href}
            className="inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-brand-crimson hover:text-primary-hover"
          >
            {viewAll.label}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        }
      />

      {query.status === 'loading' && (
        <LoadingState label={`Loading ${title.toLowerCase()}…`}>
          <div className="space-y-3 p-5 sm:p-6">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        </LoadingState>
      )}

      {query.status === 'error' && (
        <div className="p-5 sm:p-6">
          <Alert
            tone="error"
            action={
              <Button variant="secondary" size="sm" onClick={query.reload} icon={<RefreshCw className="size-4" aria-hidden="true" />}>
                Try again
              </Button>
            }
          >
            {query.error.message}
          </Alert>
        </div>
      )}

      {query.status === 'success' && query.data.data.length === 0 && (
        <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} action={emptyAction} />
      )}

      {query.status === 'success' && query.data.data.length > 0 && (
        <ul className="divide-y divide-line">
          {query.data.data.map((request) => (
            <li key={request.id}>
              <Link
                href={detailHref(request.id)}
                className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-primary-soft/60 sm:px-6"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{request.title}</p>
                  <p className="mt-0.5 truncate text-xs text-ink-subtle">
                    {request.code} · {formatDate(request.createdAt)}
                    {showRequester && ` · ${request.createdBy.name}`}
                  </p>
                </div>
                <StatusBadge status={request.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function NewRequestButton({ children = 'New request' }: { children?: ReactNode }) {
  return (
    <ButtonLink href="/requests/new" icon={<Plus className="size-4" aria-hidden="true" />}>
      {children}
    </ButtonLink>
  );
}
