# Case 3 — Mock API & Async (Next.js) · หัวข้อ 3.2

| | |
|---|---|
| **ทดสอบอะไร** | ระหว่าง Submit ปุ่มเป็น `Submitting…` และ **Disabled** · สำเร็จ → `Submitted` · ล้มเหลว → แสดงข้อความจาก `ApiError` ใน `role="alert"` และกดใหม่ได้ · กดซ้ำระหว่าง Loading → เรียก `onSubmit` **ครั้งเดียว** · (เสริม) Retry หลัง Error |
| **ไฟล์ Test** | `apps/web/src/features/requests/components/create-request-form.api.test.tsx` |
| **โค้ดที่ถูกทดสอบ** | `apps/web/src/features/requests/components/create-request-form.tsx` |
| **รัน** | `cd apps/web && npx vitest run create-request-form.api` |

> `onSubmit` เป็น Mock (`vi.fn()`) — `createDeferred()` ทำให้ Test เป็นคนกำหนดว่า Promise จะ Resolve / Reject เมื่อไร จึงเห็น Loading state ได้แน่นอน ไม่ต้องใช้ `setTimeout`

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รันคำสั่งด้านบน | **Pass** — `Tests  5 passed (5)` |
| 2 | **แก้ Test**: ใน Test 1 พิมพ์ `'Submitting...'` (จุด 3 ตัว) แทน `'Submitting…'` (ตัวอักษร … ตัวเดียว) | **Fail** — `Unable to find an accessible element with the role "button" and name "Submitting..."` |
| 3 | คืนค่า | **Pass** 5/5 |
| 4 | **แก้ App**: ใน `create-request-form.tsx` แก้ข้อความปุ่ม `'Submitting…'` เป็น `'Sending…'` | **Fail** 1 test — `disables Submit button while submitting` — `… name "Submitting…"` |
| 5 | แก้คืน | **Pass** 5/5 |
| 6 | **แก้ Test**: ใน Test 3 แก้ข้อความใน `mockRejectedValue(new ApiError('…', 500))` เป็น `'Server down'` | **Fail** — `expect(element).toHaveTextContent()` · `Expected … Something went wrong on our side. Please try again.` |
| 7 | คืนค่า | **Pass** 5/5 |
| 8 | **แก้ App**: ใน `create-request-form.tsx` (ใน `catch`) แก้ `: apiError.message,` เป็น `: 'Error',` | **Fail** 1 test — `Received: Your request was not submittedError` |
| 9 | แก้คืน | **Pass** 5/5 |

**สิ่งที่ได้เรียนรู้:** Test Async ต้องควบคุมจังหวะเอง (Deferred) และรอด้วย `findBy…` · Error message ที่ผู้ใช้เห็นต้องมาจาก `ApiError` จริง ไม่ใช่ข้อความกลาง ๆ · ข้อความ `…` กับ `...` ต่างกัน — Test จับได้

## เฉลย / คืนค่า

- Test ต้นฉบับคือเฉลย — จบด้วย **Pass 5/5**
- `git diff -- apps/web` ต้องว่าง

---
ผลด้านบนมาจากการรันจริงใน Cloud sandbox ของผู้จัดทำ · ก่อนหน้า: [Case 2](2_case_web_conditional_rendering.md) · ถัดไป: [Case 4](4_case_flutter_form_validation.md)
