// Baseline component test: tests behaviour the user sees, not internal state.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CreateRequestForm } from './create-request-form';

describe('CreateRequestForm', () => {
  it('shows "Title is required" and does not submit when the title is empty', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CreateRequestForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/description/i), 'Needed for work');
    await user.click(screen.getByRole('button', { name: /submit request/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Title is required');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits the values when the form is valid', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<CreateRequestForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/title/i), 'New laptop');
    await user.type(screen.getByLabelText(/description/i), 'Needed for work');
    await user.click(screen.getByRole('button', { name: /submit request/i }));

    expect(onSubmit).toHaveBeenCalledWith({ title: 'New laptop', description: 'Needed for work' });
  });
});
