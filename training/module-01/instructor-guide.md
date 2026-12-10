# Module 1 — Instructor Guide (75 นาที) · The First Unit Test in a Real Project

> Verified = รันจริงตามขั้นตอนในเอกสาร (Vitest 4.1.12, Node 24.21, Windows/Git Bash) · Case 6 (Flutter) **ยังไม่ได้รันจริงด้วย `flutter test`** เพราะเครื่องที่เตรียมมี Flutter 3.47.9 แต่ Project ต้องใช้ 3.50.2 — ระบุไว้ในไฟล์ Case

## ลำดับการสอน

| เวลา | หัวข้อ | สิ่งที่ทำ | ใช้ |
|---|---|---|---|
| 0:00–0:05 | 1.1 Unit Test คืออะไร / ทำไมเริ่มที่ Business Logic | Unit = ฟังก์ชันที่ไม่แตะ DB / Network / UI · ชี้ `apps/api/src/requests/domain/` · ต้นทุนบั๊กที่เจอใน Unit Test vs เจอที่ QA / Production | [README](README.md) ตาราง Business logic |
| 0:05–0:10 | 1.2 AAA + การตั้งชื่อ Test | เปิด `review.spec.ts` (baseline) → ชี้ Arrange / Act / Assert · กติกาตั้งชื่อ (ด้านล่าง) · เทียบชื่อ Test ที่ "อ่านแล้วรู้เลยว่าพังเพราะอะไร" | Starter ของ [Case 1](1_case_api_decide_review.md) |
| 0:10–0:15 | 1.3 เครื่องมือแต่ละ Stack + เลือกอะไร Test ก่อน | ตารางเปรียบเทียบ (ด้านล่าง) · เกณฑ์เลือกโค้ดที่คุ้ม Test ก่อน | ส่วน "เครื่องมือ" / "เกณฑ์" ด้านล่าง |
| 0:15–0:25 | Workshop A — ทำพร้อมกัน | ผู้สอนทำ [Case 1](1_case_api_decide_review.md) ข้อ 1–4 บนจอ ผู้เรียนทำตาม: Copy Starter → เติม Test → **พังโค้ด** (`>` → `>=`) → อ่าน Output → คืนค่า | Case 1 |
| 0:25–0:55 | Workshop B — เลือก Track | **API**: [Case 2](2_case_api_request_rules_boundaries.md) + [Case 3](3_case_api_permissions.md) · **Web**: [Case 4](4_case_web_request_form_validation.md) + [Case 5](5_case_web_safe_redirect.md) · **Mobile**: [Case 6](6_case_flutter_request_rules.md) (เฉพาะเครื่องที่มี Flutter 3.50.2) — ทุก Case ต้องมี Happy / Edge / Error | Case 2–6 |
| 0:55–1:05 | Workshop C — Break the code + อ่าน Failed Output | ทำตาราง "ลองทำ" ของ Case ที่เลือก (ข้อ "แก้ App") · ฝึกอ่าน 4 ส่วนของ Output: ชื่อ Test → `Expected` / `Received` → ไฟล์:บรรทัด → สรุป `Tests  n failed` | ตาราง "ลองทำ" ในแต่ละ Case |
| 1:05–1:15 | สรุป / Discussion | บั๊กแบบไหนจับได้ก่อนถึง QA · แบบไหนยังหลุด (ตารางด้านล่าง) · คืนค่า `git status` ต้องสะอาด | ส่วน "Discussion" ด้านล่าง |

รวม: ทฤษฎี 15 นาที · Workshop 50 นาที · Discussion 10 นาที

## เตรียมก่อนวันสอน

- [ ] ผู้เรียน clone repo แล้ว `npm ci` ใน `apps/api` และ `apps/web` (Node 24+) — **ไม่ต้องใช้ Database / Docker** ใน Module นี้
- [ ] Baseline ผ่าน (repo สะอาด ไม่มีไฟล์ Test ที่ Module อื่น Copy เข้า `apps/` ค้างไว้): `cd apps/api && npm test` → `Test Files  4 passed (4)` · `Tests  10 passed (10)` และ `cd apps/web && npm test` → `Test Files  7 passed (7)` · `Tests  27 passed (27)` (Verified)
- [ ] เฉลยผ่าน: `node training/module-01/scripts/verify-solutions.mjs` (รันที่ Root) → API `Tests  64 passed (64)` · Web `Tests  43 passed (43)` (Verified) — Script Copy เฉลยเข้า `apps/` รัน แล้วลบทิ้งเสมอ
- [ ] Mobile track: เครื่องต้องมี **Flutter 3.50.2** (`flutter --version`) แล้ว `cd apps/mobile && flutter pub get && flutter test` ผ่านก่อน — ถ้าไม่มี ให้ผู้เรียนกลุ่มนี้ทำ Web track แทน
- [ ] เปิด Editor ไว้ 2 แท็บ: `apps/api/src/requests/domain/review.ts` และ `review.spec.ts`
- [ ] ก่อนเริ่ม: `git status` ต้องสะอาด (หลังจบใช้ตรวจว่าคืนค่าครบ)

### ทำไมให้ผู้เรียนสร้าง Test ไฟล์ไว้ใน `apps/` (ไม่ใช่ใน `training/`)

- หัวข้อคือ "First Unit Test in a **Real** Project" — Test อยู่ข้างโค้ด (`review.ts` ↔ `review.workshop.spec.ts`) ตาม Convention ของ Repo และถูกเก็บโดย `vitest.config.ts` ของแต่ละ App อัตโนมัติ ไม่ต้องติดตั้งอะไรเพิ่ม
- `starters/` และ `solutions/` จัด Path เหมือน `apps/<app>/` ทุกตัว → Copy ทีละไฟล์หรือทั้งโฟลเดอร์ได้ (`cp -r training/module-01/solutions/api/src apps/api/`)
- ชื่อไฟล์มี `.workshop.` เพื่อไม่ชนกับ Baseline (`review.spec.ts`) และลบทิ้งง่ายตอนจบ
- คำสั่ง `cp` ใช้ได้ทั้ง Git Bash และ PowerShell (เป็น Alias ของ `Copy-Item`)

## 1.2 AAA และการตั้งชื่อ Test

```ts
it('returns REASON_TOO_LONG for a 501-character reason (limit + 1)', () => {
  // Arrange — เตรียม Input ให้ชัด ใช้ค่าคงที่ ไม่พึ่งเวลา/สุ่ม
  const reason = 'x'.repeat(REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH + 1);
  // Act — เรียกสิ่งที่ทดสอบ "ครั้งเดียว"
  const result = decideReview('PENDING', { decision: 'REJECT', reviewerId: 9, reason, now: NOW });
  // Assert — ตรวจผลลัพธ์ที่ผู้ใช้/ระบบเห็น
  expect(result).toEqual({ ok: false, error: 'REASON_TOO_LONG' });
});
```

**กติกาตั้งชื่อ (ใช้ทั้ง Module):**

1. โครง `describe('<ฟังก์ชัน>')` → `describe('happy path' | 'edge case' | 'error case')` → `it('<ผลลัพธ์> when/for <เงื่อนไข>')` — Vitest จะพิมพ์ต่อกันเป็น `decideReview > error case > returns REASON_TOO_LONG for a 501-character reason (limit + 1)`
2. ใส่ **ค่าจริง** ในชื่อ (`500`, `501`, `APPROVED`) — เห็นชื่อแล้วรู้ว่าขอบเขตไหนพัง
3. 1 Test = 1 พฤติกรรม — Baseline `lets only admins review, and only pending requests` มี `expect` 3 บรรทัด พอพัง ([Case 3](3_case_api_permissions.md) ข้อ 5) ต้องไปดูเลขบรรทัดเองว่าข้อไหน
4. ห้ามชื่อ `works`, `test 1`, `should be correct` — ชื่อ Test ที่ Fail ควรอ่านเหมือน Bug report
5. ใช้ `it.each` เมื่อเป็นกฎเดียวกันหลายค่า (ตาราง Transition 9 แถว, Input โจมตีหลายแบบ) และใส่ `%s` ในชื่อ ให้รู้ว่าแถวไหนพัง
6. Assert ให้ Output บอกเหตุผล: `expect(result).toMatchObject({ ok: true })` ดีกว่า `expect(result.ok).toBe(true)` — ดูผลเทียบกันใน [Case 1](1_case_api_decide_review.md) ข้อ 9

## 1.3 เครื่องมือแต่ละ Stack (พร้อมเหตุผล)

| Stack | เครื่องมือใน Repo นี้ | ทางเลือก | ทำไมเลือกแบบนี้ |
|---|---|---|---|
| Node / NestJS (`apps/api`) | **Vitest** 4.1 (`vitest.config.ts`, `*.spec.ts`) | Jest (ค่า Default ของ `nest new`) | API เป็น ESM (`"type": "module"`, `module: nodenext`) — Vitest รัน TypeScript/ESM ได้ทันทีผ่าน Vite ไม่ต้องตั้ง `ts-jest`/Babel; Jest รองรับ ESM แบบ experimental (ต้องใช้ `--experimental-vm-modules`) · API แทบเหมือน Jest (`describe`/`it`/`expect`, `vi.fn()` ≈ `jest.fn()`) ย้ายไป-มาได้ง่าย |
| Next.js / React (`apps/web`) | **Vitest** + jsdom + React Testing Library + MSW | Jest + `next/jest` | ใช้ Runner/ไวยากรณ์เดียวกับ API ทั้ง Repo · Watch mode เร็ว · Unit test ของ Pure function (Module นี้) ไม่ต้องใช้ jsdom ด้วยซ้ำ แต่ Config เดียวรองรับ Component test ใน Module 3 |
| .NET | ตัวอย่างแยกใน `training/dotnet/` (ใช้ **xUnit v3**, `tests/Rms.Domain.Tests/`) | NUnit, MSTest | **xUnit**: สร้าง Instance ใหม่ทุก Test (แยก State ชัด), `[Fact]` / `[Theory]` + `[InlineData]`, เป็น Template ยอดนิยมของ `dotnet new` · **NUnit**: `[Test]` / `[TestCase]`, มี `[SetUp]` และ Attribute ให้เลือกเยอะ เหมาะทีมที่มาจาก JUnit · **MSTest**: `[TestMethod]` / `[DataRow]`, ของ Microsoft ผูกกับ Visual Studio / Azure DevOps — ทั้งสามรันด้วย `dotnet test` แนวคิด AAA เหมือนกัน |
| Flutter (`apps/mobile`) | **flutter_test** (มากับ SDK) | `package:test` (Dart ล้วน) | `test()` / `group()` / `expect()` เหมือน `package:test` และเพิ่ม `testWidgets()` สำหรับ Widget (Module 3) · Logic ใน `lib/features/*/domain/` เป็น Dart ล้วน ทดสอบได้โดยไม่ต้องเปิด Emulator |

ประเด็นที่ควรพูด: **แนวคิดเหมือนกันทุก Stack** (AAA, Happy/Edge/Error, ตั้งชื่อ) — ต่างกันแค่ Syntax; เลือกเครื่องมือตามสิ่งที่ Framework/ทีมใช้อยู่ ไม่ใช่ตามความนิยม

## เกณฑ์เลือกโค้ดที่ควร Test ก่อน

| ลำดับ | ลักษณะโค้ด | ตัวอย่างใน Repo |
|---|---|---|
| 1 | กฎธุรกิจที่บั๊กแล้ว **เสียเงิน / เสียสิทธิ์ / ข้อมูลรั่ว** | `request.permissions.ts` (`requestScopeFor` — ถ้าพัง USER เห็นข้อมูลคนอื่น), `review.ts` |
| 2 | **Security boundary** ที่รับ Input จากผู้ใช้ | `safeRedirectPath()` (`?next=` หลัง Login) |
| 3 | มีหลายเงื่อนไข / **Boundary** (ตัวเลข, ความยาว, สถานะ) | `parseRequestCode()` (1–9 หลัก), ความยาว 150 / 2000 / 500, `canTransition()` |
| 4 | Pure function (Input → Output ไม่มี Side effect) — เขียน Test ง่ายสุด คุ้มสุด | ทุกไฟล์ใน `domain/`, `validation.ts`, `request_rules.dart` |
| 5 | โค้ดที่แก้บ่อย / เคยมีบั๊ก | ข้อความ Validation ที่ต้องตรงกัน 3 Client |

**ยังไม่ต้อง Test ก่อน:** โค้ด Generate (`apps/api/src/generated/`), Getter/DTO ที่ไม่มี Logic, Layout/สีของ UI, การทำงานของ Library เอง (Prisma, Next.js), Wiring ของ Framework (ไปทดสอบใน Integration/E2E — Module 2–3)

## อ่าน Failed Output (ใช้ตอน Workshop C)

ชี้ 4 จุดบนจอทุกครั้ง (ตัวอย่างจริงจาก Case 1 ข้อ 3):

```text
 ❯ src/requests/domain/review.workshop.spec.ts (15 tests | 2 failed) 13ms          ← 1. ไฟล์ไหน กี่ข้อพัง
       × accepts a reason of exactly 500 characters (the limit) 6ms                  ← 2. ชื่อ Test = อะไรพัง
 FAIL  src/requests/domain/review.workshop.spec.ts > decideReview > edge case > accepts a reason of exactly 500 characters (the limit)
AssertionError: expected { ok: false, error: 'REASON_TOO_LONG' } to match object { ok: true }
- Expected                                                                           ← 3. คาดว่า vs ได้จริง
+ Received
-   "ok": true,
+   "ok": false,
 ❯ src/requests/domain/review.workshop.spec.ts:77:22                                 ← 4. ไฟล์:บรรทัด ของ assert
      Tests  2 failed | 16 passed (18)
```

คำถามชวนคิด: "ไม่เปิดโค้ดเลย บอกได้ไหมว่าบั๊กอยู่ตรงไหน?" → ขอบ 500 ถูกปฏิเสธ = เงื่อนไข `>` กลายเป็น `>=`

## Discussion (10 นาที) — บั๊กแบบไหนจับได้ / ยังหลุด

| จับได้ก่อนถึง QA (เห็นจริงใน Workshop) | ยังหลุด Unit Test (ต้องใช้ระดับอื่น) |
|---|---|
| Off-by-one ที่ขอบเขต (`>` → `>=`) — Case 1, 2, 4, 6 | Service **ไม่ได้เรียก** Rule เลย หรือเรียกผิดลำดับ — Rule ถูกแต่ Wiring ผิด → Integration / E2E test (Module 2, 7) |
| ลืม `.trim()` — Whitespace ผ่าน Validation | DB constraint, Transaction, 2 Admin กด Approve พร้อมกัน — `decideReview()` เป็น Pure function ไม่รู้เรื่อง Concurrency |
| Status transition ผิด (APPROVED → REJECTED) — Case 2 | ข้อความ Error ไม่แสดงบนจอ / แสดงผิดที่ → Component test (Module 3) |
| สิทธิ์รั่ว (`requestScopeFor` คืน `{}`) — Case 3 | Browser แปลง URL ต่างจากที่เราคิด เช่น `/\t/evil.example` → `http://evil.example/` (ดู [Case 5](5_case_web_safe_redirect.md) "สิ่งที่ Unit Test นี้ยังไม่จับ") → E2E / Security test |
| Open redirect `//evil.example`, `/\evil.example` — Case 5 | กฎซ้ำ 3 ที่ (API TS, Web TS, Mobile Dart) แล้วค่าไม่ตรงกัน — Test แต่ละ Client ผ่านหมด แต่ระบบรวมไม่สอดคล้อง → Contract test |
| เปลี่ยนค่าคงที่/ข้อความโดยไม่ตั้งใจ (Case 4 ข้อ 6) | Logic ที่เปลี่ยนแต่ผลเท่าเดิมกับข้อมูลปัจจุบัน — Case 3 ข้อ 7 (`=== USER` → `!== ADMIN` ผ่านหมด เพราะมีแค่ 2 Role) |

ประโยคปิด: Unit Test ตอบว่า "กฎถูกไหม" ได้เร็วและถูก แต่ไม่ได้ตอบว่า "ระบบทั้งหมดใช้กฎนั้นถูกที่ไหม" — Module 2 (Mocking / DI) และ Module 3 (UI / E2E) ต่อจากตรงนี้

## ถ้ามีปัญหา (Fallback)

- `npm ci` ไม่เสร็จ / ไม่มีเน็ต → จับคู่กับเพื่อน หรือดูผู้สอนบนจอ (Module นี้ไม่ต้องใช้ Docker / Database)
- `No test files found, exiting with code 1` → รันผิดโฟลเดอร์ (ต้อง `cd apps/api` หรือ `cd apps/web`) หรือ Copy Starter ผิด Path — เทียบกับ Path ใน Header ของ Case
- Filter ของ `npx vitest run <filter>` คือ **ส่วนหนึ่งของ Path ไฟล์** (ไม่ใช่ชื่อ Test) — ถ้าอยากเห็นชื่อ Test ทุกข้อใส่ `--reporter=verbose`
- เขียน Test ไม่ทัน → Copy เฉลยไปใช้เลย (`cp training/module-01/solutions/...`) แล้วทำเฉพาะข้อ "แก้ App" + อ่าน Output
- ไม่มี Flutter 3.50.2 → ให้ Mobile track อ่าน Case 6 เทียบกับ Case 4 (กฎเดียวกัน คนละภาษา) แล้วทำ Case 4 จริง — **ห้าม** อัปเกรด/ดาวน์เกรด Flutter ในห้องเรียน
- ผู้เรียนลืมคืนค่าโค้ด → `git diff -- apps` ดูว่าแก้อะไร แล้ว `git checkout -- apps/<ไฟล์>`; ไฟล์ Test ที่สร้างเองลบด้วยมือ (ดูหัวข้อ "เฉลย / คืนค่า" ในแต่ละ Case)

## หลังจบ Module

```bash
git status                     # ต้องเห็นเฉพาะไฟล์ *.workshop.* ที่ผู้เรียนสร้าง (ถ้าอยากเก็บไว้)
git diff -- apps               # ต้องว่าง = คืนค่าโค้ด App ครบ
```

---
ไฟล์ใน Module: [README](README.md) · Cases [1](1_case_api_decide_review.md) · [2](2_case_api_request_rules_boundaries.md) · [3](3_case_api_permissions.md) · [4](4_case_web_request_form_validation.md) · [5](5_case_web_safe_redirect.md) · [6](6_case_flutter_request_rules.md) · `starters/` · `solutions/` · `scripts/verify-solutions.mjs`
