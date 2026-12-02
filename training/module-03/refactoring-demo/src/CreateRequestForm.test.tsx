// Behaviour tests: written from the user's point of view (labels, roles, visible text).
// They run unchanged against BOTH versions — a refactoring must not break them.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CreateRequestForm as AfterForm } from './after/CreateRequestForm';
import { CreateRequestForm as BeforeForm } from './before/CreateRequestForm';

describe.each([
  ['before (boolean isValid)', BeforeForm],
  ['after (error object)', AfterForm],
])('CreateRequestForm — %s', (_version, CreateRequestForm) => {
  it('shows "Title is required" when the form is submitted without a title', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CreateRequestForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Description'), 'Needed for work');
    await user.click(screen.getByRole('button', { name: 'Submit request' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Title is required');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits the values when both fields are filled in', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CreateRequestForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Title'), 'New laptop');
    await user.type(screen.getByLabelText('Description'), 'Needed for work');
    await user.click(screen.getByRole('button', { name: 'Submit request' }));

    expect(onSubmit).toHaveBeenCalledWith({ title: 'New laptop', description: 'Needed for work' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
