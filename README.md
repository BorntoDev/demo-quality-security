# Request Management System — Training Demo

ระบบ "คำร้องขออนุมัติ" สำหรับหลักสูตร **Software Quality & Security Fundamentals** (2 วัน)
User สร้างคำร้อง → Admin อนุมัติ (Approve) หรือปฏิเสธพร้อมเหตุผล (Reject) — ใช้งานได้ทั้ง Web และ Mobile ผ่าน Backend API เดียวกัน

> ⚠️ **Local training environment เท่านั้น** — ค่าใน `.env.example`, demo accounts และ demo password ห้ามนำไปใช้กับระบบจริง

| | Technology |
|---|---|
| Web | Next.js 16 (App Router) · React 19 · TypeScript 6 · Tailwind CSS 4 · Lucide |
| Mobile | Flutter 3.50 · Dart 3.14 · provider · http · flutter_secure_storage |
| API | NestJS 12 (ESM) · Prisma 7 · PostgreSQL 18 · JWT · Swagger / OpenAPI |
| Test | Vitest · React Testing Library · MSW · Playwright · flutter_test · integration_test |
| Infra | Docker Compose · GitLab (MR template, CI pipelines ใน Module 7) · SonarQube properties |

รายละเอียด Architecture, Database schema, API และ Milestones อยู่ใน [PROJECT_PLAN.md](PROJECT_PLAN.md)

## Project structure

```text
.
├── apps/
│   ├── api/          NestJS API — src/{auth,requests,dashboard,health,...}, prisma/ (schema, migrations, seed)
│   ├── web/          Next.js — src/{app,features,components,lib}, e2e/ (Playwright)
│   └── mobile/       Flutter — lib/{core,features}, test/, integration_test/
├── performance/      k6 scripts (smoke / load / stress / soak), benchmark harness (stack rms-perf: 4100 / 5532), scale-out overlay (nginx)
├── training/         เนื้อหาประกอบ Module 1–8 (+ Module 3 refactoring demo)
├── docs/             design-system.md
├── .gitlab/          Merge Request template
├── docker-compose.yml
├── sonar-project.properties
└── .env.example
```

## Quick start (Docker — แนะนำสำหรับห้องเรียน)

ต้องมี: Docker Desktop (หรือ Docker Engine + Compose v2)

```bash
cp .env.example .env                                   # ค่าเริ่มต้นสำหรับ local
docker compose up -d --build                           # postgres + api + web (migration รันอัตโนมัติ)
docker compose run --rm api-tools npm run db:seed      # demo accounts + ข้อมูลตัวอย่าง
```

| URL | |
|---|---|
| Web application | http://localhost:3000 |
| API | http://localhost:4000/api |
| Swagger UI (API docs) | http://localhost:4000/api/docs |
| OpenAPI JSON | http://localhost:4000/api/docs-json |
| Health check | http://localhost:4000/api/health |
| PostgreSQL | `localhost:5432` (user/password/db ตาม `.env`) |

### Demo accounts (local only)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | ค่า `SEED_DEMO_PASSWORD` ใน `.env` (ค่าเริ่มต้น `Password123!`) |
| User | `user@example.com` | 〃 |
| User 2 | `user2@example.com` | 〃 |

### คำสั่ง Docker ที่ใช้บ่อย

```bash
docker compose ps                                         # สถานะ container
docker compose logs -f api web                            # ดู log
docker compose run --rm api-tools npm run db:reset        # ล้างฐานข้อมูล + migrate + seed ใหม่ (ใช้ในห้องเรียน)
docker compose run --rm api-tools npm run db:seed:perf    # ข้อมูลจำนวนมากสำหรับ Module 8
docker compose down                                       # หยุด (ข้อมูลยังอยู่)
docker compose down -v                                    # หยุดและลบข้อมูลทั้งหมด
```

## Local development (แก้โค้ดแบบ hot reload)

ต้องมี: Node.js 24+, Docker (สำหรับ PostgreSQL), Flutter 3.50+ (สำหรับ mobile)

```bash
cp .env.example .env
docker compose up -d postgres

# API — http://localhost:4000/api
cd apps/api
cp .env.example .env
npm install                # รัน prisma generate อัตโนมัติ
npm run db:deploy          # apply migrations
npm run db:seed
npm run start:dev

# Web — http://localhost:3000  (terminal ใหม่)
cd apps/web
cp .env.example .env.local
npm install
npm run dev

# Mobile (terminal ใหม่)
cd apps/mobile
flutter pub get
flutter run                                                          # iOS simulator / desktop → http://localhost:4000/api
flutter run -d chrome --web-port 8080                                 # Flutter web (CORS อนุญาต :8080 ไว้แล้ว)
flutter run --dart-define=API_BASE_URL=http://192.168.1.10:4000/api   # อุปกรณ์จริง (ใช้ IP ของเครื่อง)
```

Android emulator ใช้ `http://10.0.2.2:4000/api` โดยอัตโนมัติ (อนุญาต HTTP เฉพาะ debug build)

> ถ้ารัน API ด้วย Docker อยู่แล้ว ให้หยุด container `api`/`web` ก่อน (`docker compose stop api web`) เพื่อไม่ให้พอร์ตชนกัน

## คำสั่งของแต่ละ App

| | API (`apps/api`) | Web (`apps/web`) | Mobile (`apps/mobile`) |
|---|---|---|---|
| Dev | `npm run start:dev` | `npm run dev` | `flutter run` |
| Lint | `npm run lint` | `npm run lint` | `flutter analyze` |
| Type check | `npm run typecheck` | `npm run typecheck` | — |
| Unit / component test | `npm test` | `npm test` | `flutter test` |
| Coverage | `npm run test:cov` | `npm run test:cov` | `flutter test --coverage` |
| Integration / E2E | `npm run test:e2e` (ต้องมี DB + seed) | `npm run test:e2e` (ต้องรันระบบก่อน, ครั้งแรก `npx playwright install chromium`) | `flutter test integration_test -d <device>` |
| Security regression | `npm run test:security` (ต้องมี DB + seed — Module 7) | — | — |
| Build | `npm run build` | `npm run build` | `flutter build apk` / `flutter build web` |

### Database (`apps/api`)

| คำสั่ง | ทำอะไร |
|---|---|
| `npm run db:migrate -- --name <change>` | สร้าง migration ใหม่หลังแก้ `prisma/schema.prisma` |
| `npm run db:deploy` | Apply migrations ที่ยังไม่ได้รัน |
| `npm run db:seed` | Demo accounts + คำร้องตัวอย่าง (รันซ้ำได้ ไม่สร้างซ้ำ) |
| `npm run db:reset` | ลบทุกอย่าง → migrate → seed |
| `npm run db:seed:perf -- --users 200 --requests 100000` | ข้อมูลสำหรับ Performance Testing |
| `npm run db:studio` | Prisma Studio (ดูข้อมูลผ่าน browser) |

## Features

**User** — Dashboard (จำนวนคำร้องตามสถานะ + ล่าสุด) · สร้างคำร้อง · ดูรายการของตนเอง (ค้นหา, filter สถานะ, pagination) · ดูรายละเอียด + timeline การอนุมัติ

**Admin** — Dashboard ภาพรวม (คิวรออนุมัติ, approval rate) · ดูคำร้องทุกคน (ค้นหา, filter, pagination) · Approve / Reject พร้อมเหตุผล · คำร้องที่ดำเนินการแล้วทำซ้ำไม่ได้ (409)

**Security** — bcrypt · JWT (HS256, issuer/audience) · RBAC ตรวจที่ API ทุก endpoint · httpOnly cookie + BFF (web) · secure storage (mobile) · login rate limit · validation + whitelist · Helmet · CORS allowlist · error format เดียวกันทุก endpoint (ไม่เปิดเผย stack trace)

## Troubleshooting

| อาการ | วิธีแก้ |
|---|---|
| `Set JWT_SECRET in .env` ตอน `docker compose up` | ยังไม่ได้ `cp .env.example .env` |
| Port 3000 / 4000 / 5432 ถูกใช้อยู่ | เปลี่ยน `WEB_PORT`, `API_PORT`, `POSTGRES_PORT` ใน `.env` |
| Login ไม่ได้หลัง reset | รัน seed อีกครั้ง และตรวจ `SEED_DEMO_PASSWORD` |
| `Too many login attempts` | รอ 1 นาที หรือเพิ่ม `LOGIN_RATE_LIMIT_PER_MINUTE` |
| Prisma แนะนำให้ upgrade เป็น 8.x | ไม่ต้อง upgrade — project ใช้ Prisma 7 (8.x ยังเป็น pre-release) |
| Playwright: `Executable doesn't exist` | `cd apps/web && npx playwright install chromium` |
| Flutter web เรียก API ไม่ได้ (CORS) | เพิ่ม origin ใน `CORS_ORIGINS` (เช่น `http://localhost:8080`) |
| Android emulator เรียก API ไม่ได้ | ใช้ `10.0.2.2` (ค่าเริ่มต้นอยู่แล้ว) และตรวจว่า API รันอยู่ |

## Training

ดู [training/README.md](training/README.md) — สรุปว่าแต่ละ Module ใช้ส่วนไหนของระบบ
