# Module 4 — Solutions (เปิดหลังทำ Workshop เสร็จ)

> ผลทุกตัวเลขในไฟล์นี้มาจากการรันจริงใน **cloud sandbox ของการเตรียมงาน** (2 vCPU, Node 24, PostgreSQL 18, SonarQube Community Build 26.11) ไม่ใช่เครื่องของผู้สอน — ตัวเลขเวลาบนเครื่องอื่นจะต่างออกไป

## 4.4 Workshop — Reference Review Comments

ตัวอย่าง comment ที่ควรได้ (ถ้อยคำต่างได้ แต่ควรมี *ปัญหา → ผลกระทบ → ข้อเสนอ*) — เลขบรรทัดอ้างอิง branch `workshop/m04-overdue-requests`

1. `requests.controller.ts:57` — **[Blocking]** Endpoint นี้ไม่มี `@Roles(Role.ADMIN)` และ `getOverdue()` ไม่รับ `actor` เลย → `user@example.com` เรียกได้และเห็นคำร้อง (title, description, e-mail) ของทุกคน ผิด AC4 และต่างจาก endpoint อื่นที่ตรวจสิทธิ์ใน Service ช่วยเพิ่ม `@Roles(Role.ADMIN)` + ตรวจ role ใน Service และ e2e test "USER → 403" ครับ
2. `requests.service.ts:60` — **[Blocking]** `r.status != 'APPROVED'` ทำให้ **REJECTED** ถูกนับเป็น overdue (demo seed: REQ ที่ถูก reject 10 และ 8 วันก่อนโผล่มา) AC1 ต้องการเฉพาะ PENDING — ใช้ `status: PENDING` ใน query
3. `requests.service.ts:56` — **[Blocking]** `days` ไม่ถูก validate: `?days=abc` → `NaN` → ได้ `[]` พร้อม 200 (ผู้ใช้ไม่รู้ว่าผิด), `?days=0`/ค่าลบคืนทุกรายการ, `?days=2.5` กลายเป็น 2, `31` ผ่าน AC2 ต้องตอบ 400 — ทำ DTO แบบ `ListRequestsQueryDto` (`@Type(() => Number) @IsInt() @Min(1) @Max(30)`)
4. `requests.repository.ts:56` + `requests.service.ts:57` — **[Blocking]** `findAll()` โหลดคำร้อง *ทุกสถานะของทุกคน* พร้อม user มา filter/sort ใน JavaScript และไม่มี limit (`limit = 50` ประกาศแต่ไม่ได้ใช้) — กับ perf seed 10,000 รายการ response มี 7,336 รายการ 2.8 MB ขอให้ filter + `orderBy` + `take` ใน Prisma (มี `@@index([status, createdAt])` อยู่แล้ว)
5. *(ทั้ง MR)* — **[Blocking]** ไม่มี Test ของ feature ใหม่ (มีแค่ `// TODO: add unit tests`) และ MR description ติ๊ก lint ผ่าน แต่ `npm run lint` fail 2 จุด ขอ unit test ของ rule/service และ e2e สำหรับ 403/400 ก่อน merge
6. `requests.service.ts:61` — **[Suggestion]** ใช้ `Date.now()` แทน `this.clock.now()` → test ต้องพึ่งเวลาจริง และไม่สอดคล้องกับ `review()` ที่ใช้ `Clock` (Module 2)
7. `requests.service.ts:53–66` — **[Suggestion]** `86400000` → `MS_PER_DAY`; `d`, `r`, `res`, `all` → `days`, `request`, `overdueRequests`; `if` ซ้อน 2 ชั้นรวมเป็นเงื่อนไขเดียวได้ (หรือหายไปเองเมื่อย้ายไป query)
8. `requests.controller.ts:57` — **[Suggestion]** ไม่มี `@ApiOperation` / `@ApiForbiddenResponse` / `@ApiBadRequestResponse` เหมือน endpoint อื่น → Swagger ไม่บอกเงื่อนไขของ API
9. `requests.service.ts:53` — **[Nitpick]** comment `// get overdue requests` ทวนชื่อ method — ลบได้ หรือเขียนว่า *ทำไม* แทน; ชื่อ `listOverdue` จะสอดคล้องกับ `list()`
10. `requests.service.ts:56` — **[Nitpick]** `parseInt` → `Number.parseInt` (SonarQube `S7773`) — หายไปเองเมื่อใช้ DTO

## 4.4 Workshop — Reference Solution

สร้าง branch: `bash training/module-04/workshop/start-workshop.sh --solution` (patch: [`workshop/overdue-requests.solution.patch`](workshop/overdue-requests.solution.patch) — 8 ไฟล์, +234 / −18)

| ไฟล์ | การเปลี่ยนแปลง | แก้ comment ข้อ |
|---|---|---|
| `domain/overdue.ts` (ใหม่) | `OVERDUE_LIMITS` (default 3, 1–30, max 50) + `overdueCutoff(now, days)` pure function | 6, 7 |
| `dto/overdue-requests-query.dto.ts` (ใหม่) | `days` → `@Type(() => Number) @IsInt @Min(1) @Max(30)` default 3 | 3, 10 |
| `requests.controller.ts` | `@Roles(Role.ADMIN)`, `@CurrentUser()`, DTO, Swagger decorators | 1, 8 |
| `requests.service.ts` | `listOverdue(actor, days)`: ตรวจ ADMIN → `ForbiddenException`, ใช้ `Clock`, map ด้วย `toRequestResponse` | 1, 6, 9 |
| `requests.repository.ts` | `findAll()` → `findPendingCreatedBefore(cutoff, limit)`: `where status=PENDING AND createdAt<=cutoff`, `orderBy createdAt asc, id asc`, `take 50` | 2, 4 |
| `domain/overdue.spec.ts`, `requests.service.overdue.spec.ts` (ใหม่) | Unit: cutoff, ADMIN → repository ถูกเรียกด้วย cutoff + 50, USER → 403 | 5 |
| `test/overdue-requests.e2e-spec.ts` (ใหม่) | e2e: USER → 403, `days` = abc/0/31/2.5 → 400, ADMIN `days=1` → เฉพาะ PENDING ≤ cutoff เรียงเก่า→ใหม่ ≤ 50 | 1, 2, 3, 5 |

```ts
// requests.service.ts (Reference Solution)
/** Admin review queue (RMS-142): pending requests waiting at least `days` days, oldest first. */
async listOverdue(actor: AuthUser, days: number): Promise<RequestResponseDto[]> {
  if (actor.role !== 'ADMIN') {
    throw new ForbiddenException('Only admins can list overdue requests');
  }

  const cutoff = overdueCutoff(this.clock.now(), days);
  const requests = await this.repository.findPendingCreatedBefore(
    cutoff,
    OVERDUE_LIMITS.MAX_RESULTS,
  );
  return requests.map(toRequestResponse);
}
```

```ts
// requests.repository.ts (Reference Solution)
findPendingCreatedBefore(cutoff: Date, limit: number): Promise<RequestWithUsers[]> {
  return this.prisma.request.findMany({
    where: { status: RequestStatus.PENDING, createdAt: { lte: cutoff } },
    include: requestInclude,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    take: limit,
  });
}
```

ทำไมไม่ตรวจสิทธิ์แค่ `@Roles()` อย่างเดียว: RMS ตรวจซ้ำใน Service ทุก method (คอมเมนต์หัว `RequestsService`) — ถ้าวันหนึ่งมี controller / job อื่นเรียก Service โดยตรง สิทธิ์ยังถูกบังคับ

## ผลที่วัดได้ — Starter vs Reference Solution (Verified)

| ตรวจ | Starter | "แก้ตามเครื่องมืออย่างเดียว" * | Reference Solution |
|---|---|---|---|
| `npm run typecheck` | ผ่าน | ผ่าน | ผ่าน |
| `npm run lint` | **2 errors** (`no-unused-vars`, `eqeqeq`) | 0 | 0 |
| `npm test` (unit) | 3 files, 7 passed | 3 files, 7 passed | 5 files, 11 passed |
| e2e ของ Reference Solution | **6 failed** / 4 passed | **6 failed** / 4 passed | 2 files, 10 passed |
| SonarQube Quality Gate (New Code since 1.0.0) | **Failed** — 3 new issues | **Passed** — 0 new issues | **Passed** — 0 new issues |
| SonarQube New issues | ESLint `no-unused-vars`, ESLint `eqeqeq`, `typescript:S7773` | — | — |
| SonarQube Coverage on New Code | 0.0% on 11 lines to cover — *ถูกข้าม (small change)* | 0.0% on 10 lines — *ถูกข้าม* | 83.3% on 10 lines to cover |
| `GET /api/requests/overdue` (ADMIN, perf seed 10,000 requests, 7 ครั้ง × 2 รอบ) | 7,336 items (PENDING 5,850 + **REJECTED 1,486**), 2,829,165 bytes, median **0.279 s** (0.197–0.422) · รอบแรก 0.171 s | ไม่ได้วัด (query เหมือน Starter) | 50 items (PENDING), 18,252 bytes, median **0.016 s** (0.012–0.026) · รอบแรก 0.019 s |

\* branch ทดลองที่แก้เฉพาะสิ่งที่ ESLint / SonarQube ชี้ (`!==`, ลบ `limit`, `Number.parseInt`) — **Quality Gate เขียว แต่ bug ด้าน security, business logic, validation และ performance ยังอยู่ครบ** ใช้เป็นจุดสรุปของหัวข้อ *Automated Analysis vs Human Review*

วิธีวัด performance: API build ด้วย `nest build` แล้วรัน `node dist/main.js` (ไม่จำกัด CPU/RAM) ต่อกับ PostgreSQL 18 แยกของ Module 4 ที่ seed ด้วย `npm run db:seed` + `npm run db:seed:perf` (ค่า default 50 users / 10,000 requests), warm-up 1 ครั้ง แล้ว `curl -w '%{time_total}'` 7 ครั้ง ทำ 2 รอบ (เวลาต่างกันระหว่างรอบเพราะเครื่อง sandbox ใช้ร่วมกับงานอื่น) — ใช้เปรียบเทียบเชิงลำดับขนาดเท่านั้น ไม่ใช่ benchmark (Module 8); จำนวนรายการเพิ่มทีละน้อยตามเวลาเพราะคำร้องใน perf seed ข้ามเกณฑ์ 3 วัน

## 4.1 Examples — เฉลย

อยู่ใน `examples/src/*/after.ts` และ `examples/src/03-god-class/after/` — Test ชุดเดียวกันผ่านทั้ง Before และ After (`npm test` → 40 passed) ดู [`examples/README.md`](examples/README.md)
