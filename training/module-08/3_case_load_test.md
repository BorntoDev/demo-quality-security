# Case 3 — Load Test: เพิ่ม Load ทีละระดับ แล้วอ่าน P95, RPS, Error Rate

**ทดสอบ / ทำอะไร:** รัน Workload ผสมของ RMS (List 50% / Detail 30% / Dashboard 20%) ที่หลายระดับ VUs พร้อมดู CPU, RAM และ DB Connections เพื่อหาว่าระดับไหนเริ่มช้า

## ไฟล์

- `performance/k6/load.js` — `👉 ลองทำ (Case 3)` ที่ `VUS` และ `p95` (ไม่ต้องแก้ไฟล์ ใช้ `-e`)
- `performance/k6/lib/rms.js` — 4 API calls + checks · `performance/k6/lib/config.js` — ค่า Env ทั้งหมด

## รัน

```bash
for vus in 10 20 40 80; do
  k6 run -e VUS=$vus -e PERF_USERS=5 -e RAMP_UP=10s -e HOLD=45s -e RAMP_DOWN=5s performance/k6/load.js
done
```

ระหว่างรัน เปิดอีก 2 Terminal:

```bash
docker stats --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}"     # CPU 100% = 1 core
docker compose exec postgres psql -U rms -d request_management \
  -c "SELECT state, count(*) FROM pg_stat_activity WHERE datname = current_database() GROUP BY state;"
```

## ลองทำ

1. รัน `VUS=10` → Pass (ผลจริง, HOLD 30s): `{ workload:read } p(95)=30.92ms`, exit code `0`
2. รันระดับ 20 / 40 / 80 แล้วจดลงตาราง (อ่านบรรทัด `{ workload:read }` และ `http_reqs`)

   | VUs | RPS | P95 (ms) | P99 (ms) | Error % | API CPU % | DB CPU % | DB connections (active / total) |
   |---|---|---|---|---|---|---|---|
   | 10 | | | | | | | |
   | 20 | | | | | | | |
   | 40 | | | | | | | |
   | 80 | | | | | | | |

3. ทำให้ Fail: `k6 run -e VUS=40 -e PERF_USERS=5 -e P95_MS=20 -e RAMP_UP=10s -e HOLD=30s -e RAMP_DOWN=5s performance/k6/load.js` → exit code `99`
   ```text
   ✗ 'p(95)<20' p(95)=57.47ms
   level=error msg="thresholds on metrics 'http_req_duration{scenario:dashboard_summary}, ..."
   ```
4. รันโดยไม่ใส่ `P95_MS` (ค่าปกติ 500 ms) → Pass

## ผลที่ควรเห็น

- ช่วงแรก **RPS เพิ่มตาม VUs** (RPS ≈ VUs ÷ (Response Time + Think Time 0.5 s)) แล้วถึงจุดหนึ่ง **RPS หยุดเพิ่มแต่ P95 พุ่ง** = อิ่มตัว (ระดับขึ้นกับเครื่อง)
- Error Rate มักยัง 0% — k6 รอ Response ก่อนส่งต่อ ความช้าจึงไปอยู่ที่ Latency
- DB connections `active` ไม่เกิน ~10 ต่อ API instance (connection pool ของ node-postgres `max` = 10) — ผลจริงระหว่างรัน 40 VUs: `active 1, idle 10`

| สิ่งที่เห็น | ความหมาย |
|---|---|
| VUs ×2 → RPS ×2, P95 คงที่ | ยังไม่อิ่มตัว |
| VUs ×2 → RPS เพิ่มน้อย, P95 เพิ่มมาก | Knee — ทรัพยากรหนึ่งเต็ม (ไป Case 4) |
| API CPU ~100% ของ 1 core, PostgreSQL ว่าง | API (Node.js thread เดียว) เป็นคอขวด |
| PostgreSQL CPU สูง หรือ `active` ชน 10 | Database / connection pool เป็นคอขวด |
| CPU ทั้งเครื่องเต็ม (รวม k6) | เครื่องทั้งเครื่องเป็นคอขวด |

**ผลอ้างอิง (เครื่องเตรียมเอกสาร 2 vCPU, เครื่องว่าง, ช่วง Hold 2 นาที):** 40 VUs, Think Time 0.2 s → 186.3 req/s, avg 13.47 ms, P95 48.76 ms,
P99 107.42 ms, Error 0% — `results/20261203-155644-before-lb1-user-vus40/digest.md`

## เฉลย / คืนค่า

- ตอบให้ได้พร้อมตัวเลขจากตาราง: (1) 20 → 40 VUs RPS เพิ่มเกือบ 2 เท่าไหม — ถ้าไม่ แปลว่า Response Time เพิ่มเพราะรอทรัพยากรที่เต็ม
  (2) ตอน P95 สูง ทรัพยากรไหนสูงสุด (3) DB active สูงสุดเท่าไร — ไม่เกิน ~10 เพราะ pool (4) Average กับ P95 ต่างกันแค่ไหน — Average ซ่อน Tail
- รูปแบบข้อสรุป: *"จาก 20 → 40 VUs RPS เพิ่มเพียง __% แต่ P95 เพิ่มจาก __ เป็น __ ms ขณะที่ API CPU __% และ postgres __% → คอขวดคือ ____"*
- ไม่ต้องแก้ไฟล์จึงไม่ต้องคืนค่า · ถ้าเปิด `-e ENABLE_WRITE=true` ให้ reset ข้อมูลด้วย `db:seed:perf` อีกครั้ง
- `HTTP 429` ตอน login = รันติดกันเกิน 20 login/นาที → รอ 1 นาที หรือลด `PERF_USERS`

*ตรวจแล้ว 3 ธ.ค. 2026 กับ perf stack แยก (:4100) ขณะเครื่องมีงานอื่น (load average ~5): VUS=10 exit 0, VUS=40 + `P95_MS=20` exit 99 ตามข้างบน
— ตัวเลขช่วงตรวจนี้ใช้ดูรูปแบบเท่านั้น ตัวเลขอ้างอิงคือผลเครื่องว่างด้านบน · ระดับ 20 และ 80 VUs ไม่ได้รันในการตรวจรอบนี้*
