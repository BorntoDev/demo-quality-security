# Module 8 — Benchmark Results

ผลในโฟลเดอร์นี้มาจาก `performance/bench/run.sh` / `compare.sh` เท่านั้น (ห้ามแก้ตัวเลขด้วยมือ) และวัดใน
**cloud sandbox ของการเตรียมเอกสาร (2 vCPU / 7.7 GB, k6 รันบนเครื่องเดียวกัน)** — ไม่ใช่เครื่องของผู้สอนหรือ Production

| ไฟล์ในแต่ละ `<timestamp>-<label>/` | เนื้อหา |
|---|---|
| `k6-stdout.txt` | End-of-test summary ของ k6 |
| `k6-summary.json` | `k6 --summary-export` (ตัด `setup_data` ที่มี JWT ออกแล้ว) |
| `docker-stats.csv` | CPU % (100% = 1 core), memory, network, block I/O ต่อ container (รวม k6) ทุก ~3 วินาที |
| `pg-activity.csv` | `pg_stat_activity`: total / active / idle / idle in transaction / lock wait ทุก 2 วินาที |
| `pg-stat-database.csv` | `pg_stat_database` ก่อนและหลังรัน (transactions, cache hit, disk reads) |
| `vmstat.txt` | CPU ของ host (us / sy / id / wa) และ run queue |
| `meta.json` | จำนวน replica, CPU / memory limit, LOG_LEVEL, dataset, k6 version, git commit, exit code |
| `digest.md` / `digest.json` | ตัวเลขช่วง steady state (P50/P95/P99, RPS, error rate ต่อ endpoint, ต่อ load level) |
| `latency-histogram.csv` | การกระจายของ Response Time (ใช้วาด Percentile Chart) |

`<timestamp>-comparison-*.md` = ตาราง Before / After (คอลัมน์แรก = baseline)

**สถานะ:** `[PHASE-2]` — ยังไม่มีผล (Phase 1 เตรียม harness และ sanity-check เท่านั้น; Benchmark จะรันเมื่อเครื่องไม่มีงานอื่น)

## `phase1-sanity/` — Phase 1 sanity runs (ไม่ใช่ Benchmark)

ผลของการตรวจว่า Script รันได้ (≤ 2 VUs, ~10 วินาที) กับ stack `rms` ที่ใช้ร่วมกันในเครื่องเตรียมเอกสาร ขณะที่ Workstream อื่นรันงานอยู่
(ข้อมูล demo seed, ไม่มี perf seed) — **ห้ามนำตัวเลขในโฟลเดอร์นี้ไปใช้เป็นผล Performance**

| ไฟล์ | คำสั่ง |
|---|---|
| `smoke.txt` | `smoke.js` with `ENABLE_WRITE=false` (1 VU × 1 iteration) |
| `load-sanity*.txt` | `load.js -e VUS=1 -e RAMP_UP=2s -e HOLD=6s -e RAMP_DOWN=2s --scenario …` (`load-sanity.txt` = ก่อนเพิ่ม tag `workload`) |
| `stress-sanity.txt` | `stress.js` START_RATE=1, STEP_RATE=1, STEPS=2, STEP_DURATION=3s, MAX_VUS=2 |
| `soak-sanity.txt` / `soak-abort.txt` | `soak.js` 1 VU 10 s / SOAK_DURATION=61m → abort เพราะ JWT หมดอายุก่อน (exit 108) |
| `guard-target.txt` / `guard-vus.txt` | `API_URL=https://example.com/api` และ `VUS=500` → ปฏิเสธก่อนส่ง request (exit 107) |
| `starter.txt` / `solution.txt` | Workshop starter (placeholder 1 VU 10 s) / solution (1 VU, HOLD=1s) |
| `harness-sanity/` | `performance/bench/run.sh` กับ stack `rms` (MONITOR_PROJECT=rms, PG_CONTAINER=rms-postgres-1, 2 VUs, HOLD=8s) |
