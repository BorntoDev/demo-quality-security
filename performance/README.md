# Performance Testing (Module 8)

เนื้อหาการสอนและ Workshop อยู่ที่ [`training/module-08/`](../training/module-08/README.md) — ไฟล์นี้เป็น Reference ของ Script และ Infrastructure

## 1. Endpoints ที่เตรียมไว้

| Endpoint | ลักษณะ workload |
|---|---|
| `GET /api/requests?page=&pageSize=&status=&search=` | อ่าน + count + join (search ใช้ `ILIKE` — ช้าลงเมื่อข้อมูลมาก) |
| `GET /api/requests/:id` | อ่านแถวเดียวตาม primary key |
| `POST /api/requests` | เขียน (USER token) |
| `GET /api/dashboard/summary` | `GROUP BY status` |

ทุก endpoint ต้องใช้ `Authorization: Bearer <token>` — **login ครั้งเดียวใน `setup()`** แล้วแชร์ token
(ถ้า login ทุก iteration จะติด rate limit `LOGIN_RATE_LIMIT_PER_MINUTE` และวัดเวลา bcrypt แทน endpoint ที่สนใจ)

ข้อจำกัดจาก Source Code ที่ Script ต้องเคารพ: `pageSize` 1–100 (เกิน → 400), USER เห็นเฉพาะคำร้องของตัวเอง
(ของคนอื่น → **404** ไม่ใช่ 403), ADMIN สร้างคำร้องไม่ได้ (403), token หมดอายุตาม `JWT_EXPIRES_IN_SECONDS` (default 3600)

## 2. ข้อมูลจำนวนมาก

```bash
# Docker
docker compose run --rm api-tools npm run db:seed:perf -- --users 200 --requests 100000
# หรือรันบนเครื่อง
cd apps/api && npm run db:seed:perf -- --users 200 --requests 100000
```

- สร้างผู้ใช้ `perf-user-001@example.com` … (password = `SEED_DEMO_PASSWORD`)
- รันซ้ำได้: ลบข้อมูล perf ชุดเดิมก่อน (รวมคำร้องที่ k6 สร้างด้วยบัญชี perf user), ใช้ random seed คงที่ → ข้อมูลเหมือนเดิมทุกครั้ง
- ต้องรัน `db:seed` ก่อน (ใช้บัญชี admin เป็นผู้ review)

## 3. k6 scripts

| Script | ประเภท | Executor | Default (เปลี่ยนได้ด้วย `-e`) |
|---|---|---|---|
| [`k6/smoke.js`](k6/smoke.js) | Smoke | `vus: 1, iterations: 1` | 4 endpoints ครั้งเดียว (`ENABLE_WRITE=false` เพื่อข้าม POST) |
| [`k6/load.js`](k6/load.js) | Load | `ramping-vus` × 3 scenarios (+ `constant-arrival-rate` ถ้าเปิด write) | `VUS=10`, `RAMP_UP=30s`, `HOLD=2m`, `RAMP_DOWN=15s`, `THINK_TIME=0.5` |
| [`k6/stress.js`](k6/stress.js) | Stress | `ramping-arrival-rate` (req/s) | `START_RATE=20`, `STEP_RATE=20`, `STEPS=6`, `STEP_DURATION=1m` (~7 นาที) |
| [`k6/soak.js`](k6/soak.js) | Soak (instructor reference) | `ramping-vus` | `VUS=10`, `SOAK_DURATION=30m`, `THINK_TIME=1` |
| [`k6/lib/`](k6/lib) | Shared | — | `config.js` (env, criteria, safety), `auth.js` (login ใน setup), `rms.js` (4 API calls + checks) |

```bash
k6 run performance/k6/smoke.js
k6 run -e VUS=20 -e HOLD=3m performance/k6/load.js
k6 run -e ACTOR=admin performance/k6/load.js                     # admin เห็นทุกคำร้อง → query หนักกว่า
k6 run --scenario list_requests performance/k6/load.js              # รันเฉพาะ scenario เดียว
k6 run -e START_RATE=25 -e STEP_RATE=25 -e STEPS=8 performance/k6/stress.js
# ไม่มี k6 บนเครื่อง (Linux: --network host; Docker Desktop: API_URL=http://host.docker.internal:4000/api)
docker run --rm --network host -v "$PWD/performance/k6:/scripts:ro" grafana/k6:2.4.0 run /scripts/load.js
```

ไฟล์ load/stress/soak import `./lib/*.js` จึงต้อง mount ทั้งโฟลเดอร์ `performance/k6` (ใช้ `run - < file` แบบ smoke ไม่ได้)

| Env | Default | ความหมาย |
|---|---|---|
| `API_URL` | `http://localhost:4000/api` | อนุญาตเฉพาะ localhost / `host.docker.internal` / ชื่อ service ใน compose / private IP |
| `ACTOR` | `user` | `user` = ผู้ใช้ทั่วไป (query ตาม index ของเจ้าของ), `admin` = เห็นทุกคำร้อง (`COUNT`/`GROUP BY` ทั้งตาราง) |
| `PERF_USERS` | `0` | `0` = ใช้ `USER_EMAIL` (demo seed), `N` = login `perf-user-001…N` (ทุก login นับใน rate limit) |
| `USER_EMAIL` / `ADMIN_EMAIL` / `USER_PASSWORD` | demo accounts / `SEED_DEMO_PASSWORD` | บัญชี Local Training เท่านั้น |
| `PAGE_SIZE`, `MAX_PAGE`, `STATUS`, `SEARCH` | `20`, `5`, –, – | รูปแบบ query ของ Get Request List |
| `ENABLE_WRITE`, `WRITE_RATE` | `false`, `1` | เปิด scenario Create Request (req/s) — ใช้กับ perf stack เท่านั้น |
| `P95_MS`, `P99_MS`, `ERROR_RATE` | `500`, `1000`, `0.01` | **Training acceptance criteria** (ตัวอย่างสำหรับหลักสูตร ไม่ใช่ Production SLA) |
| `SAFETY_MAX_VUS`, `SAFETY_MAX_DURATION` | `200`, `2h` | Script ไม่ยอมเริ่มถ้าเกินขีดจำกัดนี้ |

## 4. ปรับ CPU / Memory

แก้ค่าใน `.env` แล้ว `docker compose up -d` อีกครั้ง

```dotenv
API_CPUS=0.5
API_MEMORY=256M
DB_CPUS=1.0
DB_MEMORY=512M
```

ดูการใช้ทรัพยากรระหว่างทดสอบ: `docker stats` (CPU 100% = 1 core; เครื่อง 2 vCPU มีสูงสุด 200%)

## 5. Scale API หลาย instance

```bash
docker compose -f docker-compose.yml -f performance/docker-compose.perf.yml up -d --build --scale api=3
curl -sI http://localhost:4000/api/health | grep -i x-upstream   # เห็น replica ที่ตอบ
# กลับสู่ค่าปกติ
docker compose up -d --remove-orphans
```

- `api-lb` (nginx) รับ request ที่พอร์ต `API_PORT` แล้วกระจายแบบ round robin ไปยังทุก replica
- nginx resolve ชื่อ `api` ใหม่ทุก 5 วินาที จึง scale ขึ้น/ลงได้โดยไม่ต้อง restart load balancer

## 6. Benchmark harness — perf stack แยกต่างหาก

[`bench/`](bench) รัน compose project ของตัวเอง (`rms-perf`, API `:4100`, PostgreSQL `:5532`) จึงไม่กระทบ stack `rms`
ที่ใช้เรียน Module อื่น — ใช้ image `rms-api:local` / `rms-api-tools:local` ที่ build ไว้แล้ว

```bash
# SUDO="sudo -n" เมื่อ docker ต้องใช้ root
performance/bench/stack.sh up                       # postgres + 1 api หลัง nginx
performance/bench/stack.sh seed                     # demo seed + 200 perf users / 100,000 requests + VACUUM ANALYZE
performance/bench/run.sh baseline-vus20 load.js -e VUS=20 -e HOLD=2m
REPLICAS=3 performance/bench/stack.sh up            # scale เป็น 3 replicas (lb-check: ดูการกระจาย)
performance/bench/run.sh scaled-vus20 load.js -e VUS=20 -e HOLD=2m
node performance/bench/summarize.mjs compare out.md training/module-08/results/<before> training/module-08/results/<after>
performance/bench/stack.sh down                     # ลบ container + volume ของ perf stack (reset ทั้งหมด)
# หรือทั้งชุด: baseline vs 3 replicas vs 3 replicas ที่ CPU รวมเท่ากัน
performance/bench/compare.sh
```

`run.sh` เก็บผลไว้ที่ `training/module-08/results/<timestamp>-<label>/` — k6 summary (ตัด `setup_data` ที่มี JWT ออก),
`docker stats`, `pg_stat_activity`, `pg_stat_database`, `vmstat` และ `digest.md` (ตัวเลขช่วง steady state)

## สิ่งที่ควรสังเกต

- `http_req_duration` p(95) / p(99), `http_req_failed`, throughput (`http_reqs`), `dropped_iterations` (stress)
- ผลของ index (`apps/api/prisma/schema.prisma`) กับ query ที่ filter / sort
- `search` แบบ `contains` (ILIKE `%...%`) ใช้ B-tree index ไม่ได้ — ดู `training/module-08/experiments/`
- Connection pool ของ Prisma (`@prisma/adapter-pg` → node-postgres pool, default `max` 10 ต่อ instance) / PostgreSQL เมื่อเพิ่ม replica
- Log level: ลด `LOG_LEVEL` เหลือ `error,warn` เพื่อลด overhead ระหว่างทดสอบ (perf stack ตั้งเป็นค่านี้)
