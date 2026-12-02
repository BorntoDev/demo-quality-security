import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RequestDetailView } from '@/features/requests/components/request-detail-view';
import { parseRequestId } from '@/features/requests/parse-request-id';

export const metadata: Metadata = { title: 'Request detail' };

interface RequestDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}

export default async function RequestDetailPage({ params, searchParams }: RequestDetailPageProps) {
  const id = parseRequestId((await params).id);
  if (id === null) {
    notFound();
  }
  const { created } = await searchParams;

  return (
    <RequestDetailView
      requestId={id}
      back={{ href: '/requests', label: 'My requests' }}
      justCreated={created === '1'}
    />
  );
}
