'use client';

import { PageHeader } from '@/components/ui/page-header';
import { useSessionUser } from '@/features/auth/session-context';
import { NewRequestButton, RecentRequests } from './recent-requests';
import { SummarySection, useDashboardSummary } from './summary-section';

export function UserDashboard() {
  const user = useSessionUser();
  const summary = useDashboardSummary();
  const firstName = user.name.split(' ')[0] ?? user.name;

  return (
    <>
      <PageHeader
        eyebrow="Dashboard"
        title={`Welcome back, ${firstName}`}
        description="Track your requests and see their approval status at a glance."
        actions={<NewRequestButton />}
      />
      <div className="space-y-6">
        <SummarySection query={summary} />
        <RecentRequests
          title="Recent requests"
          description="Your five most recent requests"
          params={{ pageSize: 5 }}
          detailHref={(id) => `/requests/${id}`}
          viewAll={{ href: '/requests', label: 'View all' }}
          emptyTitle="No requests yet"
          emptyDescription="Submit your first request — it only takes a minute."
          emptyAction={<NewRequestButton>Create your first request</NewRequestButton>}
        />
      </div>
    </>
  );
}
