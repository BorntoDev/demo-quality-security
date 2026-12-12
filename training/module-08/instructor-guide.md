# Module 8 — Instructor Guide (Performance Testing, 75 นาที)

> ตัวเลขทั้งหมดมาจาก [`results/`](results) (เครื่อง 2 vCPU, รอบเดียวต่อแบบ) — **ไม่ได้วัด (Proposed)** = ยังไม่มีผล ห้ามประมาณเอง

## 0. ไฟล์ในโมดูลนี้ (Branch training — ไม่ใช่ `main`)

| ไฟล์ | ใช้ทำอะไร |
|---|---|
| [`setup_install.md`](setup_install.md) | เตรียมเครื่องก่อน Workshop: ติดตั้ง k6, Seed ข้อมูล, เช็กระบบ, Terminal ดู CPU / DB, k6 ผ่าน Docker (ทางสำรอง) |
| [`1_case_smoke_test.md`](1_case_smoke_test.md) | Smoke test, check ที่ผิด → exit 99 → แก้กลับ |
| [`2_case_check_vs_threshold.md`](2_case_check_vs_threshold.md) | เติม Starter (`starter/` → เฉลย `solution/`), threshold `p(95)<1` → exit 99 |
| [`3_case_load_test.md`](3_case_load_test.md) | เพิ่ม VUs ทีละระดับ, worksheet, monitoring, อ่าน bottleneck |
| [`4_case_stress_find_the_knee.md`](4_case_stress_find_the_knee.md) | Stress แบบขั้นบันได หา knee จาก `load_level` |
| [`5_case_scaling_1_vs_3.md`](5_case_scaling_1_vs_3.md) | อ่านเพิ่มหลังคาบ ไม่ได้ทำในคาบ (8.5 ในสไลด์เป็นทฤษฎี): 1 vs 3 instances หลัง NGINX บน perf stack แยก + ตาราง Before / After |
| [`experiments/`](experiments/README.md) · [`results/`](results/README.md) | Optimization patches (ยังไม่ได้วัด) · ผล Benchmark |

ไม่ได้วัด (Proposed): `compare.sh` เต็มชุด
(control 3 × 0.33 CPU, REPEAT=2), `ACTOR=admin`, experiments, write scenario ภายใต้ Load

## 1. หลักความปลอดภัย (บอกผู้เรียนตั้งแต่ต้นคาบ)

- ทดสอบเฉพาะ **Local Training Environment** — `performance/k6/lib/config.js` ปฏิเสธ `API_URL` ที่ไม่ใช่ `localhost`,
  `host.docker.internal`, ชื่อ service ใน compose หรือ private IP และปฏิเสธการรันเกิน `SAFETY_MAX_VUS=200` / `SAFETY_MAX_DURATION=2h`
- `stress.js` มี **safety brake** (`abortOnFail`): หยุดเองเมื่อ error rate > 20% หรือ P95 > 5 วินาที นานกว่า 20 วินาที
- Benchmark ของผู้สอนรันบน **perf stack แยก** (`performance/bench/stack.sh`, compose project `rms-perf`, :4100/:5532)
  ไม่ใช่ stack `rms` ที่ใช้เรียน Module อื่น
- Thresholds ในทุก Script คือ **Training Acceptance Criteria** (P95 < 500 ms, P99 < 1000 ms, error < 1%) — **ไม่ใช่ Production SLA**

## 2. เตรียมก่อนวันสอน

| # | งาน | คำสั่ง / หมายเหตุ |
|---|---|---|
| 1 | Build image ของ stack ปกติ | `docker compose up -d --build` และ `docker compose run --rm api-tools npm run db:seed` |
| 2 | Pull image ที่ใช้ (กัน Wi-Fi ห้องเรียนช้า) | `docker pull grafana/k6:2.4.0 nginx:1.29-alpine` |
| 3 | Seed ข้อมูล Performance | `docker compose run --rm api-tools npm run db:seed:perf -- --users 200 --requests 100000` (เครื่อง 2 vCPU: 22.9 วินาที สำหรับ perf seed, ทั้ง `stack.sh seed` 29 วินาที) |
| 4 | Smoke test | `k6 run performance/k6/smoke.js` → ทุก check ผ่าน, exit code 0 |
| 5 | วัดผลสำหรับ 8.5 ล่วงหน้า (ห้ามรันระหว่างคาบ — ใช้เวลา ~30–40 นาที) | `performance/bench/compare.sh` บนเครื่องที่ว่าง → `training/module-08/results/` |
| 6 | เปิดไฟล์ผล + Diagram ไว้ในแท็บ | `results/*-comparison-*.md`, Doc หัวข้อ 8.5 |
| 7 | แจ้งผู้เรียนล่วงหน้า | ติดตั้ง k6 หรือ pull `grafana/k6:2.4.0`, Docker Desktop ให้ ≥ 4 CPU / 6 GB, รัน perf seed ก่อนเข้าคาบ |

Perf stack สำหรับ Demo (ใช้ image เดียวกับ stack ปกติ ไม่ต้อง build ใหม่):

```bash
performance/bench/stack.sh up              # postgres + 1 API หลัง nginx บน :4100
performance/bench/stack.sh seed            # demo seed + 200 users / 100,000 requests + VACUUM ANALYZE
performance/bench/stack.sh lb-check        # นับว่า replica ไหนตอบ (X-Upstream)
performance/bench/stack.sh down            # ลบทั้งหมดรวม volume
```

## 3. ลำดับการสอน

| เวลา | Section | ผู้สอนทำ | จุดที่ต้องเน้น |
|---|---|---|---|
| 0:00–0:10 | 8.1 | อธิบาย Load Profile Diagram ทีละประเภท | Functional = "ถูกไหม", Performance = "เร็ว/ทนพอไหม ภายใต้ Load"; Smoke ก่อนเสมอ |
| 0:10–0:20 | 8.2 | ตัวอย่าง 10 requests → P50/P95/P99, ตาราง Metrics | Average ซ่อน Tail Latency; Error Rate คู่กับ Throughput; CPU 100% = 1 core |
| 0:20–0:35 | 8.3 | Live: เปิด `smoke.js` → `load.js` → รัน `load.js` 30 วินาที แล้วอ่าน Summary | init / setup / VU code / teardown; check ≠ threshold; VUs ≠ RPS |
| 0:35–1:00 | 8.4 | Workshop: [Case 1](1_case_smoke_test.md) → [Case 2](2_case_check_vs_threshold.md) → [Case 3](3_case_load_test.md) (→ [Case 4](4_case_stress_find_the_knee.md) ถ้ามีเวลา) — เดินดูเครื่องผู้เรียน | เพิ่ม Load ทีละระดับ, Monitor CPU/RAM/DB connections, หา Bottleneck จากหลักฐาน |
| 1:00–1:10 | 8.5 | เปิดผล Before/After ที่วัดไว้ (+ live `lb-check` ถ้ามีเวลา) | Scale ไม่ช่วยเสมอ; ทรัพยากรรวมเปลี่ยน → เปรียบเทียบต้องระวัง |
| 1:10–1:15 | 8.6 | Diagram 8 Modules | แต่ละ Module ลดความเสี่ยงคนละแบบ |

### Demo 8.3 (5 นาที)

```bash
k6 run performance/k6/smoke.js                                   # 1 VU, 1 iteration — ทุก check ผ่าน
k6 run -e VUS=5 -e RAMP_UP=5s -e HOLD=30s -e RAMP_DOWN=5s -e PERF_USERS=5 performance/k6/load.js
k6 run -e VUS=5 -e HOLD=30s --scenario list_requests performance/k6/load.js   # scenario เดียว
```

อ่าน Summary ตามลำดับ: **THRESHOLDS** (ผ่าน/ไม่ผ่าน → exit code) → `checks` → `http_req_duration{scenario:…}` → `http_reqs` (RPS)
→ `iterations` vs `http_reqs` (load.js: 1 iteration = 1 request; smoke.js: 1 iteration = 4 requests)

### Demo 8.5 (สั่งงานล่วงหน้า, เปิดผลในคาบ)

```bash
REPLICAS=3 performance/bench/stack.sh up && performance/bench/stack.sh lb-check   # เห็น 3 upstream
cat training/module-08/results/*-comparison-user-lb1-vs-lb3.md
cat training/module-08/results/*-comparison-user-lb1-vs-lb3eq.md
```

## 4. Workload Design — ทำไมเลือกระดับนี้ (เครื่อง Training 2 vCPU / 7.7 GB)

**ข้อมูล:** perf seed 200 users / 100,000 requests (~500 คำร้องต่อ perf user) + `VACUUM (ANALYZE)` หลัง seed
เพื่อให้ statistics และ visibility map เหมือนกันทุกครั้ง (ไม่ขึ้นกับจังหวะของ autovacuum)

**ต้นทุนต่อ Request ตาม Source Code จริง**

| Workload | Query ที่เกิดขึ้น (`requests.repository.ts`) | คาดว่าคอขวดที่ |
|---|---|---|
| `ACTOR=user` list | `WHERE created_by_id = ? ORDER BY created_at DESC LIMIT 20` + `COUNT(*)` ของผู้ใช้คนเดียว (~500 แถว) ผ่าน index `(created_by_id, created_at)` ใน `$transaction` | **API (Node.js)** — JWT verify, ValidationPipe, Prisma, JSON serialization ทำงานบน JS thread เดียว |
| `ACTOR=admin` list | `ORDER BY created_at DESC LIMIT 20` + `COUNT(*)` **ทั้งตาราง 100,000 แถว** ทุก request | **PostgreSQL CPU** — งานเพิ่มตามจำนวนแถว |
| Dashboard (admin) | `GROUP BY status` ทั้งตาราง | PostgreSQL CPU |
| `SEARCH=…` | `title ILIKE '%…%' OR description ILIKE '%…%'` → B-tree ใช้ไม่ได้ → Seq Scan | PostgreSQL CPU (ดู experiment 01) |
| Detail | Primary key lookup + 2 user lookups | ถูกที่สุด |

**ทำไมจะเห็น Bottleneck บนเครื่อง 2 vCPU**

- k6, nginx, API ทุก replica และ PostgreSQL **แชร์ 2 vCPU เดียวกัน** — ระบบทั้งหมดทำงานได้ไม่เกิน ~200% CPU (`docker stats`)
- Node.js รัน JavaScript บน thread เดียว: API 1 instance ใช้ได้ราว 1 core ต่อให้ตั้ง `API_CPUS=2.0`
  → `ACTOR=user` น่าจะชนเพดาน API 1 instance ก่อน; 3 replicas ใช้ได้หลาย core แต่ชนเพดาน 2 vCPU ของเครื่องต่อ
- `ACTOR=admin` ทำงานหนักที่ PostgreSQL ต่อ request → เพิ่ม API replica ไม่ช่วย (อาจแย่ลงเพราะ query พร้อมกันมากขึ้น) — เป็นกรณีศึกษา "Scaling ไม่ช่วยเมื่อ DB เป็นคอขวด"
- RAM 7.7 GB ไม่ใช่ข้อจำกัด (API 512M/instance, DB 1G; ข้อมูล 100k แถวอยู่ใน `shared_buffers` → Disk I/O ต่ำ)

**ระดับ Load (ค่าตั้งต้น — ปรับตาม knee ที่วัดได้บนเครื่องที่ใช้จริง; ผลวัดของเครื่อง 2 vCPU อยู่ในข้อ 9)**

| ใช้กับ | ระดับ | เหตุผล |
|---|---|---|
| Workshop (closed model, `THINK_TIME=0.5`) | `VUS` = 5 → 10 → 20 → 40 → 80 | เพิ่มเป็นเท่าตัว; ถ้า Response Time เล็กมาก RPS ≈ VUs / 0.5 s = 10 → 160 req/s ครอบช่วงที่เครื่องทั่วไปเริ่มอิ่มตัว |
| Stress (open model) | `ACTOR=user`: 50 → 400 req/s (step 50); `ACTOR=admin`: 10 → 80 req/s (step 10) — วัดแล้วเฉพาะ `ACTOR=user` 50 → 350 req/s: knee ระหว่าง 100–150 req/s | ให้ช่วงครอบทั้งก่อนและหลังจุดที่ P95 เกิน criteria |
| Before / After (8.5) | VUs ที่ทำให้ baseline (1 instance) **เลยจุด knee เล็กน้อย** (~1.2–1.5× ของ RPS สูงสุดที่ baseline ทำได้), `THINK_TIME=0.2`, HOLD 2 นาที × 2 รอบ | ถ้า Load ต่ำกว่าความสามารถของ baseline ทั้งสองแบบจะได้ RPS เท่ากัน — เปรียบเทียบไม่ได้ |

สูตรช่วยเลือก VUs (Interactive Response Time Law): **RPS ≈ VUs / (Response Time + Think Time)**
→ ต้องการ ~150 req/s ที่ Response Time ~20 ms และ Think 0.2 s ต้องใช้ ~33 VUs

### วิธี Calibrate

1. `ACTOR=user` และ `ACTOR=admin`: รัน `stress.js` บน baseline (`lb1`) → ดูตาราง per-level ใน `digest.md`
   หา **knee** = ระดับแรกที่ Achieved RPS < Target หรือ P95 > 500 ms หรือมี `dropped_iterations`
2. เลือก `VUS` สำหรับ `compare.sh` จากสูตรด้านบนให้ Offered Load ≈ 1.3 × RPS ที่ knee
3. รัน `compare.sh` (lb1 → lb3 → lb3eq), REPEAT=2, ตรวจว่าแต่ละรอบต่างกันไม่เกิน ~10% ก่อนสรุป

## 5. เปรียบเทียบ 1 vs 3 instances อย่างยุติธรรม

3 replicas ได้ **CPU limit รวม 3.0** และ memory limit รวม 1.5 GB ขณะที่ baseline ได้ 1.0 / 512 MB — ถ้าดีขึ้นอาจเป็นเพราะได้ทรัพยากรเพิ่ม ไม่ใช่เพราะ "Horizontal"

| สิ่งที่ทำ | เหตุผล |
|---|---|
| Baseline ก็อยู่หลัง nginx (`lb1`) | ตัวแปรที่เปลี่ยนมีแค่จำนวน replica (`direct1` ใช้วัดต้นทุนของ nginx hop แยก) |
| Control `lb3eq` = 3 × `API_CPUS=0.33` | CPU budget รวมเท่า baseline → แยกผลของ "หลาย process" ออกจาก "ได้ CPU เพิ่ม" |
| รายงาน **CPU ที่ใช้จริง** (`docker stats` รวมทุก replica) ไม่ใช่ limit | เครื่องมีจริงแค่ 2 vCPU — limit 3.0 ใช้ไม่ได้ครบ |
| วัด CPU ของ k6 และ host idle (`vmstat`) ด้วย | Load generator อยู่เครื่องเดียวกัน — ถ้า host idle ≈ 0% ผลถูกจำกัดที่เครื่อง ไม่ใช่ที่ API |
| Dataset, VACUUM, Script, VUs, Duration, warm-up เหมือนกัน; REPEAT=2 | ลด noise; ดู variation ระหว่างรอบ |
| DB connections: pool 10 ต่อ instance → สูงสุด 30 | อธิบายผลต่อ PostgreSQL (`pg_stat_activity`) |
| Memory: Node.js 1 process ใช้ ~75 MiB ตอน idle (วัดจาก stack ในเครื่อง Training) → 3 replicas มี overhead คงที่ ~3 เท่า | Horizontal Scaling มีต้นทุนหน่วยความจำเสมอ |

การตีความ: `lb3` ดีกว่า `lb1` แต่ `lb3eq` ≈ `lb1` → ได้ประโยชน์จาก CPU ที่เพิ่ม; `lb3eq` ดีกว่า `lb1` → การมีหลาย process ช่วย
(เช่น Event Loop ไม่ต้องรอกัน); ไม่มีแบบไหนดีขึ้น → คอขวดอยู่ที่อื่น (PostgreSQL / host CPU / k6) — **ทุกแบบเป็นผลที่สอนได้**

## 6. Monitoring Commands

```bash
# CPU / RAM ต่อ container (CPU 100% = 1 core)
docker stats --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}"

# PostgreSQL connections ตาม state (stack ปกติ) — พิมพ์ \watch 2 เพื่อดูทุก 2 วินาที
docker compose exec postgres psql -U rms -d request_management \
  -c "SELECT state, count(*) FROM pg_stat_activity WHERE datname = current_database() GROUP BY state;"

# Query ที่กำลังรันนานที่สุด
docker compose exec postgres psql -U rms -d request_management \
  -c "SELECT now() - query_start AS running, left(query, 80) FROM pg_stat_activity WHERE state = 'active' ORDER BY 1 DESC LIMIT 5;"

# Perf stack: ทุกอย่างข้างบน + CSV อัตโนมัติ
performance/bench/run.sh <label> load.js -e VUS=20
```

## 7. Known Issues

| อาการ | สาเหตุ | แก้ |
|---|---|---|
| `Login ... rate limited (HTTP 429)` | `LOGIN_RATE_LIMIT_PER_MINUTE=20` ต่อ IP; `setup()` login `PERF_USERS` (+ admin) ครั้ง | รอ 1 นาที, ลด `PERF_USERS`, หรือเพิ่มค่าใน `.env` (perf stack ตั้ง 100) |
| ทุก request 401 กลางทาง (soak) | JWT หมดอายุ (`JWT_EXPIRES_IN_SECONDS`, default 3600) | `soak.js` ตรวจให้ก่อนเริ่ม; perf stack ตั้ง 7200 |
| `connection refused` จาก k6 ใน Docker | `localhost` ใน container ไม่ใช่เครื่อง host | Linux: `--network host`; Docker Desktop: `-e API_URL=http://host.docker.internal:4000/api` |
| `Cannot find module './lib/config.js'` | รัน `load.js` ด้วย `run - < file` | Mount ทั้งโฟลเดอร์ `performance/k6` |
| List หน้า 2–5 ว่าง | `PERF_USERS=0` ใช้ `user@example.com` ที่มีคำร้องแค่ไม่กี่รายการ | ใช้ `PERF_USERS=5` หลัง perf seed |
| `Insufficient VUs` / `dropped_iterations` > 0 ใน stress | API ตอบช้าจน k6 ไม่มี VU ว่างเริ่ม iteration ตาม rate | เป็นสัญญาณของ Saturation (บันทึกไว้) — ไม่ต้องเพิ่ม `MAX_VUS` เกิน safety |
| `docker stats` แสดง CPU 180% | หน่วยเป็น % ของ 1 core | เครื่อง N core มีสูงสุด N × 100% |
| ผลแต่ละรอบต่างกันมาก | Laptop ร้อน / turbo boost / โปรแกรมอื่น / ไม่ได้ warm-up | ปิดโปรแกรมอื่น, warm-up 20 วินาที, รัน 2 รอบ |
| 502 จาก nginx ตอน scale | replica ใหม่ยังไม่ healthy / nginx ยังไม่ resolve | รอ `stack.sh lb-check` เห็นครบทุก replica |
| ข้อมูลเพิ่มขึ้นทุกครั้งที่รัน write | `ENABLE_WRITE=true` สร้างคำร้องจริง | `db:seed:perf` อีกครั้ง (ลบข้อมูลของ perf users ทั้งหมด) |
| `k6-summary.json` มี token | `--summary-export` ใส่ `setup_data` | `run.sh` ตัดออกให้ — ถ้า export เอง ห้าม commit `setup_data` |
| Shell script error บน Windows | CRLF line endings | ใช้ WSL / Git Bash |

## 8. Reset Environment

```bash
# Stack ปกติ (หลัง Workshop)
docker compose run --rm api-tools npm run db:seed:perf -- --users 200 --requests 100000   # ข้อมูล perf กลับเป็นชุดเดิม
docker compose up -d --remove-orphans          # กลับจาก --scale / overlay
# ถ้าแก้ API_CPUS / DB_CPUS ใน .env ให้คืนค่าตาม .env.example (API_CPUS=1.0, DB_CPUS=2.0, ...) แล้ว up -d อีกครั้ง
# Perf stack
performance/bench/stack.sh reset               # seed ใหม่ (ลบคำร้องที่ k6 สร้าง)
performance/bench/stack.sh down                # ลบ container + volume ทั้งหมด
```

## 9. ผล Benchmark ที่ใช้สอน (เครื่อง 2 vCPU / 7.7 GB, k6 อยู่เครื่องเดียวกัน, รอบเดียวต่อแบบ)

| ผล | ไฟล์ | สรุป |
|---|---|---|
| Stress `ACTOR=user`, 1 API หลัง nginx | [`results/20261203-155200-stress-user-lb1/digest.md`](results/20261203-155200-stress-user-lb1/digest.md) | knee ระหว่าง 100–150 req/s (ที่ 150: achieved 121.3, P95 1752.79 ms, dropped 526); host idle 8%, run queue 7.3; PostgreSQL 26.4%, active connections ≤ 2 → bottleneck = CPU ของเครื่อง |
| Before: 1 API, `load.js` 40 VUs, THINK 0.2 s, HOLD 2 m | [`results/20261203-155644-before-lb1-user-vus40/`](results/20261203-155644-before-lb1-user-vus40/digest.md) | 186.3 req/s, avg 13.47, P95 48.76, P99 107.42 ms, error 0%; load average ก่อนรัน 4.72 (ค้างจาก stress) |
| After: 3 API (`lb-check` 4/4/4), workload เดิม | [`results/20261203-160008-after-lb3-user-vus40/`](results/20261203-160008-after-lb3-user-vus40/digest.md) | 184.0 req/s, avg 15.86, P95 49.57, P99 122.35 ms, error 0%; load average ก่อนรัน 2.53 |
| Before / After table | [`results/20261203-comparison-user-lb1-vs-lb3-vus40.md`](results/20261203-comparison-user-lb1-vs-lb3-vus40.md) | Throughput −1.2%, P95 +1.7%, P99 +13.9%, API CPU +40.9%, API memory +171.5% (114.5 → 310.9 MiB), DB connections 10 → 30 → **Scaling ไม่ช่วยที่ workload นี้** (case study) |
| Control 3 × 0.33 CPU, repeats, `ACTOR=admin`, experiments | — | **ไม่ได้วัด (Proposed)** |

สอนผลนี้เป็นกรณีศึกษา: baseline ยังไม่อิ่มตัวที่ 40 VUs (closed model, host ยังว่าง 48%) และเครื่องมีแค่ 2 vCPU → เพิ่ม instance ได้แค่ต้นทุน
