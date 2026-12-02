import { Plus } from 'lucide-react';
import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { RequestListView } from '@/features/requests/components/request-list-view';

export const metadata: Metadata = { title: 'My requests' };

export default function MyRequestsPage() {
  return (
    <>
      <PageHeader
        title="My requests"
        description="Search, filter and follow the status of everything you have submitted."
        actions={
          <ButtonLink href="/requests/new" icon={<Plus className="size-4" aria-hidden="true" />}>
            New request
          </ButtonLink>
        }
      />
      <RequestListView mode="user" />
    </>
  );
}
