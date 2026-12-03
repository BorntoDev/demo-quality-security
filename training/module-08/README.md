# Module 8 — Performance Testing (1 ชม. 15 นาที)

> Training branch `training/m08` — ไม่ใช่ `main`. ทุกอย่างในโมดูลนี้รันกับ **Local Training Environment** เท่านั้น
> ตัวเลขที่ระบุ `[PHASE-2: …]` คือช่องที่ **ยังไม่ได้วัดจริง** (จะเติมจาก Benchmark ในเครื่องที่ไม่มีงานอื่นรันพร้อมกัน) — ห้ามนำไปสอนเป็นผลจริงก่อนเติม

## Learning Objectives

- เข้าใจประเภทของ Performance Testing (Smoke, Load, Stress, Soak — Spike เป็นเนื้อหาเสริม)
- อ่าน Performance Metrics ได้ (Response Time, P50/P95/P99, Throughput, Error Rate, Resource Utilization)
- เขียน Test Script ด้วย k6 กับ API จริงของ RMS (JWT Authentication)
- วิเคราะห์ Bottleneck จากหลักฐานที่วัดได้ (k6 + `docker stats` + `pg_stat_activity`)
- เข้าใจ Vertical Scaling และ Horizontal Scaling (NestJS API 1 → 3 instances หลัง NGINX)
- เปรียบเทียบผล Performance ก่อนและหลัง Optimization ภายใต้ Workload เดียวกัน

## Time Plan

| Section | เวลา | รูปแบบ | ไฟล์ที่ใช้ |
|---|---|---|---|
| 8.1 Performance Testing Fundamentals | 10 นาที | Theory + Load Profile Diagram | – |
| 8.2 Performance Metrics | 10 นาที | Theory + Percentile Chart | ผล `smoke.js` / `load.js` |
| 8.3 Performance Testing — k6 | 15 นาที | Theory + Live Demo | [`performance/k6/smoke.js`](../../performance/k6/smoke.js), [`load.js`](../../performance/k6/load.js) |
| 8.4 Performance Testing Workshop | 25 นาที | Hands-on | [`workshop.md`](workshop.md), [`starter/`](starter), [`stress.js`](../../performance/k6/stress.js) |
| 8.5 Scaling & Optimization | 10 นาที | Instructor Demo (ผลที่วัดไว้ล่วงหน้า) | [`performance/bench/`](../../performance/bench), [`results/`](results) |
| 8.6 Course Wrap-up | 5 นาที | สรุป 8 Modules | – |

## ไฟล์ในโมดูลนี้

| Path | เนื้อหา |
|---|---|
| [`instructor-guide.md`](instructor-guide.md) | เตรียมเครื่อง, ลำดับการสอน, Demo Script, Workload Design, Known Issues, Reset |
| [`workshop.md`](workshop.md) | Workshop 8.4 (9 ส่วน) + Worksheet บันทึกผล |
| [`solutions.md`](solutions.md) | เฉลย Starter, วิธีอ่านผล, Bottleneck ที่คาดหวัง, คำตอบคำถามท้าย Workshop |
| [`starter/list-requests.js`](starter/list-requests.js) / [`solution/list-requests.js`](solution/list-requests.js) | Starter (TODO 1–3) และเฉลยของ Workshop |
| [`experiments/`](experiments) | Optimization experiments (patch + แผน Before/After) — **ไม่ได้ commit เข้า `apps/`** |
| [`results/`](results) | ผล Benchmark จริง (k6 summary JSON, `docker stats`, `pg_stat_activity` CSV, digest) |
| [`../../performance/`](../../performance/README.md) | k6 scripts, NGINX overlay, benchmark harness (ตำแหน่งเดิมของ Project) |

## Quick Start (นักเรียน)

```bash
docker compose up -d --build                                   # stack ปกติ (:4000)
docker compose run --rm api-tools npm run db:seed              # demo accounts
docker compose run --rm api-tools npm run db:seed:perf -- --users 200 --requests 100000
k6 run performance/k6/smoke.js                                 # ทุก check ต้องผ่าน
k6 run -e VUS=10 -e PERF_USERS=5 performance/k6/load.js
```

ไม่มี k6 บนเครื่อง: `docker run --rm --network host -v "$PWD/performance/k6:/scripts:ro" grafana/k6:2.4.0 run /scripts/smoke.js`
(Docker Desktop: ไม่ใช้ `--network host` แต่ส่ง `-e API_URL=http://host.docker.internal:4000/api`)

## สถานะ (Phase 1)

| รายการ | สถานะ | หลักฐาน |
|---|---|---|
| `smoke.js`, `load.js`, `stress.js`, `soak.js`, starter / solution | **Verified** — sanity run ≤ 2 VUs, ~10 วินาที กับ stack ในเครื่อง (k6 v2.4.0) | `REPORT.md` |
| Create Request write scenario | **Proposed** — ตรวจ config ด้วย `k6 inspect` แล้ว ยังไม่ได้ส่ง POST จริง (จะรันบน perf stack) | |
| Benchmark harness (`performance/bench/`) | `run.sh` + `summarize.mjs` **Verified** (sanity run); `stack.sh` / `compare.sh` **Proposed** | |
| ผล Load / Stress / Before–After / Optimization | `[PHASE-2]` ยังไม่ได้รัน | |
