# Case 3 — Review a small diff with the checklist (4.3 Code Review Best Practices)

**ทดสอบ / ทำอะไร:** อ่าน "MR" เล็ก ๆ ที่ดูเรียบร้อย — Lint, Typecheck และ Test เดิมผ่านหมด — แต่มีช่องโหว่ด้านสิทธิ์ ใช้ Checklist หา ปัญหา เขียน Comment ที่มีป้าย แล้วพิสูจน์ด้วย Security Regression Test

**ไฟล์:**
- `training/module-04/cases/case3-get-by-id.patch` — diff ที่ต้อง Review ("Simplify `getById()`")
- `apps/api/src/requests/requests.service.ts` — `getById()` และ `findVisibleRequest()`
- `apps/api/src/requests/requests.service.visibility.spec.ts` — Test ที่ Reviewer ควรขอ (มี comment `👉 ลองทำ (Case 3)`)
- `training/module-04/code-review-checklist.md` (หมวด 7 Security, 8 Testing) และ `training/module-04/review-comments.md` (ป้าย + ตัวอย่าง Comment ดี / ไม่ดี)

**รัน (ใน `apps/api`):**
```bash
npx vitest run src/requests/requests.service.visibility.spec.ts
npm test && npm run lint && npm run typecheck
```

## ลองทำ

1. `npx vitest run src/requests/requests.service.visibility.spec.ts` → **Pass** `Tests  3 passed (3)`
2. ใช้ diff ของ "MR" (จาก root ของ repo): `git apply training/module-04/cases/case3-get-by-id.patch` แล้วอ่าน `git diff` ตาม Checklist หมวด 7–8
3. รันเครื่องมือก่อน: `npm run lint` และ `npm run typecheck` → **ผ่าน** (เครื่องมือไม่เห็นปัญหานี้)
4. เขียน Comment 1 ข้อ รูปแบบ *ป้าย → ปัญหา → ผลกระทบ → ข้อเสนอ* (เทียบกับเฉลยด้านล่าง)
5. `npm test` → **Fail** เฉพาะ test ที่ Reviewer ควรขอ:
   ```text
   × hides another user's request with 404 Not Found
   AssertionError: promise resolved "{ id: 7, code: 'REQ-0007', …(9) }" instead of rejecting
   Tests  1 failed | 9 passed (10)
   ```
6. คืนค่า: `git apply -R training/module-04/cases/case3-get-by-id.patch` → `npm test` → **Pass** `Tests  10 passed (10)`

## ผลที่ควรเห็น

- Lint / Typecheck ผ่านทั้งที่มีช่องโหว่ → ต้องใช้คน + Test
- Test ที่ตรวจ *พฤติกรรมด้านสิทธิ์* (user คนอื่น → 404) จับได้ และป้องกันไม่ให้เกิดซ้ำ (Security Regression Test — ต่อใน Module 7)

## เฉลย / คืนค่า

ตัวอย่าง Comment:

> **[Blocking]** `getById()` ไม่ผ่าน `findVisibleRequest()` แล้ว — `user@example.com` เปิดคำร้องของ `user2@example.com` ได้แค่เปลี่ยน id (ได้ 200) เดิม API คืน **404** ทั้ง "ไม่มี" และ "ไม่มีสิทธิ์" เพื่อไม่บอกว่า id นั้นมีอยู่ ช่วยกลับไปใช้ `findVisibleRequest()` และเพิ่ม test "other user → 404" (เช่น `requests.service.visibility.spec.ts`) ครับ

ป้ายที่ใช้ใน Module นี้: **[Blocking]** ต้องแก้ก่อน Merge · **[Suggestion]** ดีขึ้นได้ ไม่ขวาง · **[Question]** ถามเพื่อเข้าใจ · **[Nitpick]** เรื่องเล็ก — ตัวอย่างดี / ไม่ดีครบใน `review-comments.md`

คืนค่า: ข้อ 6 (`git apply -R …`) — `git status` ต้องไม่มี `apps/api/src/requests/requests.service.ts` ค้าง

> Verified ในการเตรียมงาน (cloud sandbox): ข้อ 1, 3, 5, 6 ตามผลที่แสดง
