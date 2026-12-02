import { Compass } from 'lucide-react';
import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/button';
import { StatusPage } from '@/components/layout/status-page';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <StatusPage
      code="404"
      icon={Compass}
      title="Page not found"
      description="The page you are looking for doesn't exist or has been moved."
      actions={<ButtonLink href="/">Back to dashboard</ButtonLink>}
    />
  );
}
