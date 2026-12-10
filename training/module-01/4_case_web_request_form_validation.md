# Case 4 — Form Validation Boundaries `validateRequestForm()` (Next.js) · หัวข้อ 1.2–1.3

| | |
|---|---|
| **ทดสอบอะไร** | **Happy**: Title + Description ปกติ → `{}` · **Edge**: Title **150** ตัวพอดี (และ 150 + Space รอบ ๆ), Description **2000** ตัวพอดี, Title 1 ตัว → ผ่าน · **Error**: Title **151** → `Title must be at most 150 characters` · Description **2001** → `Description must be at most 2000 characters` · Tab/ขึ้นบรรทัดใหม่อย่างเดียว = ว่าง · ผิด 2 Field พร้อมกัน → ได้ Error 2 ข้อ · `validateRejectionReason`: 500 ผ่าน / 501 ไม่ผ่าน |
| **ไฟล์ Test** | สร้างเอง: `apps/web/src/features/requests/validation.workshop.test.ts` (Copy จาก `training/module-01/starters/web/src/features/requests/`) |
| **โค้ดที่ถูกทดสอบ** | `apps/web/src/features/requests/validation.ts` (กฎ + ข้อความเดียวกับ API `request.rules.ts`) |
| **รัน** | `cd apps/web && npx vitest run features/requests/validation` (รันทั้ง Baseline `validation.test.ts` และไฟล์ของเรา) |

> ครั้งแรกต้องติดตั้งก่อน: `cd apps/web && npm ci` · Module 3 [Case 1](../module-03/1_case_web_form_validation.md) ทดสอบกฎเดียวกันผ่าน UI (React Testing Library) — Case นี้ทดสอบที่ Pure function ตรง ๆ เร็วกว่าและครอบคลุมขอบเขตได้มากกว่า

```bash
cp training/module-01/starters/web/src/features/requests/validation.workshop.test.ts apps/web/src/features/requests/
cd apps/web
```

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รัน `npx vitest run validation.workshop` (Starter: Happy 1 + Edge 1) | **Pass** — `Tests  2 passed \| 7 todo (9)` |
| 2 | เปลี่ยน `it.todo` ทุกข้อเป็น Test จริง แล้วรัน `npx vitest run features/requests/validation` | **Pass** — เฉลยได้ `Tests  17 passed (17)` (Baseline 4 + ของเรา 13) |
| 3 | **แก้ App**: ใน `validation.ts` แก้ `} else if (title.length > REQUEST_LIMITS.TITLE_MAX_LENGTH) {` เป็น `>=` แล้วรัน | **Fail** 2 tests — `accepts a title of exactly 150 characters` และ `measures the title after trimming (150 chars + spaces is valid)` — `AssertionError: expected { Object (title) } to deeply equal {}` · `Tests  2 failed \| 15 passed (17)` — Baseline ผ่านหมด |
| 4 | คืนค่าข้อ 3 แล้วรัน | **Pass** 17/17 |
| 5 | **แก้ App**: แก้ `const description = values.description.trim();` เป็น `values.description` แล้วรัน | **Fail** 1 test — `treats tabs and new lines as empty, like spaces` — ได้ `{ title: 'Title is required' }` ขาด `description` · `Tests  1 failed \| 16 passed (17)` — Baseline มี Whitespace test แค่ Title จึงไม่จับ |
| 6 | ใส่ `.trim()` คืน แล้วรัน | **Pass** 17/17 |
| 7 | **แก้ App**: แก้ `REJECTION_REASON_MAX_LENGTH: 500,` เป็น `5000,` แล้วรัน | **Fail** 1 test — `rejects 501 characters with the "too long" message` — `Expected: "Rejection reason must be at most 500 characters"` / `Received: "Rejection reason must be at most 5000 characters"` · `Tests  1 failed \| 16 passed (17)` |
| 8 | คืนเป็น `500` แล้วรัน | **Pass** 17/17 |

Output จริงของข้อ 3:

```text
 ❯ src/features/requests/validation.workshop.test.ts (13 tests | 2 failed) 19ms
       × accepts a title of exactly 150 characters 8ms
       × measures the title after trimming (150 chars + spaces is valid) 1ms

 FAIL  src/features/requests/validation.workshop.test.ts > validateRequestForm > edge case > accepts a title of exactly 150 characters
AssertionError: expected { Object (title) } to deeply equal {}

- Expected
+ Received

- {}
+ {
+   "title": "Title must be at most 150 characters",
+ }

 Test Files  1 failed | 1 passed (2)
      Tests  2 failed | 15 passed (17)
```

Output จริงของข้อ 7:

```text
 FAIL  src/features/requests/validation.workshop.test.ts > validateRejectionReason > rejects 501 characters with the "too long" message
AssertionError: expected 'Rejection reason must be at most 5000…' to be 'Rejection reason must be at most 500 …' // Object.is equality

Expected: "Rejection reason must be at most 500 characters"
Received: "Rejection reason must be at most 5000 characters"
```

**สิ่งที่ได้เรียนรู้:** ข้อ 3 และ 5 Baseline ผ่านหมด — ขอบ 150 และ Whitespace ของ Description ไม่เคยถูกทดสอบ · ข้อ 7 มีแค่ 1 Test ที่จับได้ และจับได้เพราะค่าคาดหวัง **เขียนตรง ๆ** (`'Rejection reason must be at most 500 characters'`) — ถ้าเขียนเป็น `VALIDATION_MESSAGES.REJECTION_REASON_TOO_LONG` (ดึงค่าจากโค้ดที่กำลังทดสอบ) Input 5001 ตัวจะได้ข้อความที่ตรงกับตัวเองเสมอ Test ผ่าน บั๊กหลุด → Input สร้างจาก Constant ได้ แต่ค่าคาดหวังที่เป็น Requirement ควร Hard-code · Validation ฝั่ง Web เป็นแค่ UX — API ตรวจซ้ำเสมอ (Client ถูก Bypass ได้)

## เฉลย / คืนค่า

- เฉลย: `training/module-01/solutions/web/src/features/requests/validation.workshop.test.ts` (13 tests)
- ตรวจว่าคืนค่าครบ: `git diff -- apps/web` ต้องว่าง (หรือ `git checkout -- apps/web/src/features/requests/validation.ts`)
- ลบไฟล์ที่สร้างเอง (ถ้าไม่เก็บ): `rm apps/web/src/features/requests/validation.workshop.test.ts`

---
ผลด้านบนใช้ Vitest 4.1.12, Node 24.21 · ก่อนหน้า: [Case 3](3_case_api_permissions.md) · ถัดไป: [Case 5](5_case_web_safe_redirect.md)
