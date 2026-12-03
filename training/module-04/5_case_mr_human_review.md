# Case 5 — MR RMS-142: human review with the checklist (4.4 Merge Request Workshop, ตอนที่ 2)

**ทดสอบ / ทำอะไร:** Review MR RMS-142 ตาม Requirement และ Checklist แล้วเขียน Comment ที่มีป้าย — จากนั้นทดลอง "แก้แค่ที่เครื่องมือบอก" เพื่อดูว่า Quality Gate เขียวได้ทั้งที่ MR ยังไม่พร้อม Merge

**ไฟล์:**
- `training/module-04/workshop/review-RMS-142.md` — แบบฟอร์ม Review (มี comment `👉 ลองทำ (Case 5)` ทุกหมวด)
- `training/module-04/workshop/requirement.md`, `workshop/mr-description.md`
- โค้ดของ MR: `apps/api/src/requests/requests.controller.ts`, `requests.service.ts`, `requests.repository.ts` (branch `workshop/m04-overdue-requests` จาก Case 4)
- `training/module-04/code-review-checklist.md`, `training/module-04/review-comments.md`

**รัน:**
```bash
cp training/module-04/workshop/review-RMS-142.md ~/review-RMS-142.md   # เขียนนอก repo
git show HEAD                                                           # diff ของ MR
# (ถ้า API รันอยู่ที่ :4000) ลองเรียกจริง: login เป็น user@example.com แล้ว GET /api/requests/overdue, ?days=abc
```

## ลองทำ

1. อ่าน `requirement.md` ก่อน diff แล้วจด Acceptance Criteria ทีละข้อ — หาว่าโค้ดตรงไหนทำข้อนั้น
2. ตรวจ `mr-description.md`: checkbox ไหนไม่จริง? (Case 4 ข้อ 5 บอกคำตอบของข้อหนึ่งแล้ว)
3. ไล่ Checklist หมวด 1, 5, 6, 7, 8 กับ diff — เขียน Comment ≥ 5 ข้อใน `~/review-RMS-142.md` ทุกข้อมีป้ายและบอก *ปัญหา → ผลกระทบ → ข้อเสนอ*
   - GitLab (ยังไม่ได้ทดสอบบน GitLab จริง): Comment บนบรรทัดใน **Changes** → **Start a review** → **Submit review** · GitLab Free: Approve ได้แต่ไม่บังคับ
4. ทดลอง "แก้แค่ที่เครื่องมือบอก" บน branch ของ MR (ไม่ commit): ใน `requests.service.ts` ลบ `const limit = 50;`, เปลี่ยน `parseInt(days ?? '3')` → `Number.parseInt(days ?? '3', 10)` และ `!=` → `!==`
5. `npm run lint` → **Pass** (0 problems) · `npm test` → **Pass** 10 passed · Scan version 1.1.0 → Quality Gate **Passed** (New issues 0; Coverage 0.0% ยังถูกข้าม)
6. ถามตัวเอง: MR นี้พร้อม Merge แล้วหรือยัง? → ไปพิสูจน์ใน Case 6 (e2e ของ Requirement ยัง **Fail 6 ข้อ** บนโค้ดนี้)
7. คืนค่า: `git checkout -- apps/api/src` (ต้องสะอาดก่อนรัน Case 6)

## ผลที่ควรเห็น

- Comment ครอบคลุมทั้งสิ่งที่ **เครื่องมือเจอ** (lint, `parseInt`) และที่ **เครื่องมือไม่เจอ** (สิทธิ์, สถานะ, validation, performance, test)
- หลังข้อ 4–5: Lint และ Quality Gate เขียว แต่ปัญหาหลักยังอยู่ครบ — *Quality Gate เขียว ≠ พร้อม Merge*

## เฉลย / คืนค่า

ตัวอย่าง Comment (ถ้อยคำต่างได้ — เลขบรรทัดของ branch `workshop/m04-overdue-requests`):

1. `requests.controller.ts:57` — **[Blocking]** ไม่มี `@Roles(Role.ADMIN)` และ `getOverdue()` ไม่รับ `actor` → `user@example.com` เห็นคำร้องของทุกคน (title, description, e-mail) ผิด AC4 · ขอ `@Roles(Role.ADMIN)` + ตรวจ role ใน Service + e2e "USER → 403"
2. `requests.service.ts:60` — **[Blocking]** `r.status != 'APPROVED'` ทำให้ **REJECTED** ถูกนับเป็น overdue (demo seed: คำร้องที่ถูก reject 10 และ 8 วันก่อนโผล่มา) · AC1 ต้องการเฉพาะ PENDING
3. `requests.service.ts:56` — **[Blocking]** `days` ไม่ validate: `?days=abc` → 200 + `[]`, `0`/ค่าลบ → ทุกรายการ, `2.5` → 2, `31` ผ่าน · AC2 ต้อง 400 → ใช้ DTO แบบ `ListRequestsQueryDto` (`@Type(() => Number) @IsInt() @Min(1) @Max(30)`)
4. `requests.repository.ts:56` + `requests.service.ts:57` — **[Blocking]** `findAll()` โหลดคำร้องทุกสถานะของทุกคนมา filter ใน JavaScript และไม่มี limit (`limit = 50` ไม่ได้ใช้) — กับ perf seed 10,000 รายการได้ 7,336 รายการ 2.8 MB · ขอ `where` + `orderBy` + `take` ใน Prisma (มี `@@index([status, createdAt])`)
5. *(ทั้ง MR)* — **[Blocking]** ไม่มี Test ของ Feature ใหม่ (`// TODO: add unit tests`) และ description ติ๊ก "lint pass" แต่ lint fail 2 จุด
6. `requests.service.ts:61` — **[Suggestion]** ใช้ `Date.now()` แทน `this.clock.now()` → test ต้องพึ่งเวลาจริง และไม่สอดคล้องกับ `review()` (Module 2)
7. `requests.service.ts:53–66` — **[Suggestion]** `86400000` → `MS_PER_DAY`; `d`, `r`, `res`, `all` → ชื่อที่สื่อความหมาย; `if` ซ้อน 2 ชั้น
8. `requests.controller.ts:57` — **[Suggestion]** ไม่มี `@ApiOperation` / `@ApiForbiddenResponse` / `@ApiBadRequestResponse` เหมือน endpoint อื่น
9. `requests.service.ts:53` — **[Nitpick]** comment `// get overdue requests` ทวนชื่อ method; ชื่อ `listOverdue` จะสอดคล้องกับ `list()`
10. `requests.service.ts:56` — **[Nitpick]** `parseInt` → `Number.parseInt` (SonarQube `S7773`) — หายไปเองเมื่อใช้ DTO

คำตัดสินที่คาดหวัง: **Request changes** — มี Blocking ด้าน Security, Business Logic, Error Handling, Performance และ Test
คืนค่า: ข้อ 7 · ตารางเต็มว่าปัญหาแต่ละข้อควรถูกจับด้วย Human Review / Automated Analysis / Testing อยู่ใน `instructor-guide.md`

> Verified ในการเตรียมงาน (cloud sandbox): ข้อ 5 (lint 0, 10 passed, Quality Gate Passed) และข้อ 6 (e2e 6 failed บนโค้ดเดียวกัน)
