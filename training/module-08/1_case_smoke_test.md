# Case 1 — Smoke Test: ระบบพร้อมก่อนทดสอบ Load

**ทดสอบ / ทำอะไร:** รัน k6 ด้วย 1 VU × 1 Iteration เพื่อดูว่า Login + 4 Endpoint ของ RMS ทำงาน และเห็นว่า `check()` ที่ผิด 1 ข้อทำให้ทั้ง Test Fail (exit code 99)

## เตรียมเครื่อง (ทำครั้งเดียว ใช้กับทุก Case)

```bash
docker compose up -d --build                                   # stack ปกติ: API :4000
docker compose run --rm api-tools npm run db:seed              # บัญชี demo
docker compose run --rm api-tools npm run db:seed:perf -- --users 200 --requests 100000
```

ไม่มี k6 บนเครื่อง → ใช้ Docker (รันจาก root ของ repo):

```bash
# Linux
alias k6='docker run --rm -i --network host -v "$PWD:/repo" -w /repo grafana/k6:2.4.0'
# macOS / Windows (Docker Desktop) — ส่ง API_URL ทุกครั้ง
alias k6='docker run --rm -i -v "$PWD:/repo" -w /repo -e API_URL=http://host.docker.internal:4000/api grafana/k6:2.4.0'
```

> ทดสอบเฉพาะ RMS บนเครื่องตัวเอง — Script ปฏิเสธ URL ที่ไม่ใช่ localhost / private IP และไม่รันเกิน 200 VUs หรือ 2 ชั่วโมง

## ไฟล์

- `performance/k6/smoke.js` (มีบรรทัด `👉 ลองทำ (Case 1)` เตรียมไว้)

## รัน

```bash
k6 run performance/k6/smoke.js
echo $?        # exit code
```

## ลองทำ

1. รันตามคำสั่งด้านบน → ทุกบรรทัดเป็น ✓ และ exit code `0`
   ```text
   ✓ 'rate==1.0' rate=100.00%
   ✓ login 200   ✓ list 200   ✓ detail 200   ✓ create 201   ✓ summary 200
   ```
2. เปิด `smoke.js` ที่บรรทัด `👉 ลองทำ (Case 1)` แก้ `r.status === 200` ของ `'list 200'` เป็น `=== 201` แล้วรันอีกครั้ง → **Fail**, exit code `99`
   ```text
   ✗ 'rate==1.0' rate=80.00%
   ✗ list 200
     ↳  0% — ✓ 0 / ✗ 1
   level=error msg="thresholds on metrics 'checks' have been crossed"
   ```
3. แก้กลับเป็น `200` แล้วรันอีกครั้ง → ✓ ทั้งหมด, exit code `0`

## ผลที่ควรเห็น

- `check()` ตรวจ Response ทีละตัว — ตัวที่ผิดถูกนับใน `checks` แต่ k6 ยังรันต่อ
- Test Fail เพราะ `options.thresholds.checks: ['rate==1.0']` (ทุก check ต้องผ่าน) → exit code 99 ใช้หยุด CI ได้
- ถ้า Smoke ไม่ผ่าน **ห้ามทำ Load Test ต่อ** — ตัวเลขที่ได้จะวัด Error แทน Performance

## เฉลย / คืนค่า

- คืน `r.status === 200` (หรือ `git checkout -- performance/k6/smoke.js`)
- Smoke สร้างคำร้อง 1 รายการทุกครั้ง (`POST /requests`) — ข้ามได้ด้วย `-e ENABLE_WRITE=false`
- ปัญหาที่พบบ่อย: `HTTP 401` = ยังไม่ seed / รหัสผ่านไม่ตรง `SEED_DEMO_PASSWORD` (`-e USER_PASSWORD=…`); `connection refused` ใน Docker บน macOS/Windows = ลืม `API_URL=http://host.docker.internal:4000/api`

*ตรวจแล้ว 3 ธ.ค. 2026 กับ perf stack แยก (`API_URL=http://localhost:4100/api`, ข้อมูลเดียวกัน) — ขั้น 1–3 ได้ exit code 0 → 99 → 0 ตามข้างบน*
