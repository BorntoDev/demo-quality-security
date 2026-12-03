// CASE 3 — Mock API & Async (Next.js): Loading (Submitting… + disabled), Success, Error จาก ApiError, ไม่ Submit ซ้ำ
// รัน: cd apps/web && npx vitest run create-request-form.api   (ขั้นตอน: training/module-03/3_case_web_mock_api_async.md)
// onSubmit เป็น Mock (vi.fn) — Test กำหนดเองว่าจะ Resolve / Reject เมื่อไร
import { beforeEach, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ApiError } from '@/lib/http';
import { CreateRequestForm } from './create-request-form';

const mockOnSubmit = vi.fn();

beforeEach(() => {
  mockOnSubmit.mockReset();
});

// Deferred Promise: ให้ Test เป็นผู้กำหนดจังหวะ Resolve / Reject เอง
function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole('textbox', { name: 'Title' }), 'New laptop');
  await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Needed for work');
}

// 1) Loading State
test('disables Submit button while submitting', async () => {
  // Arrange
  const user = userEvent.setup();
  const deferred = createDeferred<void>();
  mockOnSubmit.mockReturnValue(deferred.promise);
  render(<CreateRequestForm onSubmit={mockOnSubmit} />);
  await fillValidForm(user);

  // Act
  await user.click(screen.getByRole('button', { name: 'Submit request' }));

  // Assert: Promise ยัง Pending จึงอยู่ใน Loading State
  // 👉 ลองทำ (Case 3): พิมพ์ 'Submitting...' (จุด 3 ตัว แทน …) → Fail (Unable to find an accessible element with the role "button" and name "Submitting...") → คืนค่า
  // 👉 ลองทำ (Case 3): ใน ./create-request-form.tsx แก้ข้อความ 'Submitting…' เป็น 'Sending…' → Test นี้ Fail → แก้คืน → Pass
  expect(screen.getByRole('button', { name: 'Submitting…' })).toBeDisabled();
  expect(screen.getByRole('textbox', { name: 'Title' })).toBeDisabled();

  // Resolve Promise ให้ Async Operation จบก่อนจบ Test
  deferred.resolve();
  expect(await screen.findByRole('button', { name: 'Submitted' })).toBeDisabled();
});

// 2) Success State
test('shows Submitted when onSubmit succeeds', async () => {
  // Arrange
  const user = userEvent.setup();
  mockOnSubmit.mockResolvedValue(undefined);
  render(<CreateRequestForm onSubmit={mockOnSubmit} />);
  await fillValidForm(user);

  // Act
  await user.click(screen.getByRole('button', { name: 'Submit request' }));

  // Assert
  expect(await screen.findByRole('button', { name: 'Submitted' })).toBeDisabled();
  expect(mockOnSubmit).toHaveBeenCalledWith({
    title: 'New laptop',
    description: 'Needed for work',
  });
});

// 3) Error State
test('shows error message when onSubmit fails', async () => {
  // Arrange
  const user = userEvent.setup();
  mockOnSubmit.mockRejectedValue(
    new ApiError('Something went wrong on our side. Please try again.', 500)
  );
  render(<CreateRequestForm onSubmit={mockOnSubmit} />);
  await fillValidForm(user);

  // Act
  await user.click(screen.getByRole('button', { name: 'Submit request' }));

  // Assert
  // 👉 ลองทำ (Case 3): แก้ข้อความใน mockRejectedValue ด้านบนเป็น 'Server down' → Fail (toHaveTextContent) → คืนค่า
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Something went wrong on our side. Please try again.'
  );
  expect(screen.getByRole('button', { name: 'Submit request' })).toBeEnabled();
});

// 4) Duplicate Submit
test('calls onSubmit only once when Submit is clicked repeatedly', async () => {
  // Arrange
  const user = userEvent.setup();
  const deferred = createDeferred<void>();
  mockOnSubmit.mockReturnValue(deferred.promise);
  render(<CreateRequestForm onSubmit={mockOnSubmit} />);
  await fillValidForm(user);
  const submitButton = screen.getByRole('button', { name: 'Submit request' });

  // Act: กดซ้ำระหว่าง Loading
  await user.click(submitButton);
  await user.click(submitButton);

  // Assert
  // 👉 ลองทำ (Case 3): เปลี่ยน 1 เป็น 2 → Fail (to be called 2 times, but got 1 times) = ปุ่ม Disabled กันการกดซ้ำได้จริง → คืนค่า
  expect(mockOnSubmit).toHaveBeenCalledTimes(1);

  deferred.resolve();
  expect(await screen.findByRole('button', { name: 'Submitted' })).toBeDisabled();
});

// 5) Supplementary — Retry หลัง Error
test('allows retry after onSubmit fails', async () => {
  // Arrange
  const user = userEvent.setup();
  mockOnSubmit
    .mockRejectedValueOnce(new ApiError('Something went wrong on our side. Please try again.', 500))
    .mockResolvedValueOnce(undefined);
  render(<CreateRequestForm onSubmit={mockOnSubmit} />);
  await fillValidForm(user);
  const submitButton = screen.getByRole('button', { name: 'Submit request' });

  // Act: Submit ครั้งแรก (Error) แล้ว Retry
  await user.click(submitButton);
  await screen.findByRole('alert');
  await user.click(submitButton);

  // Assert
  expect(await screen.findByRole('button', { name: 'Submitted' })).toBeDisabled();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(mockOnSubmit).toHaveBeenCalledTimes(2);
});
