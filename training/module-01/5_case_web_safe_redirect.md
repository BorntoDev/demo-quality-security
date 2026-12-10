# Case 5 — กัน Open Redirect `safeRedirectPath()` (Next.js) · หัวข้อ 1.3 (Security boundary)

| | |
|---|---|
| **ทดสอบอะไร** | หลัง Login ระบบพาไปหน้า `?next=` — **Happy**: `/requests/7`, `/requests?page=2&status=PENDING`, `/requests/7#history` (USER), `/admin/requests` (ADMIN) → คืนค่าเดิม · **Edge**: `null` / `undefined` / `''` → หน้า Home ของ Role (`/dashboard`, `/admin`) · `/login`, `/403` → ไม่ส่งกลับหน้า Public · **Error (โจมตี / ผิด Role)**: `https://evil.example`, `//evil.example`, `/\evil.example`, `javascript:alert(1)`, `requests/7` → `/dashboard` · USER ไป `/admin*` ไม่ได้ · ADMIN ไปหน้า USER ไม่ได้ · `requiredRoleFor('/administrator')` ต้องเป็น `null` |
| **ไฟล์ Test** | สร้างเอง: `apps/web/src/features/auth/route-access.workshop.test.ts` (Copy จาก `training/module-01/starters/web/src/features/auth/`) |
| **โค้ดที่ถูกทดสอบ** | `apps/web/src/features/auth/route-access.ts` (เรียกจาก `login-form.tsx` → `router.replace(safeRedirectPath(next, user.role))`) |
| **รัน** | `cd apps/web && npx vitest run features/auth/route-access` (รันทั้ง Baseline `route-access.test.ts` และไฟล์ของเรา) |

> Open redirect = เว็บเราพาผู้ใช้ไปเว็บอื่นตามค่าที่ผู้โจมตีใส่ในลิงก์ (`https://rms.example/login?next=https://evil.example`) — ผู้ใช้เห็นโดเมนเราจึงเชื่อ ใช้หลอก Phishing ได้ (เนื้อหา Security เต็มอยู่ใน Module 6)

```bash
cp training/module-01/starters/web/src/features/auth/route-access.workshop.test.ts apps/web/src/features/auth/
cd apps/web
```

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รัน `npx vitest run route-access.workshop` (Starter: Happy 1 + Error 1) | **Pass** — `Tests  2 passed \| 6 todo (8)` |
| 2 | เปลี่ยน `it.todo` ทุกข้อเป็น Test จริง (ใช้ `it.each` กับรายการ Input โจมตี) แล้วรัน `npx vitest run features/auth/route-access` | **Pass** — เฉลยได้ `Tests  35 passed (35)` (Baseline 5 + ของเรา 30) |
| 3 | **แก้ App**: ลบ `\|\| next.startsWith('//')` ออกจากเงื่อนไขแรกของ `safeRedirectPath` แล้วรัน | **Fail** 2 tests — Baseline `falls back to the home page for //evil.example` + ของเรา `blocks //evil.example and falls back to /dashboard` — `Expected: "/dashboard"` / `Received: "//evil.example"` · `Tests  2 failed \| 33 passed (35)` |
| 4 | คืนค่าข้อ 3 แล้วรัน | **Pass** 35/35 |
| 5 | **แก้ App**: ลบ `\|\| next.includes('\\')` แล้วรัน | **Fail** 2 tests — `falls back to the home page for /\evil.example` (Baseline) + `blocks /\evil.example and falls back to /dashboard` — `Received: "/\evil.example"` · `Tests  2 failed \| 33 passed (35)` |
| 6 | คืนค่าข้อ 5 แล้วรัน | **Pass** 35/35 |
| 7 | **แก้ App**: แก้ `if (isPublicPath(pathname) \|\| !canAccessPath(role, pathname)) {` เป็น `if (!canAccessPath(role, pathname)) {` แล้วรัน | **Fail** 3 tests — `does not send a logged-in user back to the public page /login`, `... /403`, `... /login?next=/requests` — `Expected: "/dashboard"` / `Received: "/login"` · `Tests  3 failed \| 32 passed (35)` — Baseline ผ่านหมด |
| 8 | คืนค่าข้อ 7 แล้วรัน | **Pass** 35/35 |
| 9 | (เสริม — บั๊กที่ยังหลุด) เพิ่ม `'/\t/evil.example',` ในรายการ `it.each` ของ Error case แล้วรัน `npx vitest run route-access.workshop` | **Fail** 1 test — `AssertionError: expected '/\t/evil.example' to be '/dashboard'` · `Tests  1 failed \| 30 passed (31)` — โค้ดปัจจุบันคืนค่านี้กลับไปตรง ๆ (ดูหัวข้อถัดไป) → ลบแถวนั้นออก |

Output จริงของข้อ 3:

```text
 ❯ src/features/auth/route-access.test.ts (5 tests | 1 failed) 13ms
     × falls back to the home page for //evil.example 5ms
 ❯ src/features/auth/route-access.workshop.test.ts (30 tests | 1 failed) 16ms
       × blocks //evil.example and falls back to /dashboard 5ms

 FAIL  src/features/auth/route-access.test.ts > safeRedirectPath > falls back to the home page for //evil.example
AssertionError: expected '//evil.example' to be '/dashboard' // Object.is equality

Expected: "/dashboard"
Received: "//evil.example"

 Test Files  2 failed (2)
      Tests  2 failed | 33 passed (35)
```

## สิ่งที่ Unit Test นี้ยังไม่จับ (ใช้ตอน Discussion)

Test ตรวจ "String ที่ฟังก์ชันคืน" แต่ Browser เป็นคนตีความ URL จริง ระหว่างเตรียมเอกสารพบว่า:

| Input `next` | `safeRedirectPath(next, 'USER')` | `new URL(next, 'http://localhost:3000').href` (Node 24) |
|---|---|---|
| `/\t/evil.example` (มี Tab) | `"/\t/evil.example"` — ผ่านทุกเงื่อนไข | `http://evil.example/` |
| `/\n/evil.example` (มี Newline) | `"/\n/evil.example"` | `http://evil.example/` |
| `/requests/../admin` | `"/requests/../admin"` | `http://localhost:3000/admin` (โดเมนเดิม — `proxy.ts` จะส่งไป `/403`) |

- ตัวแยก URL ตามมาตรฐาน WHATWG ลบ Tab/Newline ทิ้ง ทำให้ `/\t/evil.example` กลายเป็น `//evil.example` (ไปโดเมนอื่น) — **ยังไม่ได้ยืนยันใน Browser จริง** ว่า `router.replace()` ของ Next.js จะพาไป `evil.example` หรือไม่ (ต้องทดสอบด้วย E2E / Module 6–7); ผู้ส่งค่าแบบนี้ได้คือ `?next=/%09/evil.example`
- ประเด็นสอน: Unit Test จับได้เฉพาะ Input ที่ **เรานึกถึง** · ความหมายของ String ขึ้นกับ "คนที่อ่านมัน" (Browser) ซึ่งอยู่นอก Unit · ทางแก้ที่เป็นไปได้ (ไม่ได้แก้ใน Module นี้): Parse ด้วย `new URL(next, origin)` แล้วตรวจว่า `origin` ตรงกับเว็บเรา ก่อนใช้ `pathname + search + hash`

**สิ่งที่ได้เรียนรู้:** Security rule ต้องมี Test ฝั่ง "ต้องปฏิเสธ" มากกว่าฝั่ง "ต้องยอมรับ" — แต่ละแถวใน `it.each` คือรูปแบบโจมตี 1 แบบ ชื่อ Test จึงบอกเลยว่ารูปแบบไหนหลุด (ข้อ 3, 5) · Baseline มีแค่ 4 Input โจมตี และไม่มีกรณีหน้า Public (ข้อ 7 หลุด) · Test ที่ Fail ตั้งแต่เขียนครั้งแรก (ข้อ 9) ไม่ได้แปลว่า Test ผิด — อาจเป็นบั๊กจริงที่เพิ่งเจอ

## เฉลย / คืนค่า

- เฉลย: `training/module-01/solutions/web/src/features/auth/route-access.workshop.test.ts` (30 tests — ไม่รวมแถวข้อ 9)
- ตรวจว่าคืนค่าครบ: `git diff -- apps/web` ต้องว่าง (หรือ `git checkout -- apps/web/src/features/auth/route-access.ts`)
- ลบไฟล์ที่สร้างเอง (ถ้าไม่เก็บ): `rm apps/web/src/features/auth/route-access.workshop.test.ts`

---
ผลด้านบนใช้ Vitest 4.1.12, Node 24.21 · ก่อนหน้า: [Case 4](4_case_web_request_form_validation.md) · ถัดไป: [Case 6](6_case_flutter_request_rules.md)
