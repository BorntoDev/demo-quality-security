// AFTER refactoring: one error object with a message per field.
//
// - The rules live in one pure function (validate) that is easy to unit test
// - The JSX only renders what validate() returned
// - New rules only change validate()
// The same behaviour tests pass for both versions (see CreateRequestForm.test.tsx).
// The real application uses this approach: apps/web/src/features/requests/components/create-request-form.tsx
import { type FormEvent, useState } from 'react';

export interface RequestFormValues {
  title: string;
  description: string;
}

export type RequestFormErrors = Partial<Record<keyof RequestFormValues, string>>;

export function validate(values: RequestFormValues): RequestFormErrors {
  const errors: RequestFormErrors = {};
  if (values.title.trim() === '') errors.title = 'Title is required';
  if (values.description.trim() === '') errors.description = 'Description is required';
  return errors;
}

interface Props {
  onSubmit: (values: RequestFormValues) => void;
}

export function CreateRequestForm({ onSubmit }: Props) {
  const [values, setValues] = useState<RequestFormValues>({ title: '', description: '' });
  const [errors, setErrors] = useState<RequestFormErrors>({});

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      onSubmit(values);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} aria-label="Create request">
      <label htmlFor="title">Title</label>
      <input
        id="title"
        aria-invalid={errors.title ? true : undefined}
        aria-describedby={errors.title ? 'title-error' : undefined}
        value={values.title}
        onChange={(event) => setValues({ ...values, title: event.target.value })}
      />
      {errors.title && (
        <p id="title-error" role="alert">
          {errors.title}
        </p>
      )}

      <label htmlFor="description">Description</label>
      <textarea
        id="description"
        aria-invalid={errors.description ? true : undefined}
        aria-describedby={errors.description ? 'description-error' : undefined}
        value={values.description}
        onChange={(event) => setValues({ ...values, description: event.target.value })}
      />
      {errors.description && (
        <p id="description-error" role="alert">
          {errors.description}
        </p>
      )}

      <button type="submit">Submit request</button>
    </form>
  );
}
