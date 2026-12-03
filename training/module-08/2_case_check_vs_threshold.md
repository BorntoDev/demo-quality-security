# Case 2 — Check vs Threshold: เขียน Load Test แรกและทำให้ Threshold Fail

**ทดสอบ / ทำอะไร:** เติม Starter ของ Load Test สำหรับ Get Request List (Login ครั้งเดียวใน `setup()`, Stages, Thresholds, check) แล้วตั้งเกณฑ์ให้เข้มเกินจริงเพื่อดู Threshold Fail

## ไฟล์

- `training/module-08/starter/list-requests.js` — มี TODO 1–3 และ `👉 ลองทำ (Case 2)`
- เฉลย: `training/module-08/solution/list-requests.js`

## รัน

```bash
k6 run -e VUS=5 training/module-08/starter/list-requests.js
k6 run -e VUS=5 -e HOLD=20s training/module-08/solution/list-requests.js   # เฉลย
```

## ลองทำ

1. รัน Starter ก่อนแก้ → รันได้ (1 VU 10 วินาที) แต่ **ไม่มีส่วน THRESHOLDS** = ไม่มีเกณฑ์ผ่าน / ไม่ผ่าน (`http_reqs: 21`)
2. เติม TODO
   - **TODO 1** `startVUs: 0` + Stages: ramp 15s → hold 1m → ramp down 10s
   - **TODO 2** `thresholds`: `http_req_duration: ['p(95)<500', 'p(99)<1000']`, `http_req_failed: ['rate<0.01']`, `checks: ['rate>0.99']`
   - **TODO 3** `check(response, { 'status is 200': …, 'body has data[]': (r) => Array.isArray(r.json('data')) })`
3. รันอีกครั้ง → **Pass** (ผลจริงของเฉลย, 5 VUs, HOLD 20s):
   ```text
   ✓ 'p(95)<500' p(95)=47.55ms
   ✓ 'p(99)<1000' p(99)=94.76ms
   ✓ 'rate<0.01' rate=0.00%
   ✓ status is 200   ✓ body has data[]
   ```
4. แก้ `'p(95)<500'` เป็น `'p(95)<1'` (บรรทัด `👉 ลองทำ (Case 2)`) แล้วรัน → **Fail**, exit code `99`
   ```text
   ✗ 'p(95)<1' p(95)=45.27ms
   level=error msg="thresholds on metrics 'http_req_duration' have been crossed"
   ```
5. คืนเป็น `'p(95)<500'` → Pass

## ผลที่ควรเห็น

| | `check()` | `thresholds` |
|---|---|---|
| ตรวจอะไร | Response **แต่ละตัว** (status, body) | **ทั้ง Test Run** จาก Metric (P95, Error Rate, Check Rate) |
| ไม่ผ่านแล้ว | นับเป็น Fail ใน `checks` — Test รันต่อ | exit code `99` |

- ต้องมี `checks: ['rate>0.99']` ใน thresholds — ไม่เช่นนั้น check ที่ Fail จะไม่ทำให้ Test Fail
- ใช้ Percentile (`p(95)`) ไม่ใช่ `avg` — Average ซ่อนผู้ใช้กลุ่มที่รอนาน
- ค่า 500 / 1000 ms และ 1% เป็น **Training Acceptance Criteria ไม่ใช่ SLA ของ Production**
- Login ใน `setup()` ครั้งเดียว: Login ทุก iteration จะติด `429` (20 ครั้ง/นาที/IP) และวัดเวลา bcrypt แทน API

## เฉลย / คืนค่า

- เฉลยเต็ม: `training/module-08/solution/list-requests.js` · คืนค่า: `git checkout -- training/module-08/starter/list-requests.js`
- จุดที่มักผิด: ลืม `tags: { name }` ทำให้ URL ที่มี id แยก Metric ทุก id; Login ใน default function → `429`

*ตรวจแล้ว 3 ธ.ค. 2026 กับ perf stack แยก (:4100): Starter exit 0 (ไม่มี thresholds), เฉลย exit 0, `p(95)<1` exit 99 ตามข้างบน*
