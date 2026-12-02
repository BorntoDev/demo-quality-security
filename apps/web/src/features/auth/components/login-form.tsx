'use client';

import { LogIn } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type FormEvent, useRef, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/form-field';
import { toApiError } from '@/lib/http';
import { authApi } from '../api';
import { safeRedirectPath } from '../route-access';
import { type LoginErrors, type LoginValues, validateLogin } from '../validation';

const DEMO_ACCOUNTS = [
  { email: 'user@example.com', role: 'User' },
  { email: 'user2@example.com', role: 'User 2' },
  { email: 'admin@example.com', role: 'Admin' },
];

interface LoginFormProps {
  /** Page to open after login (validated by safeRedirectPath). */
  next?: string;
  sessionExpired?: boolean;
}

export function LoginForm({ next, sessionExpired = false }: LoginFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<LoginValues>({ email: '', password: '' });
  const [errors, setErrors] = useState<LoginErrors>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success'>('idle');
  const [formError, setFormError] = useState<string | null>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  function update(field: keyof LoginValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== 'idle') {
      return;
    }

    const validationErrors = validateLogin(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setStatus('submitting');
    setFormError(null);
    try {
      const { user } = await authApi.login({ email: values.email.trim(), password: values.password });
      setStatus('success');
      router.replace(safeRedirectPath(next, user.role));
      router.refresh();
    } catch (error) {
      const apiError = toApiError(error);
      setFormError(apiError.status === 400 ? 'Enter a valid email and password.' : apiError.message);
      setStatus('idle');
    }
  }

  return (
    <div className="space-y-6">
      {sessionExpired && !formError && (
        <Alert tone="info">Your session has expired. Please log in again.</Alert>
      )}
      {formError && (
        <Alert tone="error" title="Login failed">
          {formError}
        </Alert>
      )}

      <form noValidate onSubmit={handleSubmit} aria-label="Login" className="space-y-5">
        <TextField
          id="email"
          name="email"
          type="email"
          label="Email"
          autoComplete="username"
          required
          placeholder="you@example.com"
          value={values.email}
          onChange={(event) => update('email', event.target.value)}
          error={errors.email}
        />
        <TextField
          ref={passwordRef}
          id="password"
          name="password"
          type="password"
          label="Password"
          autoComplete="current-password"
          required
          value={values.password}
          onChange={(event) => update('password', event.target.value)}
          error={errors.password}
        />
        <Button
          type="submit"
          size="lg"
          className="w-full"
          loading={status === 'submitting'}
          disabled={status !== 'idle'}
          icon={<LogIn className="size-4" aria-hidden="true" />}
        >
          {status === 'idle' ? 'Log in' : 'Logging in…'}
        </Button>
      </form>

      <section aria-labelledby="demo-accounts-title" className="rounded-md border border-dashed border-line-strong bg-canvas p-4">
        <h2 id="demo-accounts-title" className="text-xs font-semibold tracking-wide text-ink-subtle uppercase">
          Demo accounts · local training only
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account.email}>
              <button
                type="button"
                onClick={() => {
                  update('email', account.email);
                  passwordRef.current?.focus();
                }}
                className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-brand-pink hover:bg-primary-soft hover:text-brand-burgundy"
              >
                {account.role}: {account.email}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-ink-subtle">
          The password is <code className="font-mono">SEED_DEMO_PASSWORD</code> from your <code className="font-mono">.env</code>.
        </p>
      </section>
    </div>
  );
}
