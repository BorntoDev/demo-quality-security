import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { RequestListView } from '@/features/requests/components/request-list-view';

export const metadata: Metadata = { title: 'Manage requests' };

export default function ManageRequestsPage() {
  return (
    <>
      <PageHeader
        title="Manage requests"
        description="Every request from every user. Open a pending request to approve or reject it."
      />
      <RequestListView mode="admin" />
    </>
  );
}
