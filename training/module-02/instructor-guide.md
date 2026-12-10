# Module 2 — Instructor Guide (90 นาที: DI / Mock ~60 นาที + Coverage → SonarQube ~30 นาที)

> Verified = รันจริงตามขั้นตอนในเอกสารบน Windows 11 + Git Bash, Node 24, Docker Desktop · **Flutter ยังไม่ได้รันจริง (ต้องใช้ Flutter 3.50.2)** — ส่วนที่ยังไม่ได้ทดสอบระบุไว้ตรงจุดนั้น

## ลำดับการสอน

| เวลา | หัวข้อ | สิ่งที่ทำ | ใช้ |
|---|---|---|---|
| 0:00–0:10 | 2.1 DI, Mock vs Stub vs Fake, แยก Logic ออกจาก I/O | วาด Layer ของ RMS (README) → ตาราง [Mock vs Stub vs Fake](#mock-vs-stub-vs-fake) → ถาม "ฟังก์ชันนี้ Test ยากเพราะอะไร" กับ `before.ts` | `README.md` · `examples/src/01-overdue-reminder/before.ts` |
| 0:10–0:30 | 2.3 Refactor for Testability (ทุกคนทำ) | Characterization test → แก้ Global ทีละตัวให้เห็น Flaky (ข้อ 3–5) → เปิด `after.ts` / `after.test.ts` → แก้ `>=` เป็น `>` | [Case 1](1_case_refactor_for_testability.md) |
| 0:30–0:55 | 2.2 Mock ตาม Track (แยกกลุ่ม) | API: Testing Module + Fake Repository · Web: MSW + time/env · Mobile: `MockClient` + Fake (+ Mocktail) · .NET: Moq / NSubstitute | [Case 2](2_case_nestjs_testing_module.md) · [Case 3](3_case_web_msw.md) · [Case 4](4_case_flutter_mockclient_fake.md) · [`training/dotnet/`](../dotnet/) |
| 0:55–1:00 | สรุปช่วง DI | แต่ละกลุ่มเล่า 1 อย่างที่ Mock ไม่จับแต่ Fake / MSW จับได้ (หรือกลับกัน) | — |
| 1:00–1:25 | 2.4 Coverage → SonarQube | `test:cov` → Scan → อ่าน **Coverage อย่างเดียว** (27.9%) → เจาะไฟล์ `review-notifier.ts` → (ถ้ามีเวลา) Scan ซ้ำหลัง copy Test จาก Case 2/3 | [Case 5](5_case_coverage_to_sonarqube.md) ข้อ 1–8 |
| 1:25–1:30 | Coverage บอกอะไรไม่ได้ | `npm run cov:no-assertion` / `cov:weak` / `cov:boundaries` → 100% ทั้ง 3 ชุด → แก้ `>=` → มีแค่ชุด boundaries ที่ Fail | [Case 5](5_case_coverage_to_sonarqube.md) ข้อ 9–12 |

ถ้าเวลาไม่พอ: ตัด Case 1 ข้อ 10 และ Case 5 ข้อ 7–8 (Scan ซ้ำ ใช้เวลาประมาณ 4 นาทีบน Windows)

## แบ่งงานกับ Module 4 (ต้องตกลงกับผู้สอน Module 4 ก่อนวันสอน)

แผนคือ **Module 2 (เช้า Day 1) ทำ [Module 4 Case 2](../module-04/2_case_sonarqube_read_issues.md) ข้อ 1–4** (เปิด SonarQube → Token → `test:cov` + `lint:report` → Scan) แล้วอ่านแค่ **Coverage** · **Module 4 (บ่าย)** เปิด Server เดิม (`docker start rms-sonarqube`) แล้วข้ามไปอ่านเกรด / Triage Issue ได้เลย

- [ ] ผู้สอน Module 4 รับทราบว่า Container `rms-sonarqube` และ Token ถูกสร้างไว้แล้วตั้งแต่เช้า — ไม่ต้องทำข้อ 1–4 ซ้ำ (หรือทำซ้ำเฉพาะคนที่เครื่องมีปัญหา)
- [ ] ตกลงเรื่องตัวเลข Coverage: ตาราง "ผลที่ควรเห็น" ของ Module 4 ใช้ **27.9%** — ถ้าผู้เรียนเก็บไฟล์ Test จาก Case 2/3 ไว้แล้ว Scan ซ้ำ ตัวเลขจะเป็น **33.4%** (Case 5 ข้อ 8) → ให้ลบไฟล์ที่ copy แล้ว Scan ใหม่ก่อน Module 4 หรือบอกผู้สอน Module 4 ว่าตัวเลขจะต่าง
- [ ] บอกผู้เรียนว่า **อย่า** `docker rm -f rms-sonarqube` ตอนจบ Module 2 (ข้อมูลหาย ต้องสร้าง Token ใหม่) — ใช้ `docker stop` ได้
- [ ] คำสั่ง Scan บน Windows (Git Bash) อยู่ใน Case 5 — Module 4 Case 2 ยังเขียนว่า "Windows (WSL): ยังไม่ได้ทดสอบ" ควรอ้างกลับมาที่ Case 5 (แจ้งผู้ดูแล Module 4 — Module 2 ไม่ได้แก้ไฟล์ของ Module 4)

## เตรียมก่อนวันสอน

- [ ] `main` ที่ผู้เรียน clone มี `training/module-02/` แล้ว
- [ ] `cd training/module-02/examples && npm install && npm test` → `Tests  31 passed (31)` (ไม่ต้องใช้ Database / Network)
- [ ] `cd apps/api && npm ci` · `cd apps/web && npm ci` (หรือ `npm run setup` ที่ Root) — `npx vitest run` ต้องได้ API `10 passed` · Web `27 passed`
- [ ] ผู้เรียนติดตั้ง Docker Desktop + `docker pull` 2 image ตาม [Module 4 Case 2 — เตรียมก่อนวันเรียน](../module-04/2_case_sonarqube_read_issues.md#เตรียมก่อนวันเรียน-แจ้งผู้เรียน) (RAM ว่าง ~2 GB)
- [ ] ให้ผู้เรียนรัน `docker run -d --name rms-sonarqube …` **ตอนต้น Module** (start 1–2 นาที) — พอถึง 2.4 Server พร้อมแล้ว · เครื่อง Disk ว่างน้อย เพิ่ม `-e SONAR_SEARCH_JAVAADDITIONALOPTS=-Dcluster.routing.allocation.disk.threshold_enabled=false`
- [ ] ผู้สอน Scan `main` ไว้ล่วงหน้า (project `request-management-system`, Coverage 27.9%) — ใช้เป็น fallback
- [ ] Track Flutter: **รัน Case 4 บน Flutter 3.50.2 ให้ผ่านก่อน** แล้วแก้ Output ในตาราง (ยังไม่ได้รันจริง) · ติดตั้ง `lcov` (`genhtml`) หรือ VS Code "Coverage Gutters"
- [ ] Track .NET: ตรวจว่า [`training/dotnet/`](../dotnet/) พร้อม (อีกทีมเป็นผู้ดูแล)

## Mock vs Stub vs Fake

ทั้งหมดเรียกรวมว่า **Test Double** (ตัวแทนของ dependency จริงใน Test) — ต่างกันที่ "Test ใช้มันทำอะไร"

| ชนิด | คืออะไร | Test ตรวจอะไร | ตัวอย่างใน RMS / Module 2 |
|---|---|---|---|
| **Dummy** | ส่งไปให้ครบ parameter ไม่ถูกใช้จริง | — | `{ provide: ReviewNotifier, useValue: { requestReviewed: vi.fn() } }` ใน `requests.service.visibility.spec.ts` (Test เรื่องสิทธิ์ ไม่สนใจ Notifier) |
| **Stub** | คืนค่าที่กำหนดไว้ล่วงหน้า | ผลลัพธ์ของโค้ดที่ถูกทดสอบ (ไม่ถาม Stub) | `{ provide: Clock, useValue: { now: () => NOW } }` · Stub `ConfigService.get()` → `REVIEW_WEBHOOK_URL` · MSW handler ที่คืน `HttpResponse.json(buildRequest())` · `StubRequestsRepository` (Flutter) |
| **Mock** | บันทึกการถูกเรียก ให้ Test ตรวจ | การเรียก: ครั้งไหน กี่ครั้ง ด้วยค่าอะไร | `repository.applyReview` ใน `requests.service.spec.ts` (`toHaveBeenCalledWith(7, {...})`) · `HttpClient.postJson` ใน `review-notifier.spec.ts` · `MockClient` ที่เก็บ `sent = request` (Flutter) · Moq `Verify` / NSubstitute `Received` (.NET) |
| **Spy** | หุ้มของจริง / method จริง แล้วบันทึกการเรียก | การเรียก (ของจริงอาจยังทำงาน) | `vi.spyOn(Logger.prototype, 'warn')` · `vi.spyOn(Math, 'random')` |
| **Fake** | Implementation ที่ทำงานได้จริงแต่มีทางลัด | สถานะหลังทำงาน | `InMemoryRequestsRepository` (Case 2) · `InMemoryTokenStorage` (Flutter) · `FakeClock.advanceHours()` · `RecordingWebhook` (Case 1) · MSW ทั้ง Server คือ Fake API |

คำถามชวนคุย: *"Mock เยอะ ๆ ผิดไหม?"* — Mock ที่ตรวจทุก call ทำให้ Test ผูกกับ Implementation (Module 3: Test Behavior, Not Implementation Detail) · ใช้ Mock กับ **side effect ที่ออกนอกระบบ** (Webhook, Email) · ใช้ Stub กับ "ข้อมูลเข้า" · ใช้ Fake เมื่อพฤติกรรมของ dependency สำคัญต่อผลลัพธ์ (Conditional update)

### Non-deterministic values — วิธีที่ใช้ในแต่ละ Track

| ค่า | API (NestJS) | Web (Next.js) | Mobile (Flutter) | examples/ (TS ล้วน) |
|---|---|---|---|---|
| เวลา | `Clock` (abstract class) → Stub `{ now: () => NOW }` | `readSessionUser(token, now = Date.now())` → ส่ง `now` · fallback `vi.useFakeTimers` + `vi.setSystemTime` | inject `DateTime Function()` หรือ `package:clock` (`withClock`) — `lib/` ไม่มี `DateTime.now()` | `deps.clock` · `FakeClock` |
| เลขสุ่ม | — (id จาก DB) | — | — | `deps.random` · characterization: `vi.spyOn(Math, 'random')` |
| Env var | Stub `ConfigService` | `vi.stubEnv` + `vi.unstubAllEnvs()` (`backendUrl`, `sessionCookieOptions`) | `--dart-define` / `debugDefaultTargetPlatformOverride` | `configFromEnv(env = process.env)` ส่ง Object ธรรมดา |
| HTTP | Mock `HttpClient` | MSW | `MockClient` | Mock / Fake `WebhookClient` · characterization: `vi.stubGlobal('fetch', …)` |

## Notes รายช่วง

### 2.1 (10 นาที)

- เริ่มจาก "Test ที่ผ่านวันนี้ พรุ่งนี้ Fail" — `before.ts` ใช้ `new Date()` ตรง ๆ: ถ้าไม่ Fake เวลา ค่า `waitedHours` เปลี่ยนทุกวัน (Case 1 ข้อ 3 — ตอนเขียนได้ 209)
- ชี้ Layer ของ API ใน README: Controller (HTTP) → Service (business flow) → Repository (query) — Business rule ที่เป็น pure function อยู่ใน `apps/api/src/requests/domain/` (`review.ts` รับ `now` เป็น parameter)

### 2.3 Case 1 (20 นาที)

- ให้ทุกคน (ทุก Track) ทำ — ไม่ต้องติดตั้งอะไรนอกจาก Node
- ข้อ 5 สำคัญ: ลบ `stubGlobal('fetch')` แล้ว Test "network fails" ยัง **ผ่าน** → Test ผ่านด้วยเหตุผลผิด
- ย้ำ: Refactor ทีละขั้น รัน Characterization ทุกขั้น · ไม่ต้องเปลี่ยน Caller (`sendOverdueReminderWithDefaults`)

### 2.2 แยก Track (25 นาที)

- API: ข้อ 6 เป็นจุดขาย — Test แบบ Mock เดิม 2 ข้อไม่จับการลบ `ConflictException` แต่ Fake Repository จับได้
- Web: ข้อ 2 — `onUnhandledRequest: 'error'` แต่ Test ยังผ่าน (ต้อง `--reporter=verbose` ถึงเห็น stderr)
- Flutter: ยังไม่ได้รันจริง — ถ้าไม่ได้ยืนยันบน 3.50.2 ให้ Demo จากโค้ด + snippet Mocktail แทน
- .NET: ใช้เอกสารของ [`training/dotnet/`](../dotnet/)

### 2.4 Case 5 (30 นาที)

- อ่านเฉพาะ **Coverage** — เกรด A–E / Issue / Triage เป็นของ Module 4
- อธิบายสูตร SonarQube: (บรรทัดที่รัน + เงื่อนไขที่รัน) ÷ (บรรทัดที่ต้อง cover + เงื่อนไขทั้งหมด) = (269 + 170) ÷ (972 + 602) = **27.9%**
- Quality Gate "Sonar way" วัด Coverage ≥ 80% บน **New Code** เท่านั้น — Code เก่าไม่ต้องไล่ให้ถึง 80% ในวันเดียว
- ปิดด้วย "Coverage บอกว่าบรรทัดถูก *รัน* ไม่ได้บอกว่าถูก *ตรวจ*" (ข้อ 9–12)

## Fallback

| ปัญหา | ทางแก้ |
|---|---|
| `npm install` ใน `examples/` ไม่ได้ (Network บริษัท) | ใช้เครื่องผู้สอนบนจอ · หรือ copy `node_modules` จาก `training/module-04/examples/` (dependency ชุดเดียวกัน) |
| Docker / SonarQube ไม่ขึ้น (RAM ไม่พอ) | ดูของผู้สอนบนจอ หรือจับคู่ · Coverage ยังดูได้ในเครื่อง: เปิด `apps/api/coverage/index.html` / `apps/web/coverage/index.html` |
| Elasticsearch ไม่ start (Disk ว่าง < 10%) | `docker rm -f rms-sonarqube` แล้วรันใหม่พร้อม `-e SONAR_SEARCH_JAVAADDITIONALOPTS=-Dcluster.routing.allocation.disk.threshold_enabled=false` (ใช้กับเครื่องอบรมเท่านั้น) |
| Scan ขึ้น `ENOENT: no such file or directory, open '/src/…'` | มีไฟล์ถูกเพิ่ม / ลบระหว่าง Scan (เช่น ลบไฟล์ Test ที่ copy ขณะ Scan) → รอให้ไฟล์นิ่งแล้ว Scan ใหม่ |
| Scan บน Windows ช้า (~4 นาที) | ปกติ (Docker bind mount ของ Windows) — เริ่ม Scan แล้วอธิบายสูตร Coverage ระหว่างรอ |
| `npm run test:cov` มี Test Fail | Vitest **ไม่เขียน** coverage report เมื่อมี Test Fail (`coverage.reportOnFailure` ค่าเริ่มต้น `false`) → SonarQube จะอ่าน `lcov.info` เก่า · แก้ Test ให้ผ่าน หรือคืนค่าโค้ดก่อน |
| Flutter version ไม่ตรง | Demo Case 4 จากโค้ด + เปิด `test/core/api_client_test.dart` ที่มีอยู่ |

### ปิดหลังจบ

```bash
docker stop rms-sonarqube     # Module 4 ใช้ต่อ: docker start rms-sonarqube
```

## Known Issues

- **Windows (Git Bash):** ESLint issue จาก `reports/eslint.json` จะ **ไม่ถูก import** (Scanner เตือน `No input file found for C:\…\apps\api\src\… No ESLint issues will be imported on this file.`) เพราะไฟล์เก็บ absolute path แบบ Windows แต่ Container เห็นเป็น `/src/…` — Coverage (`lcov.info` ที่เป็น relative path) import ได้ปกติ · Module 2 ใช้แค่ Coverage จึงไม่กระทบ
- `sonar-project.properties` ตั้ง `sonar.dart.lcov.reportPaths` ไว้ แต่ Community Build ไม่มี Dart analyzer → ไม่ถูกใช้
- SonarQube Community Build 26.11 ใช้ embedded H2 — สำหรับอบรมเท่านั้น
