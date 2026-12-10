# Case 1 — Approval Rules `decideReview()` (NestJS) · หัวข้อ 1.2 AAA

| | |
|---|---|
| **ทดสอบอะไร** | **Happy**: Approve คำร้อง PENDING → บันทึกผู้ตรวจ + เวลา + `rejectionReason: null` · Reject → เก็บเหตุผลที่ `trim()` แล้ว · **Edge**: เหตุผลยาว **500** ตัวพอดี (และ 500 + Space รอบ ๆ) ผ่าน · **Error**: **501** ตัว → `REASON_TOO_LONG` · ไม่มี/ว่าง/มีแต่ Whitespace → `REASON_REQUIRED` · คำร้องที่ APPROVED/REJECTED แล้ว → `NOT_PENDING` |
| **ไฟล์ Test** | สร้างเอง: `apps/api/src/requests/domain/review.workshop.spec.ts` (Copy จาก `training/module-01/starters/api/src/requests/domain/review.workshop.spec.ts`) |
| **โค้ดที่ถูกทดสอบ** | `apps/api/src/requests/domain/review.ts` (ใช้ `canTransition()` + `REQUEST_LIMITS` จาก `request.rules.ts`) |
| **รัน** | `cd apps/api && npx vitest run src/requests/domain/review` (รันทั้ง Baseline `review.spec.ts` และไฟล์ของเรา) |

> ครั้งแรกต้องติดตั้งก่อน: `cd apps/api && npm ci` (Node 24+) · ไม่ต้องใช้ Database — `now` ถูกส่งเป็น Parameter จึงไม่ต้อง Mock เวลา

```bash
# ที่ Root ของ repo (Git Bash หรือ PowerShell)
cp training/module-01/starters/api/src/requests/domain/review.workshop.spec.ts apps/api/src/requests/domain/
cd apps/api
```

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รัน `npx vitest run review.workshop` (Starter: มี Test เต็ม 1 ข้อ เป็นตัวอย่าง AAA) | **Pass** — `Tests  1 passed \| 6 todo (7)` |
| 2 | เปลี่ยน `it.todo(...)` ทุกข้อเป็น Test จริง (Arrange / Act / Assert) แล้วรัน `npx vitest run src/requests/domain/review` | **Pass** ทุกข้อ — เฉลยได้ `Tests  18 passed (18)` (Baseline 3 + ของเรา 15) |
| 3 | **แก้ App**: ใน `review.ts` แก้ `if (reason.length > REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH)` เป็น `>=` แล้วรัน | **Fail** 2 tests — `accepts a reason of exactly 500 characters (the limit)` และ `measures the limit after trimming (...)` — `expected { ok: false, error: 'REASON_TOO_LONG' } to match object { ok: true }` · `Tests  2 failed \| 16 passed (18)` — สังเกต: `review.spec.ts` (Baseline) **ผ่านหมด** ไม่จับบั๊กนี้ |
| 4 | คืนค่าข้อ 3 แล้วรัน | **Pass** 18/18 |
| 5 | **แก้ App**: แก้ `const reason = command.reason?.trim() ?? '';` เป็น `command.reason ?? ''` (ลบ `.trim()`) แล้วรัน | **Fail** 4 tests — Baseline `requires a rejection reason that is not only whitespace` + ของเรา `rejects a PENDING request and stores the trimmed reason` (`"  Budget exceeded  "` แทน `"Budget exceeded"`), `measures the limit after trimming`, `returns REASON_REQUIRED when the reject reason is whitespace only` · `Tests  4 failed \| 14 passed (18)` |
| 6 | ใส่ `.trim()` คืน แล้วรัน | **Pass** 18/18 |
| 7 | **แก้ App**: ลบ 3 บรรทัด `if (!canTransition(currentStatus, targetStatus)) { return { ok: false, error: 'NOT_PENDING' }; }` แล้วรัน | **Fail** 6 tests — `does not allow reviewing a request twice` (Baseline) + `returns NOT_PENDING when the request is APPROVED and the decision is APPROVE` (และอีก 3 แถวของ `it.each`) + `checks the status before the reason (...)` · `Tests  6 failed \| 12 passed (18)` |
| 8 | ใส่บล็อกคืน แล้วรัน | **Pass** 18/18 |
| 9 | (อ่าน Output) ทำข้อ 3 อีกครั้ง แต่ใน Test `accepts a reason of exactly 500 characters` แก้ Assert เป็น `expect(result.ok).toBe(true)` แล้วรัน | **Fail** เหมือนเดิม แต่ข้อความเหลือแค่ `AssertionError: expected false to be true // Object.is equality` — ไม่บอกว่า Error คืออะไร → คืนค่า Assert + `review.ts` |

Output จริงของข้อ 3 (ตัดบรรทัดซ้ำออก):

```text
 ❯ src/requests/domain/review.workshop.spec.ts (15 tests | 2 failed) 13ms
       × accepts a reason of exactly 500 characters (the limit) 6ms
       × measures the limit after trimming (500 chars + surrounding spaces is still valid) 1ms

 FAIL  src/requests/domain/review.workshop.spec.ts > decideReview > edge case > accepts a reason of exactly 500 characters (the limit)
AssertionError: expected { ok: false, error: 'REASON_TOO_LONG' } to match object { ok: true }
(1 matching property omitted from actual)

- Expected
+ Received

  {
-   "ok": true,
+   "ok": false,
  }

 ❯ src/requests/domain/review.workshop.spec.ts:77:22

 Test Files  1 failed | 1 passed (2)
      Tests  2 failed | 16 passed (18)
```

Output จริงของข้อ 5 (Test ที่ตรวจค่าที่ถูกเก็บ):

```text
 FAIL  src/requests/domain/review.workshop.spec.ts > decideReview > happy path > rejects a PENDING request and stores the trimmed reason
AssertionError: expected { ok: true, changes: { …(4) } } to deeply equal { ok: true, changes: { …(4) } }
  {
    "changes": {
-     "rejectionReason": "Budget exceeded",
+     "rejectionReason": "  Budget exceeded  ",
```

**สิ่งที่ได้เรียนรู้:** Baseline 3 ข้อดูเหมือนพอ แต่ไม่มี Test ที่ขอบ 500 → บั๊ก `>=` หลุด (ข้อ 3) · Test แบ่ง Happy / Edge / Error และใส่ค่าขอบไว้ในชื่อ ทำให้อ่านแค่บรรทัด `×` ก็รู้ว่าพังที่ไหน · `toMatchObject` / `toEqual` กับ Object ทั้งก้อนให้ Output ที่บอกเหตุผล (`REASON_TOO_LONG`) ส่วน `toBe(true)` บอกแค่ `false` (ข้อ 9)

## เฉลย / คืนค่า

- เฉลย: `training/module-01/solutions/api/src/requests/domain/review.workshop.spec.ts` (15 tests)
- ตรวจว่าคืนค่าครบ: `git diff -- apps/api` ต้องว่าง (หรือ `git checkout -- apps/api/src/requests/domain/review.ts`)
- ลบไฟล์ที่สร้างเอง (ถ้าไม่เก็บ): `rm apps/api/src/requests/domain/review.workshop.spec.ts`

---
ผลด้านบนใช้ Vitest 4.1.12, Node 24.21 · ถัดไป: [Case 2](2_case_api_request_rules_boundaries.md)
