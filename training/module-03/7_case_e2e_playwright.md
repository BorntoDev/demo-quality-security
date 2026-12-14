# Case 7 — Playwright E2E (Next.js) · หัวข้อ 3.4

| | |
|---|---|
| **ทดสอบอะไร** | ระบบจริงทั้งเส้น (Browser → Web :3000 → API :4000 → PostgreSQL): User Login แล้วเห็น Dashboard `Welcome back, …` · User เปิด `/admin` ไม่ได้ → ไป `/403` "Access denied" · User ส่งฟอร์มคำร้องใหม่ (POST) แล้วเห็นหน้าคำร้องที่บันทึกแล้ว · User ค้นหาคำร้องใน My requests แล้วเปิดดู (GET) — รันทั้ง Desktop Chrome และ Mobile viewport (Pixel 7) |
| **ไฟล์ Test** | `apps/web/e2e/smoke.spec.ts` (Config: `apps/web/playwright.config.ts`) |
| **รัน** | `cd apps/web && npm run test:e2e` |

## เตรียมระบบ (ครั้งแรก)

```bash
# ที่ root ของ Repository: Web :3000 + API :4000 + DB แล้ว Seed ข้อมูล Demo
docker compose up -d --build && docker compose run --rm api-tools npm run db:seed
cd apps/web && npx playwright install chromium
```

บัญชี Demo: `user@example.com`, `admin@example.com` — Password = `SEED_DEMO_PASSWORD` ใน `.env` (Test อ่านจาก `E2E_PASSWORD`, ค่า Default ตรงกับ `.env.example`) · เปลี่ยน URL ได้ด้วย `E2E_BASE_URL`

Test ส่งฟอร์มบันทึกคำร้องลง Database จริงทุกครั้งที่รัน (ชื่อ `E2E request <เวลา>`) จึงเห็นคำร้องเหล่านี้เพิ่มใน My requests ของ `user@example.com`

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รัน `npm run test:e2e`, รัน `npm run test:e2e:ui` | **Pass** — `8 passed` (4 tests × chromium + mobile) |
| 2 | รันด้วย Password ผิด: `E2E_PASSWORD=wrong-password npx playwright test --project=chromium -g "log in"` | **Fail** — `expect(page).toHaveURL(expected) failed` · `Expected pattern: /\/dashboard$/` · `Received string: "http://localhost:3000/login"` |
| 3 | รันแบบไม่ตั้ง `E2E_PASSWORD` | **Pass** |
| 4 | **แก้ Test**: แก้ `toContainText('Welcome back')` เป็น `'Welcome back, Alex'` (ชื่อของ Admin) | **Fail** — `Expected substring: "Welcome back, Alex"` · `Received string: "Welcome back, Uma"` |
| 5 | คืนค่า | **Pass** |
| 6 | เปิดรายงานดูภาพ / Trace ของ Test ที่ Fail: `npx playwright show-report` | เห็น Screenshot `test-failed-1.png` และ Trace |

**สิ่งที่ได้เรียนรู้:** Test ที่ดีต้อง Fail เมื่อ Flow ผิด — ข้อ 2 พิสูจน์ว่า `toHaveURL(/\/dashboard$/)` จับ Login ที่ไม่สำเร็จได้ (เทียบกับ Case 8 ที่ Assertion หลวมจน Pass ทั้งที่ Login ไม่สำเร็จ) · ใช้ Locator ตาม Role / Label (`getByLabel('Email')`, `getByRole('button', { name: 'Log in' })`)

## เฉลย / คืนค่า

- `smoke.spec.ts` ต้นฉบับคือเฉลย — `git diff -- apps/web` ต้องว่าง
- Workshop ต่อยอด (ทำเอง): Login as User → Create Request → Logout → Login as Admin → Approve → Verify Approved — เขียนเป็นไฟล์ใหม่ใน `apps/web/e2e/`

## Troubleshooting

| อาการ | แก้ |
|---|---|
| `Executable doesn't exist at …chrome-headless-shell` | `npx playwright install chromium` |
| `toHaveURL` Fail ทุกครั้ง แม้ Password ถูก | ยังไม่ได้ Seed หรือ `E2E_PASSWORD` ไม่ตรงกับ `SEED_DEMO_PASSWORD` |
| `net::ERR_CONNECTION_REFUSED` | ระบบยังไม่รัน — `docker compose ps` |

---
ผลด้านบนใช้ Playwright 1.65 กับระบบที่ Seed แล้ว · ก่อนหน้า: [Case 6](6_case_flutter_mock_service_async.md) · ถัดไป: [Case 8](8_case_e2e_flutter_integration_test.md)
