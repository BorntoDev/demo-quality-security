# Module 2 — Dependency Injection, Mocking & Coverage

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

ไฟล์ `lcov.info` ใช้ส่งให้ SonarQube ได้ (ดู `sonar-project.properties` ที่ root)
