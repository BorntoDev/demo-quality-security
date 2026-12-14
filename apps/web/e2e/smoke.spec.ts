// CASE 7 — Playwright E2E: Login → หน้า Dashboard / 403 / ส่งฟอร์มคำร้อง / ค้นหาและเปิดคำร้อง → Assertion กับระบบจริง (web :3000 + api :4000 ที่ Seed แล้ว)
// รัน: cd apps/web && npm run test:e2e   (ขั้นตอน: training/module-03/7_case_e2e_playwright.md)
//
// Baseline E2E smoke test. The full workshop flow (Module 3) is:
// Login as User -> Create Request -> Logout -> Login as Admin -> Approve -> Verify Approved
import { expect, type Page, test } from '@playwright/test';

// ลองทำ (Case 7): รันด้วย E2E_PASSWORD=wrong-password → Test 1 Fail ที่ toHaveURL(/\/dashboard$/) (ยังอยู่ /login) → รันใหม่แบบไม่ตั้งค่า → Pass
const PASSWORD = process.env.E2E_PASSWORD ?? 'Password123!';

test('a user can log in and see the dashboard', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('user@example.com');
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  // ลองทำ (Case 7): แก้เป็น 'Welcome back, Alex' (ชื่อ Admin) → Fail (toContainText) → คืนค่า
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

// 2 Test ด้านล่างอ่านและเขียนข้อมูลผ่าน API จริง: Browser → Web /api (BFF) → API :4000 → PostgreSQL
async function logInAsUser(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email').fill('user@example.com');
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test('a user can submit the request form and the request is saved', async ({ page }) => {
  await logInAsUser(page);
  // ข้อมูลถูกบันทึกลง Database จริงทุกรอบ จึงใส่เวลาในชื่อให้ไม่ซ้ำกัน
  const title = `E2E request ${Date.now()}`;

  await page.goto('/requests/new');
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Description').fill('Created by the Playwright smoke test.');
  await page.getByRole('button', { name: 'Submit request' }).click();

  // POST /api/requests สำเร็จ → ไปหน้าคำร้องใหม่ ซึ่งโหลดข้อมูลกลับมาด้วย GET /api/requests/:id
  await expect(page).toHaveURL(/\/requests\/\d+\?created=1$/);
  await expect(page.getByText('Request submitted')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  await expect(page.getByText('Pending', { exact: true }).first()).toBeVisible();
});

test('a user can find a request in My requests and open it', async ({ page }) => {
  await logInAsUser(page);
  await page.goto('/requests');

  // GET /api/requests?search=… → ตารางแสดงคำร้องจาก Database (คำร้องนี้มาจาก db:seed)
  await page.getByLabel('Search requests').fill('New laptop for development');
  await page.getByRole('link', { name: 'New laptop for development', exact: true }).click();

  // GET /api/requests/:id → หน้ารายละเอียดของคำร้องที่เลือก
  await expect(page).toHaveURL(/\/requests\/\d+$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('New laptop for development');
});
