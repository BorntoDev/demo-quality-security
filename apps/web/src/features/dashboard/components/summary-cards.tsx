import { Layers } from 'lucide-react';
import { Skeleton } from '@/components/ui/feedback';
import { cn } from '@/lib/cn';
import { STATUS_META } from '@/features/requests/status';
import type { DashboardSummary } from '@/features/requests/types';

interface SummaryCardsProps {
  summary: DashboardSummary;
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  const cards = [
    {
      key: 'total',
      label: summary.scope === 'all' ? 'All requests' : 'Total requests',
      value: summary.total,
      helper: summary.scope === 'all' ? 'Across all users' : 'Submitted by you',
      icon: Layers,
      tile: 'bg-brand-gradient-3 text-white',
    },
    { key: 'pending', ...statusCard('PENDING'), value: summary.pending, helper: 'Waiting for review' },
    { key: 'approved', ...statusCard('APPROVED'), value: summary.approved, helper: 'Ready to go' },
    { key: 'rejected', ...statusCard('REJECTED'), value: summary.rejected, helper: 'See the reason' },
  ];

  return (
    <ul aria-label="Request summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {cards.map(({ key, label, value, helper, icon: Icon, tile }) => (
        <li
          key={key}
          className={cn(
            'relative overflow-hidden rounded-lg border border-line bg-surface p-4 shadow-card sm:p-5',
            key === 'total' && 'border-brand-soft-pink',
          )}
        >
          {key === 'total' && (
            <span
              className="absolute -top-10 -right-10 size-32 rounded-full bg-brand-gradient-1 opacity-70"
              aria-hidden="true"
            />
          )}
          <div className="relative flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-ink-muted">{label}</p>
            <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-md sm:size-10', tile)}>
              <Icon className="size-5" aria-hidden="true" />
            </span>
          </div>
          <p className="relative mt-2 text-2xl font-bold tracking-tight text-brand-deep-burgundy sm:text-3xl">
            {value}
          </p>
          <p className="relative mt-1 text-xs text-ink-subtle">{helper}</p>
        </li>
      ))}
    </ul>
  );
}

function statusCard(status: keyof typeof STATUS_META) {
  const { label, icon, tileClassName } = STATUS_META[status];
  return { label, icon, tile: tileClassName };
}

export function SummaryCardsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-[124px] rounded-lg" />
      ))}
    </div>
  );
}
