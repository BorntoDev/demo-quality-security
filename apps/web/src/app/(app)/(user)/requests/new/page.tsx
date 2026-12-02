import type { Metadata } from 'next';
import { NewRequestView } from '@/features/requests/components/new-request-view';

export const metadata: Metadata = { title: 'New request' };

export default function NewRequestPage() {
  return <NewRequestView />;
}
