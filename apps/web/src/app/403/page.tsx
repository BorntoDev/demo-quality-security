import { ShieldX } from 'lucide-react';
import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/button';
import { StatusPage } from '@/components/layout/status-page';

export const metadata: Metadata = { title: 'Access denied' };

export default function ForbiddenPage() {
  return (
    <StatusPage
      code="403"
      icon={ShieldX}
      title="Access denied"
      description="You don't have permission to view this page. If you think this is a mistake, ask an administrator."
      actions={
        <>
          <ButtonLink href="/">Go to my dashboard</ButtonLink>
          <ButtonLink href="/login" variant="secondary">
            Log in as someone else
          </ButtonLink>
        </>
      }
    />
  );
}
