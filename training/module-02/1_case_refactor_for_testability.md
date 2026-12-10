# Case 1 — Refactor for Testability: Before / After (ทุก Track · หัวข้อ 2.1–2.3)

| | |
|---|---|
| **ทดสอบอะไร** | ฟังก์ชัน `sendOverdueReminder()` — ถ้า Request รอเกิน **48 ชม.** ให้ POST แจ้งเตือนไปที่ Webhook · **Before** เรียก `process.env`, `new Date()`, `Math.random()`, `fetch()` ตรง ๆ → Test ต้อง "แก้ Global" · **After** รับ dependency ทาง parameter → Test ส่ง Stub / Mock / Fake ได้เลย พฤติกรรมเท่าเดิม |
| **ไฟล์ Test** | `training/module-02/examples/src/01-overdue-reminder/characterization.test.ts` (รันกับ **ทั้ง** Before และ After) · `after.test.ts` (Unit test ของ After) |
| **โค้ดที่ถูกทดสอบ** | `examples/src/01-overdue-reminder/before.ts` · `after.ts` |
| **รัน** | `cd training/module-02/examples && npm install && npm test` |

> ไม่ต้องใช้ Database / Docker / Network — Node 24+ อย่างเดียว · บรรทัดที่ให้แก้มีคอมเมนต์ `// ลองทำ (Case 1)` กำกับไว้แล้ว

## แนวคิดก่อนลงมือ (5 นาที)

**Dependency Injection (DI)** = โค้ดไม่ "หยิบ" ของที่ตัวเองไม่ได้เป็นเจ้าของเอง (เวลา, เลขสุ่ม, ค่า Config, Network, Database) แต่ให้คนเรียก "ส่งเข้ามา" — ใน Production ส่งของจริง ใน Test ส่งของปลอมที่ควบคุมได้

| Non-deterministic / I/O | Before (หยิบเอง) | After (รับเข้ามา) | ใน RMS จริง |
|---|---|---|---|
| เวลา | `new Date()` | `deps.clock.now()` | `Clock` — `apps/api/src/common/clock/clock.ts` · `readSessionUser(token, now = Date.now())` ใน Web |
| เลขสุ่ม | `Math.random()` | `deps.random()` | — (RMS ใช้ id จาก Database) |
| Environment Variable | `process.env.REMINDER_WEBHOOK_URL` | `deps.config.webhookUrl` (อ่าน env ครั้งเดียวใน `configFromEnv()`) | `ConfigService` ใน API · `AppConfig.fromEnvironment()` ใน Mobile |
| HTTP | `fetch(url, …)` | `deps.http.postJson(url, body)` | `HttpClient` → `ReviewNotifier` ใน API · `http.Client` ใน Mobile |

โครงของ `after.ts` แยก 3 ชั้น:

```text
decideReminder() / formatReminderId()   ← Business logic: pure function — ค่าเข้า → ค่าออก ไม่มี I/O
sendOverdueReminder(request, deps)      ← Orchestration: ลำดับขั้น + จัดการ Error, I/O ผ่าน deps เท่านั้น
createDefaultDeps()                     ← Composition root: ที่เดียวที่แตะ process.env / new Date() / Math.random / fetch
```

**Characterization test** = Test ที่เขียน *ก่อน* Refactor เพื่อ "จด" ว่าโค้ดทำอะไร *ตอนนี้* (แม้จะแปลก ๆ) — แล้วรันชุดเดิมกับโค้ดใหม่ ผ่านเหมือนเดิม = พฤติกรรมไม่เปลี่ยน (`describe.each([before, after])` แบบเดียวกับ Module 4 Case 1)

## ลองทำ

| # | ทำอะไร | ผลที่ต้องเห็น |
|---|---|---|
| 1 | รันคำสั่งด้านบน | **Pass** — `Test Files  5 passed (5)` · `Tests  31 passed (31)` (characterization 5 × 2 เวอร์ชัน = 10 · `after.test.ts` 13 · Case 5 อีก 8) |
| 2 | เปิด `before.ts` คู่กับ `characterization.test.ts` — นับว่า Test ต้อง "แก้ Global" กี่อย่าง | 4 อย่าง: `vi.useFakeTimers` + `vi.setSystemTime` · `vi.spyOn(Math, 'random')` · `vi.stubEnv` · `vi.stubGlobal('fetch', …)` — และ `afterEach` ต้องคืนค่าครบทุกอย่าง ไม่งั้นรั่วไป Test อื่น |
| 3 | **แก้ Test**: ใน `characterization.test.ts` ลบ 2 บรรทัด `vi.useFakeTimers(...)` / `vi.setSystemTime(NOW)` แล้ว `npx vitest run characterization` | **Fail** 4 tests (2 ข้อ × 2 เวอร์ชัน) — `does not remind before 48 hours` ได้ `sent: true` · `posts the reminder at exactly 48 hours`: `- "waitedHours": 48,` `+ "waitedHours": 209,` (ตัวเลขเปลี่ยนตามวันที่รัน — ตอนเขียนคือ 10 ธ.ค. 2026) → **ผลขึ้นกับวันที่รัน = Flaky** |
| 4 | คืนค่า แล้วลบบรรทัด `vi.spyOn(Math, 'random')...` แล้วรัน | **Fail** 2 tests — `- "reminderId": "RMD-123456",` `+ "reminderId": "RMD-635094",` (เลขสุ่มใหม่ทุกครั้ง) |
| 5 | คืนค่า แล้วลบบรรทัด `vi.stubGlobal('fetch', fetchMock);` แล้วรัน | **Fail** 4 tests — ยิง Network จริงไป `hooks.example.test` (โดเมน `.test` ไม่มีจริง) ได้ `"reason": "WEBHOOK_FAILED"`, `"status": 0` · สังเกต: Test `reports status 0 when the network call itself fails` ยัง **Pass** — ผ่านด้วยเหตุผลผิด (Network พังจริง ไม่ใช่ Mock) |
| 6 | คืนค่า → รัน | **Pass** `Tests  10 passed (10)` |
| 7 | เปิด `after.test.ts` — หา Stub / Mock / Fake (คอมเมนต์บอกไว้ทุกจุด) แล้วสังเกตว่า **ไม่มี** `useFakeTimers` / `stubEnv` / `stubGlobal` เลย | `buildDeps()` สร้าง Stub ทุกตัว + Mock `http` · Test ไหนสนใจอะไรก็ override แค่นั้น · `FakeClock.advanceHours()` จำลองเวลาผ่านไป 48 ชม. ได้ในมิลลิวินาที |
| 8 | **แก้ App**: ใน `after.ts` ตรง `// ลองทำ (Case 1)` เปลี่ยน `waitedHours >= OVERDUE_AFTER_HOURS` เป็น `>` แล้ว `npx vitest run src/01-overdue-reminder` | **Fail** 6 tests — Unit test 5 ข้อ (`exactly 48 h → overdue (48)`, `posts the event…`, `returns WEBHOOK_FAILED…`, `returns status 0…`, `starts reminding once the clock passes 48 hours…`) + Characterization ของ `after (default deps)` 1 ข้อ (`posts the reminder at exactly 48 hours`) · `Tests  6 failed \| 17 passed (23)` — ฝั่ง `before` ยัง Pass = พฤติกรรมของ After เปลี่ยนไปจาก Before แล้ว |
| 9 | แก้กลับเป็น `>=` → `npm test` | **Pass** `Tests  31 passed (31)` |
| 10 | (เสริม) ลอง Refactor `before.ts` เองทีละขั้นโดยรัน `npx vitest run characterization` ทุกขั้น: (1) ย้าย `process.env` ขึ้นไปเป็น parameter (2) แยก `decideReminder()` (3) รับ `clock` (4) รับ `random` (5) รับ `http` → เทียบกับ `after.ts` | Characterization ต้องเขียวทุกขั้น — แดงเมื่อไรย้อนขั้นล่าสุด |

**สิ่งที่ได้เรียนรู้:**

- โค้ดที่หยิบเวลา / เลขสุ่ม / env / Network เอง "Test ได้" ด้วยการแก้ Global แต่ Test จะผูกกับ *วิธีเขียน* (ต้องรู้ว่าใช้ `fetch`, `Math.random`) และลืมคืนค่าเมื่อไรก็รั่วข้าม Test (ข้อ 2–5)
- Test ที่ไม่ได้ควบคุม I/O อาจ **ผ่านด้วยเหตุผลผิด** (ข้อ 5) — อันตรายกว่า Test ที่ Fail
- แยก Business logic เป็น pure function (`decideReminder`) → Test ด้วยค่าธรรมดา ไม่ต้อง Mock อะไรเลย · ส่วน I/O เหลือแค่ "ท่อ" บาง ๆ ใน `sendOverdueReminder`
- Characterization test คือ "ตาข่าย" ตอน Refactor — ถ้าเปลี่ยนพฤติกรรมโดยไม่ตั้งใจ มันจับได้ทันที (ข้อ 8)
- Refactor แบบนี้ไม่ต้องเปลี่ยน Caller: `sendOverdueReminderWithDefaults(request)` มี signature เดิม

## Stub vs Mock vs Fake (ในไฟล์ `after.test.ts`)

| ชนิด | หน้าที่ | Test ตรวจอะไร | ในตัวอย่างนี้ |
|---|---|---|---|
| **Stub** | ตอบค่าที่กำหนดไว้ | ตรวจ *ผลลัพธ์* ของโค้ด ไม่ถาม Stub | `clock: { now: () => NOW }` · `random: () => 0.5` · `config: { webhookUrl }` |
| **Mock** | บันทึกว่าถูกเรียกอย่างไร | ตรวจ *การเรียก* (`toHaveBeenCalledWith`) | `http: { postJson: vi.fn() }` — ตรวจ URL + body ที่ส่ง |
| **Fake** | Implementation จริงแบบย่อ มีทางลัด | ตรวจ *สถานะ* ที่ Fake เก็บไว้ | `FakeClock` (เลื่อนเวลาได้) · `RecordingWebhook` (เก็บข้อความใน Array) |

เลือกใช้: อยากรู้ "ผลลัพธ์" → Stub · อยากรู้ "ส่งอะไรออกไป" (side effect) → Mock · ต้องการพฤติกรรมสมจริงหลายขั้น → Fake · ตารางเทียบกับโค้ด RMS อยู่ใน [instructor-guide.md](instructor-guide.md#mock-vs-stub-vs-fake)

## เฉลย / คืนค่า

- เฉลยคือ `after.ts` + `after.test.ts` — ทุกข้อจบด้วย **Pass 31/31**
- คืนค่า: `git checkout -- training/module-02/examples/src` แล้ว `npm test` → 31 passed

---
ผลด้านบนใช้ Vitest 4.1.12, Node 24, Windows 11 (Git Bash) · ถัดไป: [Case 2 — NestJS](2_case_nestjs_testing_module.md) · [Case 3 — Web](3_case_web_msw.md) · [Case 4 — Flutter](4_case_flutter_mockclient_fake.md)
