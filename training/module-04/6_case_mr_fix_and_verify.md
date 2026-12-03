# Case 6 — MR RMS-142: fix it, re-run tests and analysis, decide merge (4.4 Merge Request Workshop, ตอนที่ 3)

**ทดสอบ / ทำอะไร:** เริ่มจาก **Fail** — Regression test ตาม Requirement (ที่ Reviewer ขอใน Case 5) Fail 6 ข้อบน MR → แก้โค้ด → **Pass** ทั้ง Test, Lint และ SonarQube Quality Gate แล้วตัดสินว่าพร้อม Merge หรือยัง

**ไฟล์:**
- `apps/api/test/overdue-requests.e2e-spec.ts` — e2e test ของ RMS-142 (มาจาก `workshop/overdue-requests.tests.patch`, มี comment `👉 ลองทำ (Case 6)` บอกว่าแต่ละ test จับอะไรและควรแก้ที่ไหน — **ไม่ต้องแก้ไฟล์นี้**)
- ไฟล์ที่ต้องแก้: `apps/api/src/requests/requests.controller.ts`, `requests.service.ts`, `requests.repository.ts` (+ DTO ใหม่ใน `dto/`)
- เฉลย: `training/module-04/workshop/overdue-requests.solution.patch`

**ต้องมีก่อน:** PostgreSQL + demo seed (`docker compose up -d postgres`, แล้วใน `apps/api`: `npm run db:seed`, ใช้ `.env` จาก `.env.example`) · working tree สะอาด

**รัน:**
```bash
bash training/module-04/workshop/start-workshop.sh --tests      # branch workshop/m04-overdue-requests-fix
cd apps/api
npm run test:e2e                     # ต้องมี PostgreSQL + seed
npm run lint && npm test
npm run test:cov && npm run lint:report   # แล้ว Scan version 1.1.0 ตาม Case 4
```

## ลองทำ

1. `bash training/module-04/workshop/start-workshop.sh --tests` → `[ok] Created workshop/m04-overdue-requests-fix (MR + regression tests)`
2. `npm run test:e2e` → **Fail**:
   ```text
   × returns 403 for a USER — the review queue shows other people’s requests
   × returns 400 when days=abc   (… days=0, days=31, days=2.5)
   × returns only PENDING requests that waited at least N days, oldest first
   Error: expected 403 "Forbidden", got 200 "OK"
   Error: expected 400 "Bad Request", got 200 "OK"
   AssertionError: expected 'REJECTED' to be 'PENDING'
   Tests  6 failed | 4 passed (10)
   ```
   (ถ้า database มี perf seed ข้อสุดท้ายจะ Fail ด้วย `expected 7409 to be less than or equal to 50`)
3. แก้ทีละ test ตาม comment `👉 ลองทำ (Case 6)` ในไฟล์ e2e — รัน `npm run test:e2e` ซ้ำหลังแก้แต่ละเรื่อง
   - 403 → `@Roles(Role.ADMIN)` ที่ controller + ตรวจ role ใน service
   - 400 → DTO `days` (`@Type(() => Number) @IsInt() @Min(1) @Max(30)`, default 3) และใช้ `@Query() query: …Dto`
   - เฉพาะ PENDING / เก่าก่อน / ≤ 50 → query ใน repository: `where status = PENDING AND createdAt <= cutoff`, `orderBy createdAt asc`, `take 50`
   - ใช้ `this.clock.now()` แทน `Date.now()` และเพิ่ม unit test ของ service / rule ใหม่ (Coverage on New Code)
4. หมดเวลา / อยากเทียบ: `git stash` แล้ว `bash training/module-04/workshop/start-workshop.sh --solution` → `git diff HEAD~1` คือการแก้ทั้งหมด
5. บน branch ที่แก้เสร็จ (หรือ branch เฉลย) → **Pass**: `npm run test:e2e` → `Tests  10 passed (10)` · `npm test` → `Tests  14 passed (14)` (เฉลย) · `npm run lint` → 0 problems
6. Scan version 1.1.0 → Quality Gate **Passed**: New issues 0, Coverage **83.3%** บน 10 New Lines to cover, Duplications 0.0%
7. ตรวจความพร้อมก่อน Merge (Checklist หมวด 10): Blocking ถูกแก้และ Thread resolve · Test + Lint + Gate ผ่านหลังการแก้ครั้งล่าสุด · Approve (GitLab Free: ไม่บังคับ — ทีมตกลงกติกาเอง) → ตัดสิน Merge / Request changes (**ไม่ต้อง merge จริง**)

## ผลที่ควรเห็น

| ตรวจ | MR (Starter) | แก้แค่ที่เครื่องมือบอก (Case 5) | Reference Solution |
|---|---|---|---|
| `npm run lint` | **2 errors** | 0 | 0 |
| `npm test` (unit) | 10 passed | 10 passed | 14 passed |
| `npm run test:e2e` | **6 failed** / 4 passed | **6 failed** / 4 passed | 10 passed |
| Quality Gate (New Code) | **Failed** — 3 new issues | **Passed** | **Passed** — Coverage 83.3% |
| `GET /api/requests/overdue` (perf seed 10,000) | 7,336 items (รวม REJECTED 1,486), 2.8 MB, median 0.17–0.28 s | (query เดิม) | 50 items, 18 KB, median ~0.02 s |

ตัวเลขเวลามาจาก cloud sandbox ของการเตรียมงาน (`node dist/main.js`, 7 ครั้ง × 2 รอบ) ใช้เทียบเชิงลำดับขนาดเท่านั้น — การวัดจริงอยู่ใน Module 8

## เฉลย / คืนค่า

`overdue-requests.solution.patch` (7 ไฟล์ + tests patch 1 ไฟล์):

| ไฟล์ | การเปลี่ยนแปลง |
|---|---|
| `domain/overdue.ts` (ใหม่) | `OVERDUE_LIMITS` (default 3, 1–30, max 50) + `overdueCutoff(now, days)` pure function |
| `dto/overdue-requests-query.dto.ts` (ใหม่) | `days` → `@Type(() => Number) @IsInt @Min(1) @Max(30)` default 3 |
| `requests.controller.ts` | `@Roles(Role.ADMIN)`, `@CurrentUser()`, DTO, Swagger decorators |
| `requests.service.ts` | `listOverdue(actor, days)`: ไม่ใช่ ADMIN → `ForbiddenException`; ใช้ `Clock`; map ด้วย `toRequestResponse` |
| `requests.repository.ts` | `findAll()` → `findPendingCreatedBefore(cutoff, limit)` — filter / sort / `take` ใน PostgreSQL |
| `domain/overdue.spec.ts`, `requests.service.overdue.spec.ts` (ใหม่) | Unit: cutoff, ADMIN → repository ถูกเรียกด้วย cutoff + 50, USER → 403 |

```ts
// requests.repository.ts (เฉลย)
findPendingCreatedBefore(cutoff: Date, limit: number): Promise<RequestWithUsers[]> {
  return this.prisma.request.findMany({
    where: { status: RequestStatus.PENDING, createdAt: { lte: cutoff } },
    include: requestInclude,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    take: limit,
  });
}
```

ทำไมตรวจสิทธิ์ทั้ง `@Roles()` และใน Service: RMS ตรวจซ้ำใน Service ทุก method (comment หัว `RequestsService`) — ถ้ามีผู้เรียก Service ทางอื่น สิทธิ์ยังถูกบังคับ

คืนค่า: `git switch <branch ที่ clone มา>` แล้ว `git branch -D workshop/m04-overdue-requests workshop/m04-overdue-requests-fix workshop/m04-overdue-requests-solution` · SonarQube: ลบ project ของตัวเองที่ Administration → Projects

> Verified ในการเตรียมงาน (cloud sandbox, PostgreSQL 18 + demo seed, SonarQube Community Build 26.11): ข้อ 1, 2, 4, 5, 6 ตามผลที่แสดง · ขั้นตอน GitLab ยังไม่ได้ทดสอบบน GitLab จริง
