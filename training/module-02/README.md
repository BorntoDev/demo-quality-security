# Module 2 — Dependency Injection, Mocking & Coverage

## Hands-on (90 นาที) — เริ่มที่ [instructor-guide.md](instructor-guide.md)

| Case | หัวข้อ | Track | รันอย่างไร |
|---|---|---|---|
| [1](1_case_refactor_for_testability.md) | Refactor for Testability — Before (`new Date()`, `Math.random()`, `process.env`, `fetch`) / After (inject Clock, Random, Config, HttpClient) + Characterization tests · Stub vs Mock vs Fake | ทุกคน | `examples/` — `npm install && npm test` (31 tests, ไม่ต้องใช้ Database) |
| [2](2_case_nestjs_testing_module.md) | NestJS Testing Module — Mock `HttpClient` + Stub `ConfigService` (`ReviewNotifier`), Fake Repository + Stub `Clock` (`RequestsService`), `overrideProvider` | API | copy จาก `solutions/api/` เข้า `apps/api` |
| [3](3_case_web_msw.md) | MSW กับ `requestsApi` / `apiRequest` จริง · เวลา (`readSessionUser(token, now)`, fake timers) · Env (`vi.stubEnv`) | Web | copy จาก `solutions/web/` เข้า `apps/web` |
| [4](4_case_flutter_mockclient_fake.md) | `MockClient` + Fake (`InMemoryTokenStorage`) + `AppConfig` · แบบเดียวกันด้วย Mocktail · Coverage ของ Flutter | Mobile | copy จาก `solutions/mobile/` — **ยังไม่ได้รันจริง (Flutter 3.50.2)** |
| — | Moq / NSubstitute | .NET | [`training/dotnet/`](../dotnet/) |
| [5](5_case_coverage_to_sonarqube.md) | Coverage → SonarQube (ใช้ขั้นตอนของ [Module 4 Case 2](../module-04/2_case_sonarqube_read_issues.md) ข้อ 1–4 + คำสั่ง Windows/Git Bash) · Coverage 100% จาก Test ที่ไม่มี `expect` | ทุกคน | `test:cov` → Scan · `examples/` — `npm run cov:no-assertion` |

```text
training/module-02/
├── examples/                  # Project TS เล็ก ๆ (Vitest) — แยกจาก apps/
│   └── src/
│       ├── 01-overdue-reminder/   # before.ts · after.ts · characterization.test.ts · after.test.ts
│       └── 02-coverage-limits/    # sla-status.ts + Test 3 ชุด (no-assertion / weak / boundaries)
└── solutions/                 # ไฟล์ Test เฉลยของ Case 2–4 — copy เข้า apps/ ตอนทำ Lab แล้วลบออก
    ├── api/  web/  mobile/
```

## โครงสร้าง Layer ของ API

```text
RequestsController ──▶ RequestsService ──▶ RequestsRepository ──▶ PrismaService ──▶ PostgreSQL
   (HTTP, DTO)           (business flow)      (query เท่านั้น)         (ORM client)
                             │
                             ├──▶ Clock            (เวลา — แทนด้วยเวลาคงที่ได้)
                             └──▶ ReviewNotifier ──▶ HttpClient (webhook — แทนด้วย mock ได้)
```

ทุก dependency ถูก inject ผ่าน constructor ของ NestJS จึงแทนที่ใน test ได้ด้วย `Test.createTestingModule({ providers: [...] })`

| Dependency | ไฟล์ | วิธีแทนที่ใน test |
|---|---|---|
| Database | `src/prisma/prisma.service.ts` | `{ provide: PrismaService, useValue: prismaMock }` (ทดสอบ Repository) |
| Repository | `src/requests/requests.repository.ts` | `{ provide: RequestsRepository, useValue: { findById: vi.fn(), ... } }` |
| Date/Time | `src/common/clock/clock.ts` | `{ provide: Clock, useValue: { now: () => new Date('2026-01-01T00:00:00Z') } }` |
| HTTP Client | `src/common/http/http-client.ts` | `{ provide: HttpClient, useValue: { postJson: vi.fn() } }` (ทดสอบ `ReviewNotifier`) |
| Password hashing | `src/auth/password-hasher.ts` | fake ที่เร็วกว่า bcrypt |
| JWT | `@nestjs/jwt` `JwtService` | `{ provide: JwtService, useValue: { signAsync: vi.fn() } }` |
| Config | `ConfigService` | `{ provide: ConfigService, useValue: { get: vi.fn() } }` |

ตัวอย่างที่มีอยู่: `apps/api/src/requests/requests.service.spec.ts` (mock repository + clock + notifier)

## Web และ Mobile

| App | Dependency | วิธี mock |
|---|---|---|
| Web | Network (`fetch` → BFF `/api/*`) | **MSW** — `src/test/msw-server.ts` (`server.use(http.get(...))`) |
| Web | API client | `vi.mock('@/features/requests/api')` หรือส่ง `onSubmit` เป็น prop (เช่น `CreateRequestForm`) |
| Web | Router | `vi.mock('next/navigation')` |
| Mobile | HTTP | `MockClient` จาก `package:http/testing.dart` → `ApiClient(httpClient: ...)` |
| Mobile | Repository | `FakeRequestsRepository` (`test/helpers/test_app.dart`) ผ่าน `Provider` |
| Mobile | Token storage | `InMemoryTokenStorage` |

## Coverage

```bash
cd apps/api    && npm run test:cov        # coverage/lcov.info + coverage/index.html
cd apps/web    && npm run test:cov
cd apps/mobile && flutter test --coverage # coverage/lcov.info
```

ไฟล์ `lcov.info` ใช้ส่งให้ SonarQube ได้ (ดู `sonar-project.properties` ที่ root) — ขั้นตอนเต็มใน [Case 5](5_case_coverage_to_sonarqube.md) · Flutter: SonarQube Community Build ไม่รองรับ Dart → ดู `lcov.info` ในเครื่อง (`genhtml`)
