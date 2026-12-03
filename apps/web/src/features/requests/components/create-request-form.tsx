'use client';

import { Send } from 'lucide-react';
import { type FormEvent, useRef, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { TextAreaField, TextField } from '@/components/ui/form-field';
import { toApiError } from '@/lib/http';
import {
  hasErrors,
  REQUEST_LIMITS,
  type RequestFormErrors,
  type RequestFormValues,
  validateRequestForm,
} from '../validation';

type SubmitState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'success' }
  | { status: 'error'; message: string };

interface CreateRequestFormProps {
  /** Called with valid values only. Throw (e.g. an ApiError) to show an error. */
  onSubmit: (values: RequestFormValues) => Promise<void>;
  cancelHref?: string;
}

/**
 * Create Request form.
 * - Validates on submit; the API is not called while the form is invalid
 * - Field-level errors live in one object: { title?: string; description?: string }
 * - The submit button is disabled while submitting (no double submit)
 */
export function CreateRequestForm({ onSubmit, cancelHref }: CreateRequestFormProps) {
  const [values, setValues] = useState<RequestFormValues>({ title: '', description: '' });
  const [errors, setErrors] = useState<RequestFormErrors>({});
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });
  const titleRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const isBusy = submitState.status === 'submitting' || submitState.status === 'success';

  function updateField(field: keyof RequestFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors(({ [field]: _removed, ...rest }) => rest);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy) {
      return;
    }

    const validationErrors = validateRequestForm(values);
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) {
      (validationErrors.title ? titleRef : descriptionRef).current?.focus();
      return;
    }

    setSubmitState({ status: 'submitting' });
    try {
      await onSubmit(values);
      setSubmitState({ status: 'success' });
    } catch (error) {
      const apiError = toApiError(error);
      // Show the server's field errors next to the matching inputs
      setErrors({ title: apiError.fieldErrors.title, description: apiError.fieldErrors.description });
      setSubmitState({
        status: 'error',
        message: hasErrors(apiError.fieldErrors)
          ? 'Please fix the highlighted fields and try again.'
          : apiError.message, // 👉 ลองทำ (Case 3): แก้เป็น 'Error' → Test Error State Fail → แก้คืน
      });
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} aria-label="Create request" className="space-y-6">
      {submitState.status === 'error' && (
        <Alert tone="error" title="Your request was not submitted">
          {submitState.message}
        </Alert>
      )}

      <TextField
        ref={titleRef}
        id="request-title"
        name="title"
        label="Title"
        required
        placeholder="e.g. New laptop for development"
        value={values.title}
        onChange={(event) => updateField('title', event.target.value)}
        error={errors.title}
        hint={`${values.title.trim().length}/${REQUEST_LIMITS.TITLE_MAX_LENGTH} characters`}
        disabled={isBusy}
      />

      <TextAreaField
        ref={descriptionRef}
        id="request-description"
        name="description"
        label="Description"
        required
        rows={7}
        placeholder="What do you need, and why? Add any details that help the reviewer decide."
        value={values.description}
        onChange={(event) => updateField('description', event.target.value)}
        error={errors.description}
        hint={`${values.description.trim().length}/${REQUEST_LIMITS.DESCRIPTION_MAX_LENGTH} characters`}
        disabled={isBusy}
      />

      <div className="flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:justify-end">
        {cancelHref && (
          <ButtonLink href={cancelHref} variant="secondary">
            Cancel
          </ButtonLink>
        )}
        <Button
          type="submit"
          loading={submitState.status === 'submitting'}
          disabled={isBusy}
          icon={<Send className="size-4" aria-hidden="true" />}
        >
          {/* 👉 ลองทำ (Case 3): แก้ 'Submitting…' เป็น 'Sending…' → create-request-form.api.test.tsx Fail → แก้คืน */}
          {submitState.status === 'submitting'
            ? 'Submitting…'
            : submitState.status === 'success'
              ? 'Submitted'
              : 'Submit request'}
        </Button>
      </div>
    </form>
  );
}
