import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Brand } from './brand';

interface StatusPageProps {
  code: string;
  icon: LucideIcon;
  title: string;
  description: string;
  actions: ReactNode;
}

/** Full-page message used by 403 and 404. */
export function StatusPage({ code, icon: Icon, title, description, actions }: StatusPageProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="px-6 py-6 sm:px-10">
        <Brand />
      </header>
      <main className="flex flex-1 items-center justify-center px-6 pb-16">
        <div className="w-full max-w-lg text-center">
          <div className="relative mx-auto mb-8 flex size-28 items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-brand-gradient-1 opacity-80" aria-hidden="true" />
            <span className="relative flex size-20 items-center justify-center rounded-full bg-surface shadow-raised">
              <Icon className="size-9 text-brand-crimson" aria-hidden="true" />
            </span>
          </div>
          <p className="text-sm font-bold tracking-[0.3em] text-brand-burgundy">
            ERROR {code}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-brand-deep-burgundy">{title}</h1>
          <p className="mt-3 text-ink-muted">{description}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">{actions}</div>
        </div>
      </main>
    </div>
  );
}
