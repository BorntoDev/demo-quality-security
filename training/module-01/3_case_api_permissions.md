# Case 3 — Permission ตาม Role / Ownership `request.permissions.ts` (NestJS) · หัวข้อ 1.3

| | |
|---|---|
| **ทดสอบอะไร** | `canCreateRequest`: USER ได้ / ADMIN ไม่ได้ · `canViewRequest`: **Happy** เจ้าของ + ADMIN เห็น · **Edge** เจ้าของยังเห็นหลังคำร้องเป็น REJECTED · **Error** USER คนอื่นไม่เห็น · `canReviewRequest`: ADMIN + PENDING ได้ · ADMIN + APPROVED/REJECTED ไม่ได้ · เจ้าของ / USER อื่นไม่ได้ · `requestScopeFor`: USER → `{ createdById }`, ADMIN → `{}` |
| **ไฟล์ Test** | สร้างเอง: `apps/api/src/requests/domain/request.permissions.workshop.spec.ts` (Copy จาก `training/module-01/starters/api/src/requests/domain/`) |
| **โค้ดที่ถูกทดสอบ** | `apps/api/src/requests/domain/request.permissions.ts` (ถูกเรียกโดย `RequestsService` ทุก Request — ปุ่มที่ซ่อนใน UI ไม่พอ) |
| **รัน** | `cd apps/api && npx vitest run src/requests/domain/request.permissions` (รันทั้ง Baseline และไฟล์ของเรา) |

> Actor ในไฟล์ Test เป็นข้อมูลตัวอย่าง (`id: 1/2/3`) ไม่ต้องตรงกับ Seed ใน Database

```bash
cp training/module-01/starters/api/src/requests/domain/request.permissions.workshop.spec.ts apps/api/src/requests/domain/
cd apps/api
```

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รัน `npx vitest run request.permissions.workshop` (Starter: Error case 1 ข้อ) | **Pass** — `Tests  1 passed \| 8 todo (9)` |
| 2 | เปลี่ยน `it.todo` ทุกข้อเป็น Test จริง (เพิ่ม `admin` Actor เอง) แล้วรัน `npx vitest run src/requests/domain/request.permissions` | **Pass** — เฉลยได้ `Tests  15 passed (15)` (Baseline 2 + ของเรา 13) |
| 3 | **แก้ App** (ข้อมูลรั่ว): ใน `requestScopeFor` แก้ `return actor.role === Role.ADMIN ? {} : { createdById: actor.id };` เป็น `return {};` แล้วรัน | **Fail** 1 test — `limits a USER to their own requests` — `AssertionError: expected {} to deeply equal { createdById: 2 }` · `Tests  1 failed \| 14 passed (15)` — Baseline **ไม่มี** Test ของ `requestScopeFor` เลย |
| 4 | คืนค่าข้อ 3 แล้วรัน | **Pass** 15/15 |
| 5 | **แก้ App**: ใน `canReviewRequest` ลบ `&& request.status === RequestStatus.PENDING` แล้วรัน | **Fail** 3 tests — Baseline `lets only admins review, and only pending requests` + ของเรา `denies an ADMIN reviewing a request that is already APPROVED` / `... already REJECTED` — `AssertionError: expected true to be false // Object.is equality` · `Tests  3 failed \| 12 passed (15)` |
| 6 | คืนค่าข้อ 5 แล้วรัน | **Pass** 15/15 |
| 7 | (Discussion) **แก้ App**: ใน `canCreateRequest` แก้ `return actor.role === Role.USER;` เป็น `return actor.role !== Role.ADMIN;` แล้วรัน | **Pass** 15/15 — Test ไม่จับ เพราะตอนนี้มีแค่ 2 Role ผลจึงเท่ากันทุกกรณี แต่ถ้าวันหนึ่งเพิ่ม Role `AUDITOR` โค้ดแบบใหม่จะให้ AUDITOR สร้างคำร้องได้ → คืนค่า |

Output จริงของข้อ 3:

```text
 ❯ src/requests/domain/request.permissions.workshop.spec.ts (13 tests | 1 failed) 12ms
     × limits a USER to their own requests 7ms

 FAIL  src/requests/domain/request.permissions.workshop.spec.ts > requestScopeFor > limits a USER to their own requests
AssertionError: expected {} to deeply equal { createdById: 2 }

- Expected
+ Received

- {
-   "createdById": 2,
- }
+ {}

 ❯ src/requests/domain/request.permissions.workshop.spec.ts:70:36

 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 14 passed (15)
```

Output จริงของข้อ 5 — เทียบชื่อ Test ของ Baseline กับของเรา:

```text
 ❯ src/requests/domain/request.permissions.spec.ts (2 tests | 1 failed) 14ms
     × lets only admins review, and only pending requests 9ms
 ❯ src/requests/domain/request.permissions.workshop.spec.ts (13 tests | 2 failed) 20ms
     × denies an ADMIN reviewing a request that is already APPROVED 8ms
     × denies an ADMIN reviewing a request that is already REJECTED 1ms

 FAIL  src/requests/domain/request.permissions.spec.ts > request permissions > lets only admins review, and only pending requests
AssertionError: expected true to be false // Object.is equality

- Expected
+ Received

- false
+ true

 ❯ src/requests/domain/request.permissions.spec.ts:20:77
```

**สิ่งที่ได้เรียนรู้:** บั๊กสิทธิ์ (ข้อ 3) ไม่ทำให้ระบบ Error — USER แค่ "เห็นข้อมูลคนอื่น" QA ที่ Login เป็น USER คนเดียวอาจไม่เห็นเลย Unit Test จึงคุ้มที่สุดตรงนี้ · ชื่อ Baseline `lets only admins review, and only pending requests` มี 3 `expect` — Output บอกแค่ `expected true to be false` ต้องเปิดบรรทัด 20 เองเพื่อรู้ว่าเป็นกรณี REJECTED ส่วนชื่อของเรา (1 Test = 1 กรณี) บอกเลย · Test ผ่านไม่ได้แปลว่าโค้ดถูกเสมอ (ข้อ 7) — Test ตรวจได้เฉพาะกรณีที่เรานึกถึง

## เฉลย / คืนค่า

- เฉลย: `training/module-01/solutions/api/src/requests/domain/request.permissions.workshop.spec.ts` (13 tests)
- ตรวจว่าคืนค่าครบ: `git diff -- apps/api` ต้องว่าง (หรือ `git checkout -- apps/api/src/requests/domain/request.permissions.ts`)
- ลบไฟล์ที่สร้างเอง (ถ้าไม่เก็บ): `rm apps/api/src/requests/domain/request.permissions.workshop.spec.ts`

---
ผลด้านบนใช้ Vitest 4.1.12, Node 24.21 · ก่อนหน้า: [Case 2](2_case_api_request_rules_boundaries.md) · ถัดไป: [Case 4](4_case_web_request_form_validation.md)
