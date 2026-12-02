// Baseline E2E smoke test. The full workshop flow (Module 3) is:
// Login as User -> Create Request -> Logout -> Login as Admin -> Approve -> Verify Approved
import { expect, test } from '@playwright/test';

const PASSWORD = process.env.E2E_PASSWORD ?? 'Password123!';

test('a user can log in and see the dashboard', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('user@example.com');
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Welcome back');
});

test('a user cannot open admin pages', async ({ page }) => {
  await page.goto('/login?next=/admin');
  await page.getByLabel('Email').fill('user@example.com');
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto('/admin');
  await expect(page).toHaveURL(/\/403$/);
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
});
