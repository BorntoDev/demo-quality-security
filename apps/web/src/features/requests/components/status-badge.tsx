import { cn } from '@/lib/cn';
import { STATUS_META } from '../status';
import type { RequestStatus } from '../types';

/** Status = icon + text + colour (never colour alone). */
export function StatusBadge({ status, className }: { status: RequestStatus; className?: string }) {
  const { label, icon: Icon, badgeClassName } = STATUS_META[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold',
        badgeClassName,
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}
