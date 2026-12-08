# Case 4 — Security Regression Test: ทำ Access Check พัง → Test Fail → แก้ → ผ่าน

**ทดสอบ / ทำอะไร** — รัน Security Regression Suite ของ API (33 Tests ใน `apps/api/test/security/`) ที่ Boot NestJS จริง
(Guard → Pipe → Service → PostgreSQL) แล้วทำให้การตรวจสิทธิ์พังโดยตั้งใจ เพื่อดูว่า Test จับได้ — Job `api:security-regression` (Case 5)
ออกแบบให้รัน Suite นี้ใน GitLab CI (ยังไม่ได้ทดสอบบน GitLab จริง)

**ไฟล์**

- `apps/api/src/requests/requests.service.ts` — `findVisibleRequest()` (มีคอมเมนต์ `CASE 4` / `ลองทำ (Case 4)`)
- `apps/api/test/security/access-control.e2e-spec.ts` — `[SEC-AUTHZ-02]` (มี `ลองทำ (Case 4)` ที่ `.expect(404)`)
- `apps/api/test/security/README.md` — รายการ ID ทั้งหมด (SEC-AUTHN / AUTHZ / WF / INPUT / INFO) และวิธีเพิ่ม Test ใหม่

**รัน** — ใช้ PostgreSQL ชั่วคราวบน Docker (Private Network) **ไม่แตะฐานข้อมูลของห้องเรียน**:

```bash
training/module-07/scripts/run-security-regression.sh                      # npm ci + smoke + security (37 tests)
TESTS=test/security training/module-07/scripts/run-security-regression.sh  # เฉพาะ security suite (33 tests)
# หรือถ้ามีฐานข้อมูลที่ migrate + seed แล้วใน DATABASE_URL:  cd apps/api && npm run test:security
```

## Status Code จริงของ RMS (ตรวจจาก Source ก่อนเขียน Test)

| กรณี | Status | มาจาก |
|---|---|---|
| ไม่ได้ Login / Token ปลอม / หมดอายุ | 401 | `JwtAuthGuard` |
| USER เรียก `/approve`, ADMIN สร้างคำร้อง | 403 | `RolesGuard` (ทำงานก่อน Service) |
| เปิดคำร้องของ User อื่น | **404** (เหมือน ID ที่ไม่มี) | `RequestsService.findVisibleRequest()` |
| Review คำร้องที่ Review แล้ว | 409 | `decideReview()` + `UPDATE … WHERE status = 'PENDING'` |
| Input ผิด / Mass Assignment / Body > 50kb | 400 / 400 / 413 | `ValidationPipe`, `ParseIdPipe`, body limit |

## ลองทำ

1. รัน `TESTS=test/security …/run-security-regression.sh` → **Pass**: `Tests  33 passed (33)`, `==> exit code 0`
2. ใน `requests.service.ts` ทำตาม `ลองทำ (Case 4)`: ลบ `|| !canViewRequest(actor, request)` (เหลือ `if (!request) {`)
3. รันใหม่ → **Fail** (exit 1):

   ```text
   FAIL  … [SEC-AUTHZ-02] a user cannot read another user's request (IDOR -> 404, not 403) …
   Error: expected 404 "Not Found", got 200 "OK"
         Tests  1 failed | 32 passed (33)
   ```

   บน `training/m07` Unit Test (`npm test`, 7 Tests) ไม่จับกรณีนี้ — Unit Test ของ `canViewRequest()` ยังผ่าน เพราะฟังก์ชันไม่ได้เปลี่ยน แค่ไม่ถูกเรียก
   (บน branch รวม `training/modules-4-7-8` Module 4 เพิ่ม `requests.service.visibility.spec.ts` ซึ่งจับได้ด้วย: Unit `1 failed | 9 passed`)
4. คืนค่า (`git checkout -- apps/api/src/requests/requests.service.ts`) → รันใหม่ → **Pass**
5. ลองสมมติ Status ผิด: ใน `access-control.e2e-spec.ts` เปลี่ยน `.expect(404)` ตามคอมเมนต์ `ลองทำ` เป็น `.expect(403)` → รัน → **Fail**:
   `Error: expected 403 "Forbidden", got 404 "Not Found"` — RMS ตั้งใจตอบ 404 เพื่อไม่บอกว่า ID นั้นมีอยู่จริง → คืนค่า
6. (ลองต่อ) Patch แบบ MR จริง: `git apply training/module-07/workshop/patches/mr-a-request-detail-shortcut.patch`
   (`getById()` ข้าม `findVisibleRequest()` — บน `training/m07` Lint, Typecheck, Unit Test ยังผ่าน) → `SEC-AUTHZ-02` Fail แบบเดียวกัน → `git apply -R …`

## ผลที่ควรเห็น

| ขั้น | ผล (รันจริงใน Cloud Sandbox 2026-12-03) |
|---|---|
| 1 / 4 | 33 passed, exit 0 (ทั้ง Suite รวม smoke: 37 passed) |
| 3 | 1 failed: `expected 404 "Not Found", got 200 "OK"`, exit 1 |
| 5 | 1 failed: `expected 403 "Forbidden", got 404 "Not Found"`, exit 1 |

## เฉลย / คืนค่า

- คืนค่าทุกขั้น: `git checkout -- apps/api/src/requests/requests.service.ts apps/api/test/security/access-control.e2e-spec.ts`
  (หรือ `git apply -R <patch>`)
- ทำไม Test นี้จับได้แต่ Unit Test ไม่ได้: เดิมยังไม่มี Test ระดับ API (Guard → Service → DB) — Suite นี้ Assert พฤติกรรมด้าน Security
  โดยตรง และ Assert ผลกระทบด้วย (เช่น หลังได้ 403 คำร้องต้องยังเป็น `PENDING`)
- Test แบบ Concurrent ของ `[SEC-WF-01]` เป็น Probabilistic จึงมี Test แบบ Deterministic คู่กัน (เรียก `applyReview()` ซ้ำ → ต้องได้ `null`)
- ถ้าต้องการเชื่อมช่องโหว่จาก Module 6 ภายหลัง ให้เพิ่มไฟล์ใหม่ `apps/api/test/security/m06-<name>.e2e-spec.ts` ด้วย ID `[M06-<NN>]`
  (ดู `apps/api/test/security/README.md`) — Test ต้องผ่านกับ Base App และ Fail กับเวอร์ชันที่มีช่องโหว่
