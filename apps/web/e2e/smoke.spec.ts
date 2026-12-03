// CASE 7 — Playwright E2E: Login → หน้า Dashboard / 403 → Assertion กับระบบจริง (web :3000 + api :4000 ที่ Seed แล้ว)
// รัน: cd apps/web && npm run test:e2e   (ขั้นตอน: training/module-03/7_case_e2e_playwright.md)
//
// Baseline E2E smoke test. The full workshop flow (Module 3) is:
// Login as User -> Create Request -> Logout -> Login as Admin -> Approve -> Verify Approved
import { expect, test } from '@playwright/test';

// 👉 ลองทำ (Case 7): รันด้วย E2E_PASSWORD=wrong-password → Test 1 Fail ที่ toHaveURL(/\/dashboard$/) (ยังอยู่ /login) → รันใหม่แบบไม่ตั้งค่า → Pass
const PASSWORD = process.env.E2E_PASSWORD ?? 'Password123!';

test('a user can log in and see the dashboard', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('user@example.com');
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  // 👉 ลองทำ (Case 7): แก้เป็น 'Welcome back, Alex' (ชื่อ Admin) → Fail (toContainText) → คืนค่า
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
