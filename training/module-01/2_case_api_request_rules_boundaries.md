# Case 2 — Status Transition + Boundary Values `canTransition()` / `parseRequestCode()` (NestJS) · หัวข้อ 1.3

| | |
|---|---|
| **ทดสอบอะไร** | `canTransition`: ตารางครบ **9 คู่** (3 สถานะ × 3) — `PENDING → APPROVED/REJECTED` เท่านั้นที่ได้ · `isFinalStatus` · `formatRequestCode` (`7 → REQ-0007`, `10000 → REQ-10000`) · `parseRequestCode` — **Happy**: `"12"`, `"REQ-12"`, `"req-0012"` → 12 · **Edge**: `"1"` (เล็กสุด), `"999999999"` (9 หลัก = ใหญ่สุด), `"  REQ-7  "`, `"0000000001"` · **Error**: `"0"`, `"REQ-0000"`, `"1000000000"` (10 หลัก), `"-1"`, `"1.5"`, `"REQ12"`, `"12abc"` → `null` |
| **ไฟล์ Test** | สร้างเอง: `apps/api/src/requests/domain/request.rules.workshop.spec.ts` (Copy จาก `training/module-01/starters/api/src/requests/domain/`) |
| **โค้ดที่ถูกทดสอบ** | `apps/api/src/requests/domain/request.rules.ts` |
| **รัน** | `cd apps/api && npx vitest run src/requests/domain/request.rules` |

> ยังไม่มี Baseline test ของไฟล์นี้ — ไฟล์ของเราเป็น Test ชุดแรก · เทคนิค: **Equivalence partitioning** (แบ่งกลุ่ม Input ที่ให้ผลเหมือนกัน เลือกตัวแทนกลุ่มละ 1) + **Boundary value** (ค่าที่ขอบ ± 1: `0/1`, `9/10 หลัก`)

```bash
cp training/module-01/starters/api/src/requests/domain/request.rules.workshop.spec.ts apps/api/src/requests/domain/
cd apps/api
```

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รัน `npx vitest run src/requests/domain/request.rules` (Starter: ตาราง Transition 2 แถว + Happy 1 ค่า) | **Pass** — `Tests  3 passed \| 6 todo (9)` |
| 2 | เติมตาราง `canTransition` ให้ครบ 9 แถว + เปลี่ยน `it.todo` เป็น `it.each` ตามค่าในหัวตาราง แล้วรัน | **Pass** — เฉลยได้ `Tests  36 passed (36)` |
| 3 | **แก้ App**: ใน `parseRequestCode` แก้ `return id > 0 ? id : null;` เป็น `id >= 0` แล้วรัน | **Fail** 2 tests — `returns null for "0" (zero is not a valid id)` และ `returns null for "REQ-0000" (zero with prefix)` — `AssertionError: expected +0 to be null` · `Tests  2 failed \| 34 passed (36)` |
| 4 | คืนค่าข้อ 3 แล้วรัน | **Pass** 36/36 |
| 5 | **แก้ App**: แก้ Regex `/^(?:req-)?0*(\d{1,9})$/i` เป็น `/^(?:req-)?0*(\d+)$/i` แล้วรัน | **Fail** 1 test — `returns null for "1000000000" (10 digits (over the limit))` — `AssertionError: expected 1000000000 to be null` · `Tests  1 failed \| 35 passed (36)` |
| 6 | คืน `\d{1,9}` แล้วรัน | **Pass** 36/36 |
| 7 | **แก้ App**: ใน `ALLOWED_TRANSITIONS` แก้ `APPROVED: [],` เป็น `APPROVED: [RequestStatus.REJECTED],` แล้วรันทั้งโฟลเดอร์ `npx vitest run src/requests/domain` | **Fail** 4 tests ใน 3 ไฟล์ — `APPROVED -> REJECTED is false`, `APPROVED is final: true` (ไฟล์นี้) + `does not allow reviewing a request twice` (Baseline `review.spec.ts`) + `returns NOT_PENDING when the request is APPROVED and the decision is REJECT` (Case 1) · `Tests  4 failed \| 65 passed (69)` (ตัวเลขนี้เมื่อมีเฉลย Case 1–3 ครบ) |
| 8 | คืนค่าข้อ 7 แล้วรัน `npx vitest run src/requests/domain` | **Pass** — `Tests  69 passed (69)` |

Output จริงของข้อ 3 — `it.each` สองแถวพังที่บรรทัดเดียวกัน Vitest จึงรวมเป็นบล็อกเดียว:

```text
 ❯ src/requests/domain/request.rules.workshop.spec.ts (36 tests | 2 failed) 26ms
       × returns null for "0" (zero is not a valid id) 9ms
       × returns null for "REQ-0000" (zero with prefix) 1ms

 FAIL  src/requests/domain/request.rules.workshop.spec.ts > parseRequestCode > error case > returns null for "0" (zero is not a valid id)
 FAIL  src/requests/domain/request.rules.workshop.spec.ts > parseRequestCode > error case > returns null for "REQ-0000" (zero with prefix)
AssertionError: expected +0 to be null

- Expected:
null

+ Received:
0

 ❯ src/requests/domain/request.rules.workshop.spec.ts:91:39

 Test Files  1 failed (1)
      Tests  2 failed | 34 passed (36)
```

Output จริงของข้อ 7 (ส่วนสรุป):

```text
 ❯ src/requests/domain/review.spec.ts (3 tests | 1 failed) 34ms
     × does not allow reviewing a request twice 24ms
 ❯ src/requests/domain/request.rules.workshop.spec.ts (36 tests | 2 failed) 38ms
     × APPROVED -> REJECTED is false 15ms
     × APPROVED is final: true 2ms
 ❯ src/requests/domain/review.workshop.spec.ts (15 tests | 1 failed) 43ms
       × returns NOT_PENDING when the request is APPROVED and the decision is REJECT 24ms

 Test Files  3 failed | 2 passed (5)
      Tests  4 failed | 65 passed (69)
```

**สิ่งที่ได้เรียนรู้:** ค่าที่ขอบ (`0` vs `1`, 9 vs 10 หลัก) คือที่ที่บั๊กชอบซ่อน — Test ที่ใช้ค่า "กลาง ๆ" อย่าง `12` ไม่มีทางจับข้อ 3/5 ได้ · ตาราง `it.each` ครบทุกคู่ทำให้กฎที่หายไป/เกินมาเห็นทันทีจากชื่อแถว (`APPROVED -> REJECTED is false`) · กฎเดียว (`ALLOWED_TRANSITIONS`) ถูกใช้หลายที่ — พังที่เดียว Test ของ `decideReview` ก็แดงด้วย (ข้อ 7) แต่ชื่อ Test ที่ดีทำให้หาต้นเหตุได้

## เฉลย / คืนค่า

- เฉลย: `training/module-01/solutions/api/src/requests/domain/request.rules.workshop.spec.ts` (36 tests)
- ตรวจว่าคืนค่าครบ: `git diff -- apps/api` ต้องว่าง (หรือ `git checkout -- apps/api/src/requests/domain/request.rules.ts`)
- ลบไฟล์ที่สร้างเอง (ถ้าไม่เก็บ): `rm apps/api/src/requests/domain/request.rules.workshop.spec.ts`

---
ผลด้านบนใช้ Vitest 4.1.12, Node 24.21 · ก่อนหน้า: [Case 1](1_case_api_decide_review.md) · ถัดไป: [Case 3](3_case_api_permissions.md)
