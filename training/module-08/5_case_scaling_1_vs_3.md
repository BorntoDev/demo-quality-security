# Case 5 — Scaling: API 1 Instance vs 3 Instances หลัง NGINX

**ทดสอบ / ทำอะไร:** รัน Workload เดียวกันกับ API 1 Instance และ 3 Instances (Horizontal Scaling + Load Balancer) แล้วเทียบ Before / After จากตัวเลขจริง

## ไฟล์

- `performance/docker-compose.perf.yml` — overlay: `api-lb` (NGINX) + `--scale api=N` (`👉 ลองทำ (Case 5)`)
- `performance/nginx/nginx.conf` — round robin, resolve ชื่อ `api` ใหม่ทุก 5 วินาที
- `performance/bench/` — `stack.sh` (perf stack แยก: compose project `rms-perf`, API :4100, DB :5532), `run.sh`, `summarize.mjs`

## รัน

```bash
# SUDO="sudo -n" ถ้า docker ต้องใช้ root
performance/bench/stack.sh up && performance/bench/stack.sh seed          # 1 API หลัง nginx + ข้อมูล 100,000 คำร้อง
performance/bench/run.sh before load.js -e VUS=40 -e THINK_TIME=0.2 -e RAMP_UP=10s -e HOLD=60s -e RAMP_DOWN=5s
REPLICAS=3 performance/bench/stack.sh up && performance/bench/stack.sh lb-check
performance/bench/run.sh after  load.js -e VUS=40 -e THINK_TIME=0.2 -e RAMP_UP=10s -e HOLD=60s -e RAMP_DOWN=5s
node performance/bench/summarize.mjs compare /tmp/compare.md training/module-08/results/*-before training/module-08/results/*-after
performance/bench/stack.sh down                                          # ลบ perf stack + volume
```

(perf stack แยกจาก stack ปกติ :4000 — ไม่กระทบงานอื่น · ใช้เวลา ~6 นาที)

## ลองทำ

1. หลัง `REPLICAS=3 … up` รัน `stack.sh lb-check` → Request กระจายครบ 3 replicas
   ```text
         4 172.19.0.3:4000
         4 172.19.0.5:4000
         4 172.19.0.6:4000
   ```
2. เทียบตาราง `compare` — Throughput / P95 ดีขึ้นจริงไหม? ใช้ Memory / CPU / DB connections เพิ่มเท่าไร?
3. คำถาม: CPU limit รวมของ 3 replicas = 3.0 แต่เครื่องมีกี่ core จริง? ผลที่ต่าง (ถ้ามี) มาจาก "หลาย instance" หรือ "ได้ CPU เพิ่ม"?

## ผลที่ควรเห็น

**ผลอ้างอิง (เครื่องเตรียมเอกสาร 2 vCPU, เครื่องว่าง, HOLD 2 นาที, รอบเดียวต่อแบบ)** — `results/20261203-comparison-user-lb1-vs-lb3-vus40.md`

| Metric | Before (1 Instance) | After (3 Instances) | Difference |
|---|---|---|---|
| Average Response Time | 13.47 ms | 15.86 ms | +17.7% |
| P95 Response Time | 48.76 ms | 49.57 ms | +1.7% |
| P99 Response Time | 107.42 ms | 122.35 ms | +13.9% |
| Throughput | 186.3 req/s | 184.0 req/s | −1.2% |
| Error Rate | 0% | 0% | 0 |
| CPU (API รวม, % ของ 1 core) | 39.9% | 56.2% | +40.9% |
| Memory (API รวม) | 114.5 MiB | 310.9 MiB | +171.5% |

**Scaling ไม่ได้ช่วยที่ Workload นี้:** baseline ยังไม่อิ่มตัว (ผ่านทุกเกณฑ์, CPU ของเครื่องยังว่าง 48%), เครื่องมีจริง 2 vCPU ที่ทุก instance + PostgreSQL + k6 แย่งกัน
และต้นทุนเพิ่ม (Memory เกือบ 3 เท่า, DB connections 10 → 30) — Scale เฉพาะเมื่อหลักฐานชี้ว่า API เป็น Bottleneck

## เฉลย / คืนค่า

- ข้อ 3: เครื่องเตรียมเอกสารมี 2 core — limit 3.0 ใช้ไม่ได้จริง ต้องดู CPU ที่ **ใช้จริง** (`docker stats`) ไม่ใช่ limit; รอบเปรียบเทียบที่ให้ 3 instances ใช้ CPU รวมเท่า baseline (`API_CPUS=0.33`) **ยังไม่ได้วัด** (เตรียมไว้ใน `performance/bench/compare.sh`)
- คืนค่า: `performance/bench/stack.sh down` (ลบ container + volume ของ perf stack) · stack ปกติไม่ถูกแตะ
- Optimization อื่น (index, connection pool, pagination, log level): แผน + patch ใน `training/module-08/experiments/` — ยังไม่ได้วัด

*ตรวจแล้ว 3 ธ.ค. 2026 (HOLD 60s, 40 VUs) ขณะเครื่องมีงานอื่น (load average 6–15, host idle 1–3%): lb-check 4/4/4 ตามข้างบน; After ช้ากว่า Before
(P95 241.83 → 313.91 ms, 145.7 → 131.9 req/s, API memory 94.3 → 257.7 MiB) — ยืนยันบทเรียนเดียวกันแต่ตัวเลขถูกรบกวน ใช้ตารางเครื่องว่างด้านบนเป็นค่าอ้างอิง*
