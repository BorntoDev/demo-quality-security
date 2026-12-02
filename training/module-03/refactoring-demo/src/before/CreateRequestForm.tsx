// BEFORE refactoring: validation is tracked with a single boolean (`isValid`).
//
// Problems this version has (discuss in class):
// - One boolean for the whole form: which field is wrong is re-computed in the JSX
// - The "is this field empty?" rule is written in three places (submit + two error checks)
// - Adding a new rule (e.g. max length) means touching every one of those places
import { type FormEvent, useState } from 'react';

export interface RequestFormValues {
  title: string;
  description: string;
}

interface Props {
  onSubmit: (values: RequestFormValues) => void;
}

export function CreateRequestForm({ onSubmit }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isValid, setIsValid] = useState(true);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const valid = title.trim() !== '' && description.trim() !== '';
    setIsValid(valid);
    if (valid) {
      onSubmit({ title, description });
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} aria-label="Create request">
      <label htmlFor="title">Title</label>
      <input
        id="title"
        className={!isValid && title.trim() === '' ? 'input error' : 'input'}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      {!isValid && title.trim() === '' && (
        <p className="error-text" role="alert">
          Title is required
        </p>
      )}

      <label htmlFor="description">Description</label>
      <textarea
        id="description"
        className={!isValid && description.trim() === '' ? 'input error' : 'input'}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      {!isValid && description.trim() === '' && (
        <p className="error-text" role="alert">
          Description is required
        </p>
      )}

      <button type="submit">Submit request</button>
    </form>
  );
}
