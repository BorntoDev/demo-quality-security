import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  eyebrow?: ReactNode;
}

export function PageHeader({ title, description, actions, back, eyebrow }: PageHeaderProps) {
  return (
    <header className="mb-6 space-y-3 sm:mb-8">
      {back && (
        <Link
          href={back.href}
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-ink-muted hover:text-brand-crimson"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          {eyebrow && <div className="text-sm font-medium text-ink-subtle">{eyebrow}</div>}
          <h1 className="text-2xl font-bold tracking-tight text-brand-deep-burgundy sm:text-3xl">
            {title}
          </h1>
          {description && <p className="max-w-2xl text-sm text-ink-muted sm:text-base">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}
