import { CircleCheck, CircleX, FileText, Hourglass } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import type { RequestItem } from '../types';

interface Step {
  title: string;
  detail: string;
  icon: typeof FileText;
  tone: 'done' | 'current' | 'approved' | 'rejected' | 'upcoming';
}

function buildSteps(request: RequestItem): Step[] {
  const submitted: Step = {
    title: 'Submitted',
    detail: `${formatDateTime(request.createdAt)} by ${request.createdBy.name}`,
    icon: FileText,
    tone: 'done',
  };

  if (request.status === 'PENDING') {
    return [
      submitted,
      { title: 'Awaiting review', detail: 'An admin will approve or reject it.', icon: Hourglass, tone: 'current' },
      { title: 'Decision', detail: 'Not decided yet', icon: CircleCheck, tone: 'upcoming' },
    ];
  }

  const reviewer = request.reviewedBy?.name ?? 'an admin';
  const when = request.reviewedAt ? formatDateTime(request.reviewedAt) : '';
  return [
    submitted,
    { title: 'Reviewed', detail: `Reviewed by ${reviewer}`, icon: Hourglass, tone: 'done' },
    request.status === 'APPROVED'
      ? { title: 'Approved', detail: when, icon: CircleCheck, tone: 'approved' }
      : { title: 'Rejected', detail: when, icon: CircleX, tone: 'rejected' },
  ];
}

const toneClasses: Record<Step['tone'], string> = {
  done: 'bg-selected text-brand-burgundy',
  current: 'bg-pending-bg text-pending-icon ring-4 ring-pending-bg/60',
  approved: 'bg-approved-bg text-approved-icon',
  rejected: 'bg-rejected-bg text-rejected-icon',
  upcoming: 'bg-canvas text-ink-subtle border border-dashed border-line-strong',
};

export function StatusTimeline({ request }: { request: RequestItem }) {
  const steps = buildSteps(request);
  return (
    <ol aria-label="Request progress" className="space-y-0">
      {steps.map((step, index) => (
        <li key={step.title} className="relative flex gap-3 pb-6 last:pb-0">
          {index < steps.length - 1 && (
            <span className="absolute top-9 left-[17px] h-[calc(100%-2.25rem)] w-px bg-line" aria-hidden="true" />
          )}
          <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full', toneClasses[step.tone])}>
            <step.icon className="size-4" aria-hidden="true" />
          </span>
          <div className="pt-1">
            <p className={cn('text-sm font-semibold', step.tone === 'upcoming' ? 'text-ink-subtle' : 'text-ink')}>
              {step.title}
            </p>
            {step.detail && <p className="text-sm text-ink-muted">{step.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
