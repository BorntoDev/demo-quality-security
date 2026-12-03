# Case 1 — Form Validation (Next.js) · หัวข้อ 3.2

| | |
|---|---|
| **ทดสอบอะไร** | Form "New request": Title ว่าง → `Title is required` · Description ว่าง → `Description is required` · Title มีแต่ Space ถือว่าว่าง และ**ไม่เรียก** `onSubmit` · Form ถูกต้อง → เรียก `onSubmit` **1 ครั้ง** ด้วยค่าที่กรอก |
| **ไฟล์ Test** | `apps/web/src/features/requests/components/create-request-form.validation.test.tsx` |
| **โค้ดที่ถูกทดสอบ** | `create-request-form.tsx` (UI) · `apps/web/src/features/requests/validation.ts` (กฎ + ข้อความ Error) |
| **รัน** | `cd apps/web && npx vitest run create-request-form.validation` |

> ครั้งแรกต้องติดตั้งก่อน: `cd apps/web && npm ci` (Node 24+) — บรรทัดที่ให้แก้มีคอมเมนต์ `// 👉 ลองทำ (Case 1)` กำกับไว้แล้ว

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รันคำสั่งด้านบน | **Pass** — `Tests  4 passed (4)` |
| 2 | **แก้ Test**: ใน Test 1 แก้ `getByText('Title is required')` เป็น `'Title is required!'` แล้วรัน | **Fail** 1 test — `Unable to find an element with the text: Title is required!` |
| 3 | คืนค่าข้อ 2 แล้วรัน | **Pass** 4/4 |
| 4 | **แก้ App**: ใน `validation.ts` แก้ `TITLE_REQUIRED: 'Title is required'` เป็น `'Title is needed'` แล้วรัน | **Fail** 2 tests (Test 1 และ Test 3) — `Unable to find an element with the text: Title is required` |
| 5 | แก้ข้อความใน `validation.ts` คืน แล้วรัน | **Pass** 4/4 |
| 6 | **แก้ App**: ใน `validateRequestForm` เปลี่ยน `values.title.trim()` เป็น `values.title` (ลบ `.trim()`) แล้วรัน | **Fail** 1 test — `does not call onSubmit when form is invalid` (Title `'   '` ผ่าน Validation ได้) |
| 7 | ใส่ `.trim()` คืน แล้วรัน | **Pass** 4/4 |
| 8 | (เสริม) ใน Test 4 แก้ `toHaveBeenCalledTimes(1)` เป็น `2` | **Fail** — `expected "vi.fn()" to be called 2 times, but got 1 times` → คืนค่า |

**สิ่งที่ได้เรียนรู้:** Test ผูกกับ "ข้อความที่ผู้ใช้เห็น" — เปลี่ยนข้อความใน App โดยไม่ตั้งใจ Test จะจับได้ทันที (ข้อ 4) และ Test whitespace-only ป้องกันการลบ `.trim()` (ข้อ 6)

## เฉลย / คืนค่า

- Test ต้นฉบับคือเฉลย — ทุกข้อจบด้วย **Pass 4/4**
- ตรวจว่าคืนค่าครบ: `git diff -- apps/web` ต้องว่าง (หรือ `git checkout -- apps/web` เพื่อคืนทั้งหมด)

## เสริม: Demo "Test Behavior, Not Implementation Detail"

โฟลเดอร์ [`refactoring-demo/`](refactoring-demo/) เป็น Project เล็ก ๆ แยกจาก Application หลัก

| ไฟล์ | เนื้อหา |
|---|---|
| `src/before/CreateRequestForm.tsx` | **Before** — Validation ด้วย boolean `isValid` |
| `src/after/CreateRequestForm.tsx` | **After** — Error object แยกตาม Field (`{ title?: string; description?: string }`) — แบบเดียวกับ App หลัก |
| `src/CreateRequestForm.test.tsx` | Behaviour tests ชุดเดียว รันกับทั้ง 2 เวอร์ชัน → **ผ่านทั้งคู่** |
| `src/implementation-detail.test.tsx` | Anti-pattern (skip ไว้) — หา class `.error-text` → ผ่านกับ Before แต่ **พังกับ After** |

```bash
cd training/module-03/refactoring-demo && npm install && npm test   # 4 passed, 2 skipped
```

ลำดับ: รัน (ผ่าน) → เปิด Before/After เทียบกัน → เอา `.skip` ออกจาก Anti-pattern แล้วรันอีกครั้ง (After Fail) → คุยกันว่าทำไม Behaviour test จึงทนต่อ Refactoring

---
ผลด้านบนมาจากการรันจริงใน Cloud sandbox ของผู้จัดทำ (Vitest 4.1, Node 22) · ถัดไป: [Case 2](2_case_web_conditional_rendering.md)
