'use client';

import { ListChecks } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { useSessionUser } from '@/features/auth/session-context';
import { STATUS_META } from '@/features/requests/status';
import type { DashboardSummary } from '@/features/requests/types';
import { RecentRequests } from './recent-requests';
import { SummarySection, useDashboardSummary } from './summary-section';

export function AdminDashboard() {
  const user = useSessionUser();
  const summary = useDashboardSummary();

  return (
    <>
      <PageHeader
        eyebrow="Admin overview"
        title={`Hello, ${user.name.split(' ')[0] ?? user.name}`}
        description="Every request across the organisation, and what is waiting for your decision."
        actions={
          <ButtonLink href="/admin/requests" icon={<ListChecks className="size-4" aria-hidden="true" />}>
            Manage requests
          </ButtonLink>
        }
      />
      <div className="space-y-6">
        <SummarySection query={summary} />
        <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
          <div className="lg:col-span-2">
            <RecentRequests
              title="Awaiting review"
              description="Oldest pending requests first"
              params={{ status: 'PENDING', sort: 'asc', pageSize: 5 }}
              detailHref={(id) => `/admin/requests/${id}`}
              viewAll={{ href: '/admin/requests', label: 'Open queue' }}
              emptyTitle="All caught up"
              emptyDescription="There are no pending requests right now."
              showRequester
            />
          </div>
          <DecisionBreakdown summary={summary.status === 'success' ? summary.data : null} />
        </div>
      </div>
    </>
  );
}

/** Share of requests per status — shown as a bar with a labelled legend (not colour alone). */
function DecisionBreakdown({ summary }: { summary: DashboardSummary | null }) {
  const decided = summary ? summary.approved + summary.rejected : 0;
  const approvalRate = summary && decided > 0 ? Math.round((summary.approved / decided) * 100) : null;

  const segments = summary
    ? ([
        { status: 'PENDING', value: summary.pending, bar: 'bg-pending-icon' },
        { status: 'APPROVED', value: summary.approved, bar: 'bg-approved-icon' },
        { status: 'REJECTED', value: summary.rejected, bar: 'bg-rejected-icon' },
      ] as const)
    : [];

  return (
    <Card aria-labelledby="breakdown-title">
      <CardHeader titleId="breakdown-title" title="Decision breakdown" description="Approval rate of reviewed requests" />
      <div className="space-y-5 p-5 sm:p-6">
        <p className="text-4xl font-bold tracking-tight text-brand-deep-burgundy">
          {approvalRate === null ? '—' : `${approvalRate}%`}
          <span className="ml-2 text-sm font-medium text-ink-muted">approved</span>
        </p>
        {summary && summary.total > 0 && (
          <div className="flex h-3 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
            {segments.map((segment) => (
              <span
                key={segment.status}
                className={segment.bar}
                style={{ width: `${(segment.value / summary.total) * 100}%` }}
              />
            ))}
          </div>
        )}
        <ul className="space-y-2 text-sm">
          {segments.map(({ status, value }) => {
            const { label, icon: Icon, iconClassName } = STATUS_META[status];
            return (
              <li key={status} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-ink-muted">
                  <Icon className={`size-4 ${iconClassName}`} aria-hidden="true" />
                  {label}
                </span>
                <span className="font-semibold text-ink">{value}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
