'use client';

import { RefreshCw } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

/** Shown when a page in the app crashes while rendering (unexpected errors only). */
export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <Alert
      tone="error"
      title="Something went wrong"
      action={
        <Button variant="secondary" size="sm" onClick={reset} icon={<RefreshCw className="size-4" aria-hidden="true" />}>
          Try again
        </Button>
      }
    >
      This page could not be displayed. Please try again.
    </Alert>
  );
}
