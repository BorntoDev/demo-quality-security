# Case 2 — Conditional Rendering (Next.js) · หัวข้อ 3.2

| | |
|---|---|
| **ทดสอบอะไร** | หน้า Request Detail: **Admin + PENDING** เห็นปุ่ม Approve / Reject · **User** ไม่เห็นปุ่ม (ทุก Status) · **Admin + APPROVED / REJECTED** ไม่เห็นปุ่ม |
| **ไฟล์ Test** | `apps/web/src/features/requests/components/request-detail-view.conditional.test.tsx` |
| **โค้ดที่ถูกทดสอบ** | `request-detail-view.tsx` · กฎอยู่ที่ `apps/web/src/features/requests/permissions.ts` → `canReview(role, request)` |
| **รัน** | `cd apps/web && npx vitest run request-detail-view.conditional` |

> MSW ตอบ `GET /api/requests/7` ด้วย Status ที่ Test กำหนด และ `renderWithSession` กำหนด Role (`userAccount` / `adminAccount`) — ไม่ต้องรัน API จริง

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รันคำสั่งด้านบน | **Pass** — `Tests  6 passed (6)` (User × 3 Status, Admin PENDING, Admin × 2 Status) |
| 2 | **แก้ Test**: ใน Test "Admin sees Approve and Reject…" เปลี่ยน `renderDetail(adminAccount, 'PENDING')` เป็น `'APPROVED'` | **Fail** 1 test — `Unable to find an accessible element with the role "button" and name "Approve"` |
| 3 | คืนค่าเป็น `'PENDING'` | **Pass** 6/6 |
| 4 | **แก้ App**: ใน `permissions.ts` ลบ `&& request.status === 'PENDING'` (เหลือ `return role === 'ADMIN';`) | **Fail** 2 tests — `Admin does not see … when status is APPROVED` และ `… REJECTED` — `expected document not to contain element, found <button` |
| 5 | ใส่เงื่อนไขคืน | **Pass** 6/6 |

**สิ่งที่ได้เรียนรู้:** ใช้ `queryByRole` + `not.toBeInTheDocument()` เพื่อยืนยันว่า "ไม่มี" ปุ่ม และใช้ `test.each` ครอบทุก Role × Status — ถ้ามีคนทำกฎหลุด (ข้อ 4) Test บอกได้ทันทีว่า Status ไหนพัง ปุ่มที่ซ่อนเป็นแค่ UX — API ตรวจสิทธิ์ซ้ำเสมอ

## เฉลย / คืนค่า

- Test ต้นฉบับคือเฉลย — จบด้วย **Pass 6/6**
- `git diff -- apps/web` ต้องว่าง

---
ผลด้านบนมาจากการรันจริงใน Cloud sandbox ของผู้จัดทำ · ก่อนหน้า: [Case 1](1_case_web_form_validation.md) · ถัดไป: [Case 3](3_case_web_mock_api_async.md)
