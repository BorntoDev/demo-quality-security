import { CircleExclamationPoint } from 'lucide-react';
import { type ComponentProps, type ReactNode, useId } from 'react';
import { cn } from '@/lib/cn';

const controlClasses =
  'block w-full rounded-sm border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:outline-none focus-visible:outline-none focus:ring-4 disabled:bg-canvas';

const stateClasses = (hasError: boolean) =>
  hasError
    ? 'border-rejected-fg focus:border-rejected-fg focus:ring-rejected-bg'
    : 'border-line-strong hover:border-brand-pink focus:border-brand-crimson focus:ring-primary-soft';

interface FieldShellProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
}

/**
 * Label + control + hint + error.
 * The error has role="alert" and is linked with aria-describedby, so screen readers
 * announce it and tests can find it with getByRole('alert').
 */
function FieldShell({ id, label, required, error, hint, children }: FieldShellProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
        {required && (
          <span className="ml-0.5 text-brand-crimson" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-ink-subtle">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="flex items-center gap-1.5 text-sm font-medium text-rejected-fg"
        >
          <CircleExclamationPoint className="size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

function describedBy(id: string, error?: string, hint?: ReactNode): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

interface TextFieldProps extends Omit<ComponentProps<'input'>, 'required'> {
  label: string;
  /** Marks the field as required for users and assistive tech (validation is done in code). */
  required?: boolean;
  error?: string;
  hint?: ReactNode;
}

export function TextField({ id, label, required, error, hint, className, ...rest }: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <FieldShell id={inputId} label={label} required={required} error={error} hint={hint}>
      <input
        id={inputId}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(inputId, error, hint)}
        className={cn(controlClasses, 'h-11', stateClasses(Boolean(error)), className)}
        {...rest}
      />
    </FieldShell>
  );
}

interface TextAreaFieldProps extends Omit<ComponentProps<'textarea'>, 'required'> {
  label: string;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
}

export function TextAreaField({
  id,
  label,
  required,
  error,
  hint,
  className,
  rows = 5,
  ...rest
}: TextAreaFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <FieldShell id={inputId} label={label} required={required} error={error} hint={hint}>
      <textarea
        id={inputId}
        rows={rows}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(inputId, error, hint)}
        className={cn(controlClasses, 'resize-y py-3 leading-relaxed', stateClasses(Boolean(error)), className)}
        {...rest}
      />
    </FieldShell>
  );
}
