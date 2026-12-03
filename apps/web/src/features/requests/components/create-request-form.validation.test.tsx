// CASE 1 — Form Validation (Next.js): Title / Description required, whitespace-only, valid submit
// รัน: cd apps/web && npx vitest run create-request-form.validation   (ขั้นตอน: training/module-03/1_case_web_form_validation.md)
import { beforeEach, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CreateRequestForm } from './create-request-form';

const mockOnSubmit = vi.fn();

beforeEach(() => {
  mockOnSubmit.mockReset();
});

// Test 1: Empty Title
test('shows "Title is required" when title is empty', async () => {
  // Arrange
  const user = userEvent.setup();
  render(<CreateRequestForm onSubmit={mockOnSubmit} />);

  // Act
  await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Needed for work');
  await user.click(screen.getByRole('button', { name: 'Submit request' }));

  // Assert
  // 👉 ลองทำ (Case 1): แก้ข้อความเป็น 'Title is required!' → Fail (Unable to find an element with the text) → คืนค่า → Pass
  expect(screen.getByText('Title is required')).toBeInTheDocument();
  expect(screen.queryByText('Description is required')).not.toBeInTheDocument();
});

// Test 2: Empty Description
test('shows "Description is required" when description is empty', async () => {
  // Arrange
  const user = userEvent.setup();
  render(<CreateRequestForm onSubmit={mockOnSubmit} />);

  // Act
  await user.type(screen.getByRole('textbox', { name: 'Title' }), 'New laptop');
  await user.click(screen.getByRole('button', { name: 'Submit request' }));

  // Assert
  expect(screen.getByText('Description is required')).toBeInTheDocument();
  expect(screen.queryByText('Title is required')).not.toBeInTheDocument();
});

// Test 3: Whitespace Input + Invalid Form
test('does not call onSubmit when form is invalid', async () => {
  // Arrange
  const user = userEvent.setup();
  render(<CreateRequestForm onSubmit={mockOnSubmit} />);

  // Act: Title มีเฉพาะ Space
  await user.type(screen.getByRole('textbox', { name: 'Title' }), '   ');
  await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Needed for work');
  await user.click(screen.getByRole('button', { name: 'Submit request' }));

  // Assert
  // 👉 ลองทำ (Case 1): ลบ .trim() ของ title ใน ../validation.ts → Test นี้ Fail → ใส่ .trim() คืน → Pass
  expect(screen.getByText('Title is required')).toBeInTheDocument();
  expect(mockOnSubmit).not.toHaveBeenCalled();
});

// Test 4: Valid Form
test('calls onSubmit with form data when form is valid', async () => {
  // Arrange
  const user = userEvent.setup();
  mockOnSubmit.mockResolvedValue(undefined);
  render(<CreateRequestForm onSubmit={mockOnSubmit} />);

  // Act
  await user.type(screen.getByRole('textbox', { name: 'Title' }), 'New laptop');
  await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Needed for work');
  await user.click(screen.getByRole('button', { name: 'Submit request' }));

  // Assert
  // 👉 ลองทำ (Case 1): เปลี่ยน 1 เป็น 2 → Fail (expected "vi.fn()" to be called 2 times, but got 1 times) → คืนค่า
  expect(mockOnSubmit).toHaveBeenCalledTimes(1);
  expect(mockOnSubmit).toHaveBeenCalledWith({
    title: 'New laptop',
    description: 'Needed for work',
  });
});
