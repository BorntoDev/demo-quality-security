# Case 2 — NestJS Testing Module: Mock Repository, Clock และ HttpClient (Track API · หัวข้อ 2.2)

| | |
|---|---|
| **ทดสอบอะไร** | **A.** `ReviewNotifier` — ไม่ตั้ง `REVIEW_WEBHOOK_URL` → **ไม่เรียก** HTTP · ตั้งแล้ว → POST `{ type: 'request.reviewed', data }` **1 ครั้ง** · Webhook ตอบ 500 หรือ Network พัง → แค่ `warn` ไม่ทำให้การ Review ล้ม · `overrideProvider(HttpClient)` บน `CommonModule` จริง · **B.** `RequestsService` กับ **Fake** Repository (in-memory) — `reviewedAt` มาจาก Clock ที่ inject · Admin 2 คนกด Approve พร้อมกัน → ชนะ 1 คน อีกคนได้ **409** |
| **ไฟล์ Test** (copy เข้า App) | `training/module-02/solutions/api/review-notifier.spec.ts` → `apps/api/src/notifications/review-notifier.spec.ts` · `training/module-02/solutions/api/requests.service.fake-repository.spec.ts` → `apps/api/src/requests/requests.service.fake-repository.spec.ts` |
| **ตัวอย่างที่มีอยู่แล้ว** | `apps/api/src/requests/requests.service.spec.ts` — **Mock** Repository + Stub Clock + Mock Notifier ผ่าน `Test.createTestingModule` |
| **โค้ดที่ถูกทดสอบ** | `apps/api/src/notifications/review-notifier.ts` · `apps/api/src/requests/requests.service.ts` · `apps/api/src/common/clock/clock.ts` · `apps/api/src/common/http/http-client.ts` |
| **รัน** | `cd apps/api && npx vitest run review-notifier fake-repository` |

> ไม่ต้องใช้ Database — `npm ci` ใน `apps/api` (Node 24+, `postinstall` สร้าง Prisma client ให้) · Track .NET (Moq / NSubstitute) อยู่ที่ [`training/dotnet/`](../dotnet/)

## ทำไม NestJS Test ได้ง่าย

ทุก dependency เข้ามาทาง constructor และผูกกับ **abstract class** (`Clock`, `HttpClient`) — `CommonModule` บอกว่า Production ใช้ `SystemClock` / `FetchHttpClient` ส่วน Test บอก `TestingModule` ว่าใช้อะไรแทน

```ts
// แบบที่ 1 — ประกอบ Module เองทั้งหมด (requests.service.spec.ts, review-notifier.spec.ts)
await Test.createTestingModule({
  providers: [
    ReviewNotifier,                                        // ของจริงที่ต้องการทดสอบ
    { provide: HttpClient, useValue: http },               // Mock: { postJson: vi.fn() }
    { provide: ConfigService, useValue: configStub(url) }, // Stub: get() → REVIEW_WEBHOOK_URL
  ],
}).compile();

// แบบที่ 2 — ใช้ Module จริง แล้วเปลี่ยนแค่ตัวที่ไปแตะโลกภายนอก
await Test.createTestingModule({ imports: [CommonModule], providers: [ReviewNotifier, …] })
  .overrideProvider(HttpClient).useValue(http)             // FetchHttpClient → Mock
  .compile();
```

| Dependency | ใน Test นี้เป็น | เพราะ |
|---|---|---|
| `RequestsRepository` (A: ไม่ใช้ · `requests.service.spec.ts`) | **Mock** — `findById: vi.fn()` + `mockResolvedValue` | แต่ละ Test กำหนดคำตอบเอง ตรวจว่า `applyReview` ถูกเรียกด้วยค่าอะไร |
| `RequestsRepository` (B) | **Fake** — `InMemoryRequestsRepository` (Map + `applyReview` อัปเดตเฉพาะ `PENDING`) | ต้องการพฤติกรรมจริงหลายขั้น (กดพร้อมกัน 2 คน) ซึ่ง Mock ทำได้ยาก |
| `Clock` | **Stub** — `{ now: () => NOW }` | `reviewedAt` คาดเดาได้ — ไม่มี `new Date()` ใน Service |
| `ConfigService` (env `REVIEW_WEBHOOK_URL`) | **Stub** — `{ get: vi.fn().mockReturnValue(url) }` | ไม่อ่าน `.env` ไม่ต้อง `process.env` |
| `HttpClient` | **Mock** — `{ postJson: vi.fn() }` | ตรวจ URL + body ที่จะส่ง โดยไม่ยิง Webhook จริง |
| `ReviewNotifier` (B) | **Fake** — `RecordingNotifier` เก็บ event ใน Array | ตรวจว่ามี event ออกไปกี่ครั้ง |
| `Logger` | **Spy** — `vi.spyOn(Logger.prototype, 'warn')` | ตรวจข้อความ warning + ไม่ให้ log รก output |

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | Copy 2 ไฟล์เข้า App (ที่ Root ของ Repo): `cp training/module-02/solutions/api/review-notifier.spec.ts apps/api/src/notifications/` และ `cp training/module-02/solutions/api/requests.service.fake-repository.spec.ts apps/api/src/requests/` แล้วรันคำสั่งด้านบน | **Pass** — `Test Files  2 passed (2)` · `Tests  7 passed (7)` |
| 2 | เปิด `review-notifier.spec.ts` แล้วชี้ว่าตัวไหน Stub / Mock / Spy (ตารางด้านบน) | `configStub()` = Stub · `http` = Mock · `Logger.prototype.warn` = Spy |
| 3 | **แก้ App**: ใน `review-notifier.ts` ลบ 3 บรรทัด `if (!url) { return; }` แล้วรัน | **Fail** 1 test — `does not call the webhook when REVIEW_WEBHOOK_URL is not set` · `expected "vi.fn()" to not be called at all, but actually been called 1 times` (Vitest ไม่ type-check — `tsc` จะฟ้องด้วยว่า `url` อาจเป็น `undefined`) |
| 4 | คืนค่า แล้ว **แก้ App**: เอา `try { … } catch { … }` ออก ให้เหลือแค่ `await this.http.postJson(...)` + `if (!result.ok) …` แล้วรัน | **Fail** 1 test — `logs a warning but does not fail the review when the network call throws` · `promise rejected "Error: connect ECONNREFUSED" instead of resolving` → ถ้า Webhook ล่ม การ Approve จะล้มไปด้วย |
| 5 | คืนค่า → รัน | **Pass** 7/7 |
| 6 | **แก้ App**: ใน `requests.service.ts` ลบ `if (!updated) { throw new ConflictException('This request has already been reviewed'); }` แล้ว `npx vitest run fake-repository requests.service.spec` | **Fail** 1 test (จาก 4) — `lets only one of two simultaneous approvals win (the other gets 409)` · `expected TypeError: Cannot read properties of null… to be an instance of ConflictException` · **Test แบบ Mock เดิม 2 ข้อยัง Pass** — ไม่มีข้อไหนจำลองกรณีกดพร้อมกัน |
| 7 | คืนค่า → รัน | **Pass** 4/4 |
| 8 | **แก้ Fake**: ใน `requests.service.fake-repository.spec.ts` ตรง `// ลองทำ (Case 2)` เปลี่ยน `if (!row \|\| row.status !== 'PENDING') {` เป็น `if (!row) {` แล้วรัน | **Fail** 1 test — `expected [ { status: 'fulfilled', …(1) }, …(1) ] to have a length of 1 but got 2` → Fake ที่ไม่ทำตาม Contract ของของจริง (UPDATE … WHERE status = PENDING) ทำให้ Test ผิดไปด้วย |
| 9 | คืนค่า → `npx vitest run` (ทั้ง API) | **Pass** — `Test Files  6 passed (6)` · `Tests  17 passed (17)` (เดิม 4 ไฟล์ 10 tests) |
| 10 | (เสริม) `npm run test:cov` แล้วดูแถว `review-notifier.ts` | ก่อน copy: Lines **14.28%** · หลัง copy: Lines **100%** แต่ Branch **75%** (`Uncovered Line #s 21,42`) — บรรทัด 42 คือ `error instanceof Error ? … : String(error)` ฝั่ง "throw ของที่ไม่ใช่ Error" ยังไม่มี Test → ลองเขียนเพิ่ม: `http.postJson.mockRejectedValue('timeout')` แล้วตรวจ `'Webhook for REQ-0007 failed: timeout'` |

**สิ่งที่ได้เรียนรู้:**

- `Test.createTestingModule({ providers })` = DI container สำหรับ Test — ระบุว่า dependency ไหนใช้ของจริง ตัวไหนใช้ `useValue` · `overrideProvider()` เหมาะเมื่ออยาก import Module จริงแล้วเปลี่ยนแค่ตัวที่แตะ Network / Database
- **Mock** เหมาะกับ "ตรวจว่าส่งอะไรออกไป" (Webhook) · **Fake** เหมาะกับ "พฤติกรรมหลายขั้นที่ต้องสมจริง" (Conditional update / race) — ข้อ 6 Mock ไม่จับ แต่ Fake จับ
- Fake ต้องทำตาม Contract ของของจริง ไม่งั้นได้ "Test เขียวที่โกหก" (ข้อ 8) — Repository จริงยังต้องมี Integration test กับ Database (Module 3/7)
- Environment variable ใน NestJS = Stub `ConfigService` · เวลา = Stub `Clock` — ไม่มี Test ไหนต้อง `vi.stubEnv` หรือ `vi.useFakeTimers`

## เฉลย / คืนค่า

- เฉลยคือ 2 ไฟล์ใน `training/module-02/solutions/api/` — จบด้วย **Pass 7/7**
- คืนค่า App: `git checkout -- apps/api` → `git diff -- apps/api` ต้องว่าง
- ไฟล์ Test ที่ copy เข้าไป: ลบด้วย `rm apps/api/src/notifications/review-notifier.spec.ts apps/api/src/requests/requests.service.fake-repository.spec.ts` (หรือเก็บไว้ทำ [Case 5](5_case_coverage_to_sonarqube.md) ข้อ 7 ก่อน) — `git status --short apps` ต้องว่าง

---
ผลด้านบนใช้ Vitest 4.1.12, NestJS 12, Node 24, Windows 11 (Git Bash) · ก่อนหน้า: [Case 1](1_case_refactor_for_testability.md) · ถัดไป: [Case 3 — Web](3_case_web_msw.md)
