import { ClipboardCheck } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Logo mark + product name. `tone="light"` for dark (gradient 4) backgrounds. */
export function Brand({ tone = 'dark', className }: { tone?: 'light' | 'dark'; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <span className="flex size-10 items-center justify-center rounded-md bg-brand-gradient-3 shadow-raised">
        <ClipboardCheck className="size-5 text-white" aria-hidden="true" />
      </span>
      <span className="leading-tight">
        <span className={cn('block text-base font-bold', tone === 'light' ? 'text-white' : 'text-brand-deep-burgundy')}>
          RMS
        </span>
        <span className={cn('block text-xs', tone === 'light' ? 'text-brand-soft-pink/80' : 'text-ink-subtle')}>
          Request Management
        </span>
      </span>
    </span>
  );
}
