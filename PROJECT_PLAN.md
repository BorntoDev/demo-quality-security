# PROJECT PLAN — Request Management System (Training Demo)

เอกสารนี้คือแผนของ **Phase 1: Base Application** สำหรับหลักสูตร Software Quality & Security Fundamentals (2 วัน)
ระบบนี้เป็น "คำร้องขออนุมัติ" (Request) แบบง่าย: User สร้างคำร้อง → Admin อนุมัติหรือปฏิเสธ

> สถานะ: **Phase 1 เสร็จสมบูรณ์** (2 ธ.ค. 2026) — checklist ด้านล่างอัปเดตตามการ implement และการตรวจสอบจริง

---

## 1. Environment ที่ตรวจสอบก่อนเริ่ม

| รายการ | ผลที่พบ | การตัดสินใจ |
|---|---|---|
| Working directory | Git repo ใหม่ มีเพียง `README.md` | สร้าง monorepo ตามโครงสร้างที่กำหนด |
| Node.js / npm | Node 24.14 / npm 11.11 | ใช้ npm (มากับ Node ทุกเครื่อง ไม่ต้องติดตั้งเพิ่ม) |
| Docker | Docker Desktop 29.9 / Compose v5.7 | ใช้ Docker Compose สำหรับ PostgreSQL และรันทั้งระบบ |
| PostgreSQL | มีแค่ `psql` client | รัน PostgreSQL ผ่าน Docker |
| Flutter | ไม่ได้ติดตั้งบนเครื่อง | ใช้ container ที่มี Flutter 3.50.1 สำหรับ analyze / test / build web |

## 2. Technology Stack และ Version

เลือก **stable version ล่าสุดที่ toolchain รองรับร่วมกันได้จริง** (ไม่ใช่ latest tag เสมอไป)

| ส่วน | Technology | Version | เหตุผล |
|---|---|---|---|
| Runtime | Node.js | 24 LTS | LTS ปัจจุบัน |
| Language | TypeScript | 6.0.x | TypeScript 7 (native) ยังใช้กับ typescript-eslint / Nest CLI ไม่ได้ |
| Backend | NestJS | 12.x (ESM) | Version ปัจจุบัน; ESM เป็นค่า default |
| ORM | Prisma ORM + `@prisma/adapter-pg` | 7.10.x | Prisma 7 stable (tag `latest` ของ `prisma` ชี้ไป 8.0 RC จึง pin ไว้ที่ 7) |
| Database | PostgreSQL | 18 | Stable ล่าสุด |
| API Docs | `@nestjs/swagger` (OpenAPI 3) | 12.x | — |
| Auth | `@nestjs/jwt` + `bcryptjs` | 12.x / 3.x | JWT (HS256) + password hashing (pure JS ไม่ต้อง compile native) |
| Web | Next.js (App Router) + React | 16.4 / 19.3 | ไม่เปิด Cache Components เพื่อให้ rendering model เข้าใจง่ายสำหรับการสอน |
| Styling | Tailwind CSS | 4.3 | Design tokens ผ่าน CSS variables + `@theme` |
| Icons | lucide-react | latest 1.x | ตาม requirement |
| Mobile | Flutter / Dart | 3.50.x / 3.14 | Stable ล่าสุด |
| Mobile packages | `material_ui`, `http`, `provider`, `flutter_secure_storage`, `intl` | — | Package มาตรฐานที่ mock ได้ง่าย (Flutter 3.50 แยก Material เป็น `material_ui`) |
| Unit/Component test (API + Web) | Vitest + React Testing Library + MSW | 4.1 | Test runner ตัวเดียวทั้ง API และ Web (Nest 12 ใช้ Vitest เป็นค่า default) |
| E2E (Web) | Playwright | 1.x | — |
| Mobile test | `flutter_test`, `integration_test` | SDK | — |
| Lint | ESLint 9 (flat config) + typescript-eslint | — | ใช้ linter เดียวกันทั้ง API/Web และ SonarQube import report ได้ |
| Infra | Docker Compose | v2 spec | — |

## 3. Architecture

```text
┌──────────────┐  HTTPS/HTTP (cookie)  ┌──────────────────────┐  Bearer JWT   ┌──────────────────┐   SQL   ┌────────────┐
│  Browser      │ ────────────────────▶ │  Next.js (apps/web)   │ ────────────▶ │ NestJS (apps/api) │ ──────▶ │ PostgreSQL │
│  (React UI)   │ ◀──────────────────── │  BFF: /api/* proxy    │ ◀──────────── │ /api/*            │ ◀────── │            │
└──────────────┘                        └──────────────────────┘               └──────────────────┘         └────────────┘
┌──────────────┐                Bearer JWT (stored in secure storage)                ▲
│ Flutter app   │ ─────────────────────────────────────────────────────────────────┘
│ (apps/mobile) │
└──────────────┘
```

หลักการสำคัญ

1. **Backend คือ source of truth ของ security** — ตรวจ JWT, role และ ownership ทุก endpoint; UI ซ่อนปุ่มเพื่อ UX เท่านั้น
2. **Web ใช้ BFF pattern** — Browser ไม่เคยเห็น JWT; Next.js เก็บ token ใน `httpOnly` cookie และ proxy request ไปยัง API
   (`proxy.ts` ทำ optimistic route check ตาม role → redirect `/login` หรือ `/403`)
3. **Mobile เรียก API ตรง** ด้วย Bearer token ที่เก็บใน `flutter_secure_storage`
4. **แยก layer ชัดเจน** (Module 2): `Controller → Service → Repository → Prisma`; Business rules เป็น pure function ใน `domain/` (Module 1)
5. **Dependency ที่ mock ได้**: `PrismaService`, `Clock` (เวลา), `HttpClient` (webhook แจ้งผลการ review), `PasswordHasher`
6. **Trust boundaries** (Module 5): Internet ↔ Web/BFF, BFF ↔ API, Mobile ↔ API, API ↔ Database, API ↔ External webhook

### Backend structure (feature-based)

```text
apps/api/src/
├── main.ts / app.module.ts
├── config/                 # env validation (fail fast)
├── common/
│   ├── auth/               # JwtAuthGuard, RolesGuard, @Public, @Roles, @CurrentUser
│   ├── clock/              # Clock abstraction (mock เวลาได้)
│   ├── http/               # HttpClient abstraction (mock HTTP ได้)
│   ├── filters/            # Global exception filter → error format เดียวกันทุก endpoint
│   └── middleware/         # Request logging + x-request-id
├── prisma/                 # PrismaService / PrismaModule
├── health/                 # GET /api/health
├── auth/                   # login, me, PasswordHasher
├── users/                  # UsersRepository
├── requests/
│   ├── domain/             # pure business rules (validation, permissions, transitions, review)
│   ├── dto/
│   ├── requests.controller.ts / requests.service.ts / requests.repository.ts
├── dashboard/              # GET /api/dashboard/summary
└── notifications/          # ReviewNotifier (optional webhook)
```

## 4. Database Schema

```prisma
enum Role          { USER  ADMIN }
enum RequestStatus { PENDING  APPROVED  REJECTED }

model User {
  id           Int       @id @default(autoincrement())
  email        String    @unique
  name         String
  passwordHash String    @map("password_hash")
  role         Role      @default(USER)
  createdAt    DateTime  @default(now())   @map("created_at")
  updatedAt    DateTime  @updatedAt        @map("updated_at")
  requests     Request[] @relation("RequestCreatedBy")
  reviews      Request[] @relation("RequestReviewedBy")
  @@map("users")
}

model Request {
  id              Int           @id @default(autoincrement())
  title           String        @db.VarChar(150)
  description     String        @db.VarChar(2000)
  status          RequestStatus @default(PENDING)
  createdById     Int           @map("created_by_id")
  reviewedById    Int?          @map("reviewed_by_id")
  rejectionReason String?       @map("rejection_reason") @db.VarChar(500)
  createdAt       DateTime      @default(now()) @map("created_at")
  updatedAt       DateTime      @updatedAt      @map("updated_at")
  reviewedAt      DateTime?     @map("reviewed_at")
  @@index([createdById, status])
  @@index([status, createdAt])
  @@map("requests")
}
```

- ID เป็น integer auto-increment (แสดงผลเป็น `REQ-0001`) — ความปลอดภัยมาจาก **authorization check** ไม่ใช่การเดา ID ไม่ได้ (เหมาะกับการสอน IDOR ใน Module 6)
- การ approve/reject ใช้ **conditional update** (`WHERE id = ? AND status = 'PENDING'`) กัน race condition และกันการดำเนินการซ้ำ

## 5. API Endpoints (prefix `/api`)

| Method | Path | Auth | Role | คำอธิบาย |
|---|---|---|---|---|
| GET | `/health` | — | — | Health check + DB connectivity |
| POST | `/auth/login` | — | — | Login → `accessToken` + user (rate limited) |
| GET | `/auth/me` | JWT | any | ข้อมูลผู้ใช้ปัจจุบัน |
| GET | `/requests` | JWT | any | รายการคำร้อง (USER = ของตนเอง, ADMIN = ทั้งหมด) + `search`, `status`, `page`, `pageSize`, `sort` |
| POST | `/requests` | JWT | USER | สร้างคำร้อง |
| GET | `/requests/:id` | JWT | owner / ADMIN | รายละเอียด (ไม่ใช่เจ้าของ → 404 เพื่อไม่เปิดเผยว่ามีอยู่) |
| POST | `/requests/:id/approve` | JWT | ADMIN | อนุมัติ (ไม่ใช่ PENDING → 409) |
| POST | `/requests/:id/reject` | JWT | ADMIN | ปฏิเสธ พร้อม `reason` (บังคับ) |
| GET | `/dashboard/summary` | JWT | any | จำนวนคำร้องแยกตามสถานะ (scope ตาม role) |

Swagger UI: `/api/docs` · OpenAPI JSON: `/api/docs-json`

**Error format เดียวกันทุก endpoint**

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "errors": { "title": "Title is required" },
  "path": "/api/requests",
  "requestId": "6f1c…",
  "timestamp": "2026-12-02T10:00:00.000Z"
}
```

## 6. UI Pages และ Component Structure

### Design language (ใช้ร่วมกัน Web + Flutter)

- Tokens: color palette (Soft Pink → Deep Burgundy), gradient 1–4, typography (Inter), spacing scale 4px, radius (sm 8 / md 12 / lg 16 / xl 24)
- Sidebar / Login hero = Gradient 4; brand accent = Gradient 2/3 (ใช้อย่างประหยัด); พื้นที่เนื้อหา = white / off-white
- Selected state = Soft Pink; Primary action = Crimson (contrast 4.6:1 กับสีขาว ผ่าน WCAG AA)
- Status: Pending = Amber + ไอคอนนาฬิกา, Approved = Green + ไอคอนถูก, Rejected = Red + ไอคอนกากบาท (ไม่สื่อความหมายด้วยสีอย่างเดียว)

### Web (Next.js)

| Route | หน้า | Role |
|---|---|---|
| `/login` | Login (hero gradient 4) | public |
| `/dashboard` | Summary cards + คำร้องล่าสุด | USER |
| `/requests` | My Requests (search, filter, pagination) | USER |
| `/requests/new` | Create Request form | USER |
| `/requests/[id]` | Request Detail + timeline สถานะ | USER (owner) |
| `/admin` | Admin Dashboard (ภาพรวม + คิวรออนุมัติ) | ADMIN |
| `/admin/requests` | Manage Requests | ADMIN |
| `/admin/requests/[id]` | Admin Request Detail + Approve/Reject | ADMIN |
| `/403` | Access Denied | — |
| (อื่น ๆ) | Not Found / 404 | — |

```text
apps/web/src/
├── app/                      # routes เท่านั้น (บาง ๆ) + BFF route handlers
│   ├── api/auth/{login,logout}/route.ts
│   └── api/[...path]/route.ts      # BFF proxy → NestJS
├── proxy.ts                  # optimistic route guard (role-based redirect)
├── components/ui/            # Button, Input, Textarea, Card, Badge, Alert, Spinner, EmptyState, Pagination…
├── components/layout/        # AppShell, Sidebar, Header
├── features/
│   ├── auth/                 # login form, session helpers
│   ├── requests/             # api client, validation, hooks, components (form, table, detail, review actions)
│   └── dashboard/            # summary cards, user/admin dashboard
└── lib/                      # http client (ApiError), formatters, cn()
```

### Mobile (Flutter)

| Screen | Role |
|---|---|
| Login | public |
| Dashboard (summary) | USER / ADMIN |
| Request List (search + filter) | USER (ของตนเอง) / ADMIN (ทั้งหมด) |
| Create Request | USER |
| Request Detail | owner / ADMIN |
| Admin Approval (คิว PENDING + approve/reject) | ADMIN |
| Profile / Logout | ทุก role |

```text
apps/mobile/lib/
├── main.dart / app.dart
├── core/ (config, theme tokens, network ApiClient, storage)
└── features/ (auth, requests, dashboard, admin, profile)
```

## 7. Frontend behavior ที่ต้องรองรับ (Module 3)

- Validation: Title/Description required, ไม่รับ whitespace อย่างเดียว, field-level error (`Title is required`) พร้อม `role="alert"`, ไม่เรียก API ถ้าไม่ผ่าน
- Conditional rendering: ปุ่ม Approve/Reject แสดงเฉพาะ ADMIN + PENDING
- API states: idle / loading / success / error / empty; disable ปุ่มระหว่าง submit; error message ที่ผู้ใช้เข้าใจได้
- Testability: semantic HTML, label ผูกกับ input, accessible name ของปุ่ม, API client แยกจาก component, inject dependency ผ่าน props/provider

## 8. Milestones & Checklist

### M0 — Planning
- [x] ตรวจสอบ environment และ version ที่เข้ากันได้
- [x] เขียน PROJECT_PLAN.md

### M1 — Monorepo skeleton & infrastructure
- [x] โครงสร้างโฟลเดอร์ `apps/`, `performance/`, `training/module-01..08`
- [x] `.gitignore`, `.env.example`, `docker-compose.yml` (PostgreSQL + healthcheck)

### M2 — API foundation
- [x] NestJS 12 project, strict TypeScript, ESLint, Vitest
- [x] Env validation, PrismaService, Prisma schema + migration
- [x] Global exception filter, request logging, helmet, CORS, health check
- [x] Swagger documentation
- [x] Seed script (idempotent) + perf seed + reset

### M3 — Authentication & Authorization
- [x] Login (bcrypt), JWT, `/auth/me`, login rate limit
- [x] Global JwtAuthGuard + RolesGuard + decorators

### M4 — Request workflow
- [x] Domain rules (pure functions) + baseline unit tests
- [x] Repository / Service / Controller (list, detail, create, approve, reject)
- [x] Dashboard summary
- [x] Review notifier (HttpClient) + Clock

### M5 — Web application
- [x] Design tokens + UI components
- [x] BFF (login/logout/proxy) + proxy.ts route guard
- [x] User pages: Dashboard, My Requests, Create, Detail
- [x] Admin pages: Dashboard, Manage, Detail + Approve/Reject
- [x] 403 / 404
- [x] Vitest + RTL + MSW setup, baseline tests; Playwright config + smoke test

### M6 — Mobile application
- [x] Theme tokens ตรงกับ Web
- [x] ApiClient + repositories + secure token storage
- [x] Screens: Login, Dashboard, Request List, Create, Detail, Admin Approval, Profile/Logout
- [x] Widget test baseline + integration_test skeleton

### M7 — Docker & Performance readiness
- [x] Dockerfile (API, Web) แบบ multi-stage
- [x] Compose: CPU/Memory ปรับได้ผ่าน env, `api-tools` สำหรับ seed/reset
- [x] `performance/` override สำหรับ scale หลาย instance + nginx load balancer, k6 smoke

### M8 — Training scaffolding & Documentation
- [x] `training/module-01..08` README + Module 3 Before/After refactoring demo
- [x] SonarQube project properties, GitLab MR template, CI starter (ไม่ใช่ pipeline เต็ม)
- [x] README: setup, run, demo accounts, URLs

### Verification (ทุก milestone)
- [x] Lint / Type check / Build (API, Web) · `flutter analyze` / `flutter test`
- [x] Smoke test API (curl) + E2E flow: User create → Admin approve → Approved
- [x] Docker Compose ทั้งระบบขึ้นได้จริง

## 9. การตัดสินใจระหว่าง Implement

| เรื่อง | การตัดสินใจ | เหตุผล |
|---|---|---|
| Prisma generator | กำหนด `moduleFormat = "esm"` และ `importFileExtension = "js"` ชัดเจน | ใน Docker `prisma generate` รันก่อนมี `tsconfig.json` ทำให้เดาเป็น `.ts` แล้ว API start ไม่ได้ |
| `@testing-library/jest-dom` | ใช้ 6.x | 8.x ต้องการ Vitest 5 แต่ Nest 12 template ใช้ Vitest 4 |
| ESLint | 9.x ทั้ง API และ Web | plugin ใน `eslint-config-next` (react, import, jsx-a11y) ยังรองรับถึง ESLint 9 |
| Validation ฝั่ง API | DTO (class-validator) ที่ trust boundary + domain invariant ใน `decideReview()` | ข้อความเดียวกับ Web/Mobile (`Title is required`) |
| Web data fetching | Client components + `useApiQuery` (state ชัดเจน: loading / success / error) | ทดสอบด้วย RTL + MSW ได้ง่าย |
| nginx load balancer | `server api:4000 resolve` + resolver ของ Docker | resolve ครั้งเดียวตอน start จะได้ replica เดียว |
| Contrast | วัดจริงตามสูตร WCAG — Crimson บนขาว 4.6:1 | ปรับข้อความบนพื้นชมพูอ่อนให้ใช้ Burgundy |

## 10. ผลการตรวจสอบ (Verification)

| รายการ | ผล |
|---|---|
| API: lint · typecheck · build | ผ่าน |
| API: unit tests / e2e (DB จริง) | 7 / 7 · 4 / 4 |
| API smoke (curl): auth, validation, mass assignment, IDOR → 404, role → 403, review ซ้ำ → 409, `alg: none` / tampered JWT → 401 | ผ่านทั้งหมด |
| Web: lint · typecheck · `next build` | ผ่าน |
| Web: component tests | 12 / 12 |
| Web: Playwright smoke (desktop + mobile viewport) | 4 / 4 |
| Web: E2E flow (User create → Admin approve → Approved, reject + เหตุผล, 403, 404) | ผ่าน |
| Mobile: `flutter analyze` · `flutter test` | No issues · 7 / 7 |
| Mobile: flow เต็มบน Flutter web build (login, validation, create, admin approve) ผ่าน semantics tree | ผ่าน |
| Docker Compose (fresh volume): up → migrate → seed → reset | ผ่าน |
| Swagger UI (browser, Helmet CSP) | แสดงผลได้ ไม่มี console error |
| k6 smoke (4 endpoints) · perf seed 5,000 requests · scale `api=3` หลัง nginx | ผ่าน · 0.6 วินาที · กระจาย 3/3/3 |
| Module 3 refactoring demo | 4 passed (Before + After) · anti-pattern fail กับ After ตามที่ตั้งใจ |

## 11. Known issues / ข้อจำกัด

- Mobile ตรวจสอบด้วย Flutter 3.50.1 ใน container (analyze, test, build web + flow ผ่าน browser) — ยังไม่ได้รันบน Android emulator / iOS simulator / อุปกรณ์จริง และยังไม่ได้รัน `integration_test`
- Web ยังไม่มี Content-Security-Policy header (Next.js ต้องใช้ nonce) — เหมาะเป็นหัวข้อ Module 6
- JWT แบบ stateless: logout ลบ token ฝั่ง client เท่านั้น (อภิปรายใน Module 5)
- Login rate limit นับตาม IP ที่ API เห็น — ผู้ใช้ web ทุกคนผ่าน IP ของ BFF
- ESLint 9 (npm แจ้ง deprecated) — อัปเกรดเป็น 10 เมื่อ `eslint-config-next` รองรับ
- `prisma` บน npm tag `latest` คือ 8.0 RC — project pin 7.10 และซ่อนข้อความแนะนำ upgrade (`PRISMA_HIDE_UPDATE_MESSAGE`)

## 12. Out of scope (Phase 1)

Lab solutions, complete test suite, vulnerable application, complete GitLab CI pipeline, complete SonarQube quality gate, k6 test suite, production deployment
