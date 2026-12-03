# Case 4 — Stress Test: หาจุดที่ RMS เริ่มช้า (Knee)

**ทดสอบ / ทำอะไร:** เพิ่ม Requests/s เป็นขั้นบันได (open model) จนเกินความสามารถของ API แล้วอ่านผลแยกทีละขั้นจาก Tag `load_level`

## ไฟล์

- `performance/k6/stress.js` — `👉 ลองทำ (Case 4)` ที่ `START_RATE` (ปรับด้วย `-e` ไม่ต้องแก้ไฟล์)

## รัน

```bash
k6 run -e PERF_USERS=5 -e START_RATE=50 -e STEP_RATE=50 -e STEPS=4 \
  -e STEP_DURATION=20s -e STEP_RAMP=5s -e MAX_VUS=40 performance/k6/stress.js
```

(~2 นาที: 50 → 100 → 150 → 200 req/s ขั้นละ 20 วินาที, VU สูงสุด 40)

## ลองทำ

1. รันคำสั่งด้านบน → exit code `99` (ขั้นสูงไม่ผ่าน — **เป็นผลที่ตั้งใจหา**) ผลจริง:
   ```text
   http_req_duration{load_level:50}    ✓ 'p(95)<500' p(95)=61.46ms
   http_req_duration{load_level:100}   ✓ 'p(95)<500' p(95)=453.86ms
   http_req_duration{load_level:150}   ✗ 'p(95)<500' p(95)=654.9ms
   http_req_duration{load_level:200}   ✗ 'p(95)<500' p(95)=522.64ms
   http_req_failed                     ✓ 'rate<0.01' rate=0.00%
   dropped_iterations                  ✗ 'count==0' count=2513
   level=warning msg="Insufficient VUs, reached 40 active VUs and cannot initialize more"
   ```
2. หา **ขั้นแรกที่ ✗** → นั่นคือช่วงของ Knee (ในตัวอย่าง: ระหว่าง 100 ถึง 150 req/s)
3. ลองลด Load: `-e START_RATE=25 -e STEP_RATE=25` → ขั้นที่ ✓ เพิ่มขึ้น; ถ้าทุกขั้น ✓ แปลว่ายังไม่ถึงเพดาน ให้เพิ่ม `STEPS`
4. ระหว่างรัน ดู `docker stats` (คำสั่งใน Case 3) — ทรัพยากรไหนเต็มตอนที่ขั้นเริ่ม ✗

## ผลที่ควรเห็น

- **Achieved RPS ต่ำกว่า Target** และ `dropped_iterations` > 0 = k6 ไม่มี VU ว่างเพราะ API ตอบไม่ทัน
- Error Rate อาจยัง 0% — ระบบไม่ล่มแต่ **ช้า** จนไม่ผ่านเกณฑ์
- Safety brake: ถ้า Error > 20% หรือ P95 > 5 วินาทีนานกว่า 20 วินาที k6 หยุดเอง (exit code 99 + abort) และ `teardown()` ตรวจ `GET /api/health` ว่าระบบกลับมา

**ผลอ้างอิง (เครื่องเตรียมเอกสาร 2 vCPU, เครื่องว่าง, 50 → 350 req/s ขั้นละ 30 วินาที, MAX_VUS 150):**

| Target req/s | Achieved | P95 ms | Error | Dropped |
|---|---|---|---|---|
| 50 | 48.4 | 12.08 | 0% | 0 |
| 100 | 96.8 | 28.33 | 0% | 0 |
| 150 | 121.3 | 1752.79 | 0% | 526 |
| 200–350 | 198.7–281.8 | 517.58–1086.98 | 0% | 38–3034 |

ช่วงที่อิ่มตัว: host CPU idle 8%, run queue 7.3; API avg 54.1% / max 84.8% ของ 1 core; PostgreSQL 26.4%; DB active สูงสุด 2
→ **Bottleneck คือ CPU ที่ API, PostgreSQL และ k6 ใช้ร่วมกัน ไม่ใช่ Database** (`results/20261203-155200-stress-user-lb1/digest.md`)

## เฉลย / คืนค่า

- เฉลย: Knee ของเครื่องเตรียมเอกสารอยู่ระหว่าง 100–150 req/s (รอบเดียว — ขั้น 200 / 300 ดูดีกว่า 150 เพราะคิวสะสมแล้วระบาย ควรรันซ้ำก่อนสรุป) เครื่องของผู้เรียนจะต่างไป
- ไม่ต้องแก้ไฟล์จึงไม่ต้องคืนค่า · ข้อมูลไม่เปลี่ยน (stress อ่านอย่างเดียว)

*ตรวจแล้ว 3 ธ.ค. 2026 กับ perf stack แยก (:4100) ขณะเครื่องมีงานอื่น (load average 4.5 → 8.7): ผลข้อ 1 เป็นผลจริงของรอบตรวจนี้ · ข้อ 3 ไม่ได้รัน*
