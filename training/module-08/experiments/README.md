# Module 8 — Optimization Experiments (Before / After)

> เตรียมเป็น **patch + แผนการวัด** เท่านั้น — ไม่ได้ commit เข้า `apps/` ใช้บน perf stack (`performance/bench/`) หรือ branch ทดลองของตัวเอง
> ผลทุกข้อ: **ไม่ได้วัด (Proposed)** — ตัดออกเพราะเวลา · Bottleneck ที่วัดได้ (8.4) คือ CPU ของทั้งเครื่อง ไม่ใช่ Database → ข้อ 01–03 ไม่ใช่สิ่งแรกที่ควรสอนสำหรับ Workload `ACTOR=user`

หลักการเดียวกันทุกข้อ: **เปลี่ยนทีละอย่าง**, Workload / Dataset / Duration เดิม, warm-up, รัน 2 รอบ, เทียบด้วย
`node performance/bench/summarize.mjs compare <out.md> <before> <after>` แล้วตรวจว่าผลไม่ได้แย่ลงที่ endpoint อื่น

| # | Experiment | เปลี่ยนอะไร | ต้อง rebuild image? | สถานะ |
|---|---|---|---|---|
| 01 | Trigram index สำหรับ `search` | Migration + schema ([`01-search-trigram-index.patch`](01-search-trigram-index.patch)) | ไม่ต้องสำหรับการวัด (รัน SQL ใน perf DB ได้เลย) | Patch: `git apply --check` ผ่าน, `prisma validate` ผ่าน · ผล: ไม่ได้วัด |
| 02 | Connection pool size | `DATABASE_POOL_MAX` → `PrismaPg({ max })` ([`02-db-pool-size.patch`](02-db-pool-size.patch)) | ต้อง (`apps/api` เปลี่ยน) | Patch: `git apply --check` ผ่าน, `tsc --noEmit` ผ่าน · ผล: ไม่ได้วัด |
| 03 | Deep pagination (OFFSET) | ไม่เปลี่ยน code — เปลี่ยน `MAX_PAGE` ของ k6 | ไม่ต้อง | ผล: ไม่ได้วัด |
| 04 | Logging overhead | `LOG_LEVEL=error,warn,log` vs `error,warn` | ไม่ต้อง (env) | ผล: ไม่ได้วัด |

---

## 01 — Trigram index สำหรับ `search` (Database Index)

**สมมติฐาน:** `GET /requests?search=…` ใช้ `title ILIKE '%term%' OR description ILIKE '%term%'` (`requests.repository.ts`, Prisma `contains` +
`mode: 'insensitive'`) ซึ่ง B-tree index ใช้ไม่ได้ → PostgreSQL ต้อง Seq Scan 100,000 แถวทุก request ทั้งตอนดึงหน้าและตอน `COUNT(*)`
GIN index แบบ `gin_trgm_ops` (extension `pg_trgm`) ทำให้ `ILIKE` ใช้ index ได้เมื่อคำค้นยาว ≥ 3 ตัวอักษรและคัดแถวได้มาก

**Before**

```bash
performance/bench/stack.sh psql "EXPLAIN (ANALYZE, BUFFERS) SELECT count(*) FROM requests WHERE title ILIKE '%4242%' OR description ILIKE '%4242%'"
performance/bench/run.sh search-before load.js -e ACTOR=admin -e SEARCH=4242 -e VUS=20 -e HOLD=1m --scenario list_requests
```

**Apply (perf DB เท่านั้น — SQL เดียวกับใน patch)**

```bash
performance/bench/stack.sh psql "CREATE EXTENSION IF NOT EXISTS pg_trgm"
performance/bench/stack.sh psql 'CREATE INDEX "requests_title_trgm_idx" ON "requests" USING GIN ("title" gin_trgm_ops)'
performance/bench/stack.sh psql 'CREATE INDEX "requests_description_trgm_idx" ON "requests" USING GIN ("description" gin_trgm_ops)'
performance/bench/stack.sh vacuum
```

**After:** รัน `EXPLAIN` และ `run.sh search-after …` ชุดเดิม → คาดว่าเห็น `Bitmap Index Scan on requests_title_trgm_idx`

**ข้อควรระวังที่ต้องสอน:** คำค้นที่ตรงเกือบทุกแถว (เช่น `performance` อยู่ใน description ทุกแถวของ perf seed) index ไม่ช่วย — planner เลือก Seq Scan;
index ทำให้ INSERT ช้าลงและใช้พื้นที่เพิ่ม (วัด `ENABLE_WRITE=true` ด้วยถ้าจะใช้จริง) · ถ้าจะ commit จริง: `git apply` patch แล้ว `npm run db:migrate` ตามขั้นตอนปกติ

**Revert:** `DROP INDEX "requests_title_trgm_idx"; DROP INDEX "requests_description_trgm_idx";` หรือ `stack.sh down`

## 02 — Connection pool size (Connection Pool)

**สมมติฐาน:** API แต่ละ instance มี pool สูงสุด 10 connections (node-postgres default) — ถ้า `pg_stat_activity` แสดง `active` ชน 10 ตลอดขณะที่
PostgreSQL CPU ยังไม่เต็ม แปลว่า request รอ connection → เพิ่ม pool อาจช่วย; ถ้า PostgreSQL CPU เต็มอยู่แล้ว การเพิ่ม pool จะเพิ่ม contention (อาจแย่ลง)

**Apply (ต้อง build image ทดลองแยก tag เพื่อไม่ทับ `rms-api:local`)**

```bash
git switch -c experiment/db-pool-size
git apply training/module-08/experiments/02-db-pool-size.patch
docker build -t rms-api:pool-exp --target runtime apps/api        # tag แยก ไม่ทับ rms-api:local
API_IMAGE=rms-api:pool-exp DATABASE_POOL_MAX=20 performance/bench/stack.sh up   # ใช้ compose.api-image.yml
```

**วัด:** baseline `DATABASE_POOL_MAX=10` vs `5` vs `20` (ACTOR=admin และ ACTOR=user) ดู P95, RPS, `pg-activity.csv` (`active` max) และ postgres CPU

**Revert:** `git switch -` และลบ branch / image ทดลอง

## 03 — Deep pagination (Pagination)

**สมมติฐาน:** `toSkipTake()` ใช้ `OFFSET (page-1)*pageSize` — หน้าลึก ๆ PostgreSQL ต้องอ่านแล้วทิ้งแถวก่อนหน้าทั้งหมด (ADMIN มี 5,000 หน้า × 20)

```bash
performance/bench/run.sh page-shallow load.js -e ACTOR=admin -e MAX_PAGE=5    -e VUS=20 -e HOLD=1m --scenario list_requests
performance/bench/run.sh page-deep    load.js -e ACTOR=admin -e MAX_PAGE=5000 -e VUS=20 -e HOLD=1m --scenario list_requests
```

ทางแก้ที่ยั่งยืนคือ **Keyset (cursor) pagination** (`WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 20`)
ซึ่งเปลี่ยน API Contract (Web + Mobile ต้องเปลี่ยนตาม) → ใช้เป็นหัวข้ออภิปราย ไม่ทำ patch

## 04 — Logging overhead (Query/Code path)

**สมมติฐาน:** `RequestLoggerMiddleware` เขียน 1 บรรทัดต่อ request ที่ level `log` — ที่หลายร้อย req/s เป็นงาน CPU + I/O ของ JS thread เดียวกัน

```bash
LOG_LEVEL=error,warn,log performance/bench/stack.sh up && performance/bench/run.sh log-on  load.js -e VUS=40 -e THINK_TIME=0.2
LOG_LEVEL=error,warn     performance/bench/stack.sh up && performance/bench/run.sh log-off load.js -e VUS=40 -e THINK_TIME=0.2
```

ข้อสรุปที่ต้องระวัง: ปิด log ใน Production ไม่ใช่คำตอบเสมอไป (เสีย observability) — ทางเลือกคือ sampling หรือ async logger
