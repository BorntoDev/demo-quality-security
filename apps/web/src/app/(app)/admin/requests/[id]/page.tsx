import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RequestDetailView } from '@/features/requests/components/request-detail-view';
import { parseRequestId } from '@/features/requests/parse-request-id';

export const metadata: Metadata = { title: 'Review request' };

interface AdminRequestDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminRequestDetailPage({ params }: AdminRequestDetailPageProps) {
  const id = parseRequestId((await params).id);
  if (id === null) {
    notFound();
  }

  return <RequestDetailView requestId={id} back={{ href: '/admin/requests', label: 'Manage requests' }} />;
}
