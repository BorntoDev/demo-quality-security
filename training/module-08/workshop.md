# Module 8 Workshop — Load & Stress Testing RMS API (25 นาที)

> ทดสอบเฉพาะ RMS บนเครื่องของตัวเอง (Local Training Environment) เท่านั้น — Script ปฏิเสธ URL อื่นและจำกัด VUs / Duration ไว้แล้ว

## 1. Learning Objective

- เขียน k6 Load Test ของ API จริงที่ใช้ JWT (login ครั้งเดียวใน `setup()`) พร้อม `check()` และ `thresholds`
- รัน Baseline แล้วเพิ่ม Load ทีละระดับ อ่าน **P95, RPS และ Error Rate** จาก k6
- Monitor **CPU, RAM และ Database Connections** ระหว่างทดสอบ
- ระบุจุดที่ Performance เริ่มลดลง และ **Bottleneck จากหลักฐานที่วัดได้** (ไม่ใช่การเดา)

## 2. Prerequisites

- Stack ปกติรันอยู่ (`docker compose up -d --build`) และ `curl http://localhost:4000/api/health` ตอบ `"status":"ok"`
- Seed แล้วทั้ง 2 ชุด:
  ```bash
  docker compose run --rm api-tools npm run db:seed
  docker compose run --rm api-tools npm run db:seed:perf -- --users 200 --requests 100000
  ```
- k6 (`k6 version`) หรือ Docker image `grafana/k6:2.4.0`
- เปิด Terminal 3 หน้าต่าง: (A) k6, (B) `docker stats`, (C) PostgreSQL connections
- ปิดโปรแกรมที่ใช้ CPU หนัก (Browser หลายแท็บ, IDE indexing) — มีผลกับตัวเลข

## 3. Scenario

ทีม RMS จะเปิดให้พนักงานทั้งบริษัทใช้ระบบคำร้องในเดือนหน้า Product Owner ต้องการรู้ว่า **API ที่รันอยู่ในเครื่องนี้** รับผู้ใช้พร้อมกันได้ประมาณเท่าไร
ก่อนที่ Response Time จะเกิน **Training Acceptance Criteria** (P95 < 500 ms, P99 < 1000 ms, Error Rate < 1%) และอะไรคือคอขวดแรก
— เริ่มจาก **Get Request List** ซึ่งเป็นหน้าแรกที่ผู้ใช้ทุกคนเปิด แล้วขยายเป็น Workload ผสม (List / Detail / Dashboard)

## 4. Starter Code / Configuration

| ไฟล์ | ใช้ทำอะไร |
|---|---|
| [`starter/list-requests.js`](starter/list-requests.js) | k6 script ที่มี `setup()` login ให้แล้ว — เติม **TODO 1** (stages), **TODO 2** (thresholds), **TODO 3** (check) |
| [`performance/k6/smoke.js`](../../performance/k6/smoke.js) | ตรวจว่า endpoint พร้อมก่อน (1 VU, 1 iteration) |
| [`performance/k6/load.js`](../../performance/k6/load.js) | Workload ผสม 3 scenarios (50% list / 30% detail / 20% dashboard) ปรับ `VUS`, `HOLD` ได้ |
| [`performance/k6/stress.js`](../../performance/k6/stress.js) | เพิ่ม req/s เป็นขั้น ๆ และแสดงผลแยกตามระดับ (`load_level`) |

ตั้งค่า k6 ผ่าน Docker (ไม่ต้องติดตั้ง):

```bash
# Linux
alias k6='docker run --rm -i --network host -v "$PWD:/repo:ro" -w /repo grafana/k6:2.4.0'
# macOS / Windows (Docker Desktop) — ส่ง API_URL ทุกครั้ง
alias k6='docker run --rm -i -v "$PWD:/repo:ro" -w /repo -e API_URL=http://host.docker.internal:4000/api grafana/k6:2.4.0'
```

## 5. Instructions

**Step 1 — Smoke (2 นาที)**

```bash
k6 run performance/k6/smoke.js
```

ทุก check ต้องเป็น ✓ — ถ้าไม่ผ่าน ห้ามทำ Load Test ต่อ (แก้ Environment ก่อน)

**Step 2 — Baseline ของ Get Request List (6 นาที)**

1. เปิด `training/module-08/starter/list-requests.js` แล้วเติม TODO 1–3
2. รัน Baseline ที่ Load ต่ำ:
   ```bash
   k6 run -e VUS=5 training/module-08/starter/list-requests.js
   ```
3. บันทึก P95, P99, RPS (`http_reqs` /s), Error Rate ลงใน Worksheet แถว "Baseline"

**Step 3 — เพิ่ม Load ทีละระดับ (8 นาที)** — รันทีละระดับ (HOLD 45 วินาที) และดู Terminal B / C ระหว่างรัน

```bash
for vus in 10 20 40 80; do
  k6 run -e VUS=$vus -e PERF_USERS=5 -e RAMP_UP=10s -e HOLD=45s -e RAMP_DOWN=5s performance/k6/load.js
done
```

Terminal B: `docker stats --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}"`

Terminal C (พิมพ์ `\watch 2` หลังคำสั่ง):

```bash
docker compose exec postgres psql -U rms -d request_management \
  -c "SELECT state, count(*) FROM pg_stat_activity WHERE datname = current_database() GROUP BY state;"
```

**Step 4 — Stress หาเพดาน (ทางเลือก ถ้าเหลือเวลา ~5 นาที)**

```bash
k6 run -e PERF_USERS=5 -e START_RATE=25 -e STEP_RATE=25 -e STEPS=6 -e STEP_DURATION=30s performance/k6/stress.js
```

ดูส่วน THRESHOLDS: ระดับ `load_level` แรกที่ขึ้น ✗ และ `dropped_iterations`

**Step 5 — วิเคราะห์ (4 นาที)** ตอบคำถามในข้อ 7 แล้วสรุป Bottleneck 1 ประโยคพร้อมหลักฐาน 2 อย่าง

### Worksheet

| ระดับ | VUs | RPS | P95 (ms) | P99 (ms) | Error % | API CPU % | DB CPU % | DB connections (active / total) | Threshold ผ่าน? |
|---|---|---|---|---|---|---|---|---|---|
| Baseline (list only) | 5 | | | | | | | | |
| Load 1 | 10 | | | | | | | | |
| Load 2 | 20 | | | | | | | | |
| Load 3 | 40 | | | | | | | | |
| Load 4 | 80 | | | | | | | | |

## 6. Expected Result

- Step 1: smoke ผ่านทุก check, exit code `0`
- Step 2: Baseline ผ่าน thresholds ทั้งหมด (P95 อยู่ระดับสิบมิลลิวินาทีบนเครื่องทั่วไป)
- Step 3: ช่วงแรก **RPS เพิ่มตาม VUs เกือบเป็นเส้นตรง** (RPS ≈ VUs / (Response Time + Think Time)) แล้วถึงจุดหนึ่ง
  **RPS หยุดเพิ่ม (plateau) แต่ P95 พุ่งขึ้น** — นั่นคือจุดที่ทรัพยากรบางอย่างอิ่มตัว ระดับที่เกิดขึ้น **ขึ้นกับเครื่องของแต่ละคน**
- ที่จุดนั้นควรเห็นทรัพยากรหนึ่งเต็ม เช่น `rms-api-1` CPU ~100% (Node.js ใช้ได้ราว 1 core) หรือ `postgres` CPU สูง
  หรือ CPU รวมของเครื่องใกล้ 100% × จำนวน core
- Error Rate มักยังต่ำใน closed model (k6 รอ response ก่อนส่งต่อ) — ความช้าแสดงที่ Latency ไม่ใช่ Error
- ผลอ้างอิงจากเครื่อง Training (2 vCPU, วัดจริง): ที่ 40 VUs / Think 0.2 s ได้ 186.3 req/s, P95 48.76 ms; Stress เริ่มเสื่อมระหว่าง 100–150 req/s (P95 1.75 s, dropped 526 ที่ target 150) — ดู [`solutions.md`](solutions.md) ข้อ 5 · Worksheet ครบ 5 ระดับ **ไม่ได้วัด**

## 7. Verification Steps

1. `k6 run` ของ Step 2 จบด้วย exit code `0` (`echo $?`) — ถ้า threshold ไม่ผ่าน exit code คือ `99`
2. Summary มีบรรทัด `✓ 'p(95)<500'` ใต้ `http_req_duration` และ `checks` มี 2 รายการ (`status is 200`, `body has data[]`)
3. ทดลองแก้ threshold เป็น `p(95)<1` ชั่วคราวแล้วรันอีกครั้ง → ต้องเห็น ✗ และ exit code `99` จากนั้นแก้กลับ (`load.js` ทำแบบเดียวกันได้ด้วย `-e P95_MS=1`)
4. Worksheet มีอย่างน้อย 4 ระดับ และระบุได้ว่า **ระดับไหน** ที่ P95 เกิน 500 ms หรือ RPS หยุดเพิ่ม
5. คำตอบคำถามต่อไปนี้มีตัวเลขจาก Worksheet ประกอบ:
   - ระหว่าง VUs 20 → 40 RPS เพิ่มเกือบ 2 เท่าหรือไม่? ถ้าไม่ เพราะอะไร?
   - ตอน P95 เริ่มสูง ทรัพยากรไหนสูงสุด (API CPU, DB CPU, CPU รวมของเครื่อง)?
   - จำนวน DB connections (active) สูงสุดเท่าไร? ทำไมไม่เกิน ~10 ต่อ API instance?
   - Average กับ P95 ต่างกันแค่ไหนที่ระดับสูงสุด? Average บอกอะไรไม่ได้?

## 8. Reference Solution

- Script ที่เติมแล้ว: [`solution/list-requests.js`](solution/list-requests.js)
- วิธีอ่านผล, Bottleneck ที่คาดหวัง และคำตอบคำถามข้อ 7: [`solutions.md`](solutions.md)

## 9. Troubleshooting

| ปัญหา | แก้ไข |
|---|---|
| `Login failed for perf-user-001@example.com: HTTP 401` | ยังไม่ได้รัน `db:seed:perf` หรือรหัสผ่านไม่ตรง `SEED_DEMO_PASSWORD` (`-e USER_PASSWORD=...`) |
| `HTTP 429` ตอน login | รันติดกันหลายครั้งใน 1 นาที (`LOGIN_RATE_LIMIT_PER_MINUTE=20`) — รอ 1 นาที หรือลด `PERF_USERS` |
| `dial tcp 127.0.0.1:4000: connect: connection refused` | k6 ใน Docker บน macOS/Windows → ใช้ `API_URL=http://host.docker.internal:4000/api` |
| `Refusing to load-test "…"` | Script อนุญาตเฉพาะ Local Environment — ตรวจ `API_URL` |
| `... is above SAFETY_MAX_VUS=200` | ลด VUs — เครื่อง Training ไม่ควรรับมากกว่านี้ |
| `ramping-vus` ไม่มี request เลย | stage แรก `target` เป็น 0 หรือ duration สั้นเกินไป |
| ผลสองรอบต่างกันมาก | ปิดโปรแกรมอื่น, รันซ้ำ, ใช้ HOLD ≥ 45 วินาที, ดูเฉพาะช่วง steady state |
| `docker compose exec postgres psql` ไม่พบ user | ใช้ค่า `POSTGRES_USER` / `POSTGRES_DB` จาก `.env` ของตัวเอง |
| ข้อมูลเยอะขึ้นหลังทดสอบ write | รัน `db:seed:perf` อีกครั้งเพื่อ Reset |

---

### Supplementary (อ่านเพิ่มเติม — ไม่นับรวมในเวลาสอน): ทดลอง Scaling ด้วยตัวเอง

ทำซ้ำ Demo 8.5 บนเครื่องตัวเองด้วย perf stack แยก (ไม่กระทบ stack ปกติ):

```bash
performance/bench/stack.sh up && performance/bench/stack.sh seed
performance/bench/run.sh before load.js -e VUS=40 -e THINK_TIME=0.2
REPLICAS=3 performance/bench/stack.sh up && performance/bench/stack.sh lb-check
performance/bench/run.sh after load.js -e VUS=40 -e THINK_TIME=0.2
node performance/bench/summarize.mjs compare /tmp/compare.md training/module-08/results/*-before training/module-08/results/*-after
performance/bench/stack.sh down
```

คำถาม: CPU limit รวมของ 3 replicas คือ 3.0 แต่เครื่องมีกี่ core จริง? ผลที่ดีขึ้น (ถ้ามี) มาจาก "หลาย instance" หรือ "ได้ CPU เพิ่ม"?
