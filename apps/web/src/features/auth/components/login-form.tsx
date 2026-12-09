'use client';

import { LogIn } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/form-field';
import { toApiError } from '@/lib/http';
import { authApi } from '../api';
import { safeRedirectPath } from '../route-access';
import { type LoginErrors, type LoginValues, validateLogin } from '../validation';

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

      {/* CASE 2 — DAST (training/module-07/2_case_dast_zap_baseline.md): ZAP submits this form and the password ends up in the URL. */}
      {/* ลองทำ (Case 2): <form> ยังไม่มี method="post" — เพิ่มให้ แล้ว Build Web ใหม่และสแกนอีกครั้ง */}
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
    </div>
  );
}
