import { CircleCheck, ShieldCheck, Zap } from 'lucide-react';
import type { Metadata } from 'next';
import { Brand } from '@/components/layout/brand';
import { LoginForm } from '@/features/auth/components/login-form';

export const metadata: Metadata = { title: 'Log in' };

const HIGHLIGHTS = [
  { icon: Zap, text: 'Submit a request in under a minute' },
  { icon: CircleCheck, text: 'Follow every approval as it happens' },
  { icon: ShieldCheck, text: 'Role-based access for users and admins' },
];

interface LoginPageProps {
  searchParams: Promise<{ next?: string; reason?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, reason } = await searchParams;

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* Hero — Gradient 4 */}
      <section className="relative overflow-hidden bg-brand-gradient-4 px-6 py-8 text-white sm:px-10 lg:flex lg:flex-col lg:justify-between lg:p-14">
        <span className="absolute -top-24 -right-24 size-80 rounded-full bg-brand-gradient-3 opacity-30 blur-3xl" aria-hidden="true" />
        <span className="absolute -bottom-32 -left-20 size-96 rounded-full bg-brand-coral opacity-20 blur-3xl" aria-hidden="true" />

        <Brand tone="light" className="relative" />

        <div className="relative mt-8 hidden max-w-md lg:block">
          <p className="text-sm font-semibold tracking-wider text-brand-pink uppercase">Request Management System</p>
          <h1 className="mt-3 text-4xl leading-tight font-bold">
            Requests in. Decisions out.{' '}
            <span className="bg-brand-gradient-1 bg-clip-text text-transparent">No chasing.</span>
          </h1>
          <ul className="mt-8 space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-white/85">
                <span className="flex size-9 items-center justify-center rounded-md bg-white/10">
                  <Icon className="size-4 text-brand-soft-pink" aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative mt-8 hidden text-xs text-white/60 lg:block">
          Training demo · Software Quality &amp; Security Fundamentals
        </p>
      </section>

      {/* Form */}
      <main className="flex items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 space-y-2">
            <h2 className="text-3xl font-bold tracking-tight text-brand-deep-burgundy">Welcome back</h2>
            <p className="text-ink-muted">Log in to submit and track your requests.</p>
          </div>
          <LoginForm next={next} sessionExpired={reason === 'session-expired'} />
        </div>
      </main>
    </div>
  );
}
