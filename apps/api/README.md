# RMS API (NestJS)

```bash
cp .env.example .env          # ต้องมี PostgreSQL: docker compose up -d postgres (ที่ root)
npm install
npm run db:deploy && npm run db:seed
npm run start:dev             # http://localhost:4000/api · Swagger: /api/docs
```

| คำสั่ง | |
|---|---|
| `npm test` / `npm run test:cov` | Unit tests (`src/**/*.spec.ts`) |
| `npm run test:e2e` | Integration tests (`test/*.e2e-spec.ts`) — ใช้ฐานข้อมูลจริงจาก `DATABASE_URL` |
| `npm run test:security` | Security regression tests (`test/security/*.e2e-spec.ts`, Module 7) — ใช้ฐานข้อมูลจริงจาก `DATABASE_URL` + seed |
| `npm run lint` · `npm run typecheck` · `npm run build` | |
| `npm run db:migrate` · `db:seed` · `db:reset` · `db:seed:perf` · `db:studio` | Database |

## Structure

```text
src/
├── main.ts / app.module.ts / app.setup.ts (pipes, filters, helmet, CORS, swagger)
├── config/          env validation (fail fast)
├── common/          auth guards & decorators, Clock, HttpClient, exception filter, logging, validation, pagination
├── prisma/          PrismaService (driver adapter: pg)
├── auth/            login, /me, PasswordHasher, JWT config, rate limit
├── users/           UsersRepository
├── requests/        domain/ (pure rules) · dto/ · controller · service · repository · mapper
├── dashboard/       summary counts
├── notifications/   ReviewNotifier (optional webhook)
└── health/          GET /api/health
prisma/              schema.prisma · migrations/ · seed.ts · seed-performance.ts
```

Prisma 7 ต้องใช้ driver adapter (`@prisma/adapter-pg`) และสร้าง client ไว้ที่ `src/generated/prisma` (`npm install` / `npx prisma generate`)
