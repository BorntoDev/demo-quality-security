# Case 2 — Check vs Threshold: ใส่เกณฑ์ผ่าน / ไม่ผ่าน แล้วทำให้ Threshold ไม่ผ่าน

**ทำอะไร:** ใส่ `check()` และ `thresholds` ให้ Test ของหน้าดูรายการคำร้อง (`GET /api/requests`) แล้วลองตั้งเกณฑ์ให้เข้มเกินจริง เพื่อดูว่า Threshold ที่ไม่ผ่านทำให้ k6 จบด้วย Exit Code `99`

จำนวนผู้ใช้และเวลาตั้งไว้ให้แล้ว คือ 5 VU ตลอด 30 วินาที (`vus: 5`, `duration: '30s'`) Case นี้ไม่ต้องแก้ส่วนนี้ · การเพิ่ม / ลด VU ตามเวลาด้วย Stages อยู่ใน [Case 3](3_case_load_test.md)

**ก่อนเริ่ม:** เตรียมเครื่องตาม [`setup_install.md`](setup_install.md) แล้ว คือระบบรันอยู่ และรัน seed ครบทั้ง 2 คำสั่ง (Script นี้ Login ด้วย `perf-user-001@example.com` ที่สร้างจาก `db:seed:perf`)

## ไฟล์

- ไฟล์ที่ต้องแก้: `training/module-08/starter/list-requests.js`
- เฉลย: `training/module-08/solution/list-requests.js`

Starter ทำส่วนนี้ให้แล้ว:

- `options` มี `vus: 5` และ `duration: '30s'`
- `setup()` Login ครั้งเดียวก่อนเริ่ม แล้วส่ง Token ให้ทุก VU
- `default function` คือ 1 Iteration: ดูรายการคำร้อง 1 หน้า แล้วพัก 0.5 วินาที

ต้องเติมเอง 2 จุด (ในไฟล์มีคอมเมนต์ `TODO 1`–`TODO 2` บอกตำแหน่ง):

| TODO | เติมตรงไหน | เติมอะไร |
|---|---|---|
| 1 | `options` → `thresholds` | P95 ต่ำกว่า 500 ms และ P99 ต่ำกว่า 1000 ms · Error ต่ำกว่า 1% · check ผ่านมากกว่า 99% |
| 2 | `default function` หลัง `http.get` | `check()` 2 ข้อ: Status เป็น 200 · Response มีรายการคำร้อง (`data` เป็น Array) |

## ขั้นตอน

ทุกคำสั่งรันจาก root ของ repo · ดู Exit Code หลังรันด้วย `echo $?` (macOS / Linux / WSL) หรือ `$LASTEXITCODE` (PowerShell)

### 1. รัน Starter ก่อนแก้

```bash
k6 run training/module-08/starter/list-requests.js
```

- รัน 5 VU นาน 30 วินาที
- Report **ไม่มีส่วน THRESHOLDS** แปลว่ายังไม่มีเกณฑ์ k6 จึงจบด้วย Exit Code `0` เสมอ ไม่ว่าระบบจะช้าแค่ไหน

### 2. เติม TODO 1: Thresholds

เติม `thresholds: {}` ให้มี 3 Metric (ดูวิธีเขียนจากหน้า Checks vs Thresholds 8.3.5)

| Metric | เกณฑ์ |
|---|---|
| `http_req_duration` | P95 ต่ำกว่า 500 ms และ P99 ต่ำกว่า 1000 ms |
| `http_req_failed` | Error ต่ำกว่า 1% |
| `checks` | check ผ่านมากกว่า 99% |

ค่าเหล่านี้เป็นเกณฑ์สำหรับฝึก (Training Acceptance Criteria) **ไม่ใช่ SLA ของ Production**

### 3. เติม TODO 2: check()

ใต้คอมเมนต์ `TODO 2` เขียน `check()` กับ `response` ให้มี 2 ข้อ (ดูวิธีเขียนจากหน้า Checks vs Thresholds 8.3.5)

| ชื่อ check | ตรวจอะไร |
|---|---|
| `status is 200` | Status ต้องเป็น 200 |
| `body has data[]` | Response มีรายการคำร้อง (ช่อง `data` เป็น Array) |

### 4. รันอีกครั้ง: ต้องผ่าน

```bash
k6 run training/module-08/starter/list-requests.js
```

ส่วน THRESHOLDS ต้องเป็น ✓ ทุกบรรทัด, check ทั้ง 2 ข้อเป็น ✓ และ Exit Code `0` (ตัวเลขหลัง `=` ของแต่ละเครื่องจะต่างกัน)

```text
✓ 'rate>0.99' rate=100.00%
✓ 'p(95)<500' p(95)=…ms
✓ 'p(99)<1000' p(99)=…ms
✓ 'rate<0.01' rate=0.00%
✓ status is 200
✓ body has data[]
```

### 5. ทำให้ไม่ผ่าน

แก้ `'p(95)<500'` เป็น `'p(95)<1'` แล้วรันใหม่

- `p(95)<1` แปลว่า 95% ของ Request ต้องตอบภายใน 1 ms ซึ่งเร็วเกินกว่าที่ API ทำได้จริง
- บรรทัดนี้ต้องเป็น ✗ และ Exit Code `99`

```text
✗ 'p(95)<1' p(95)=…ms
level=error msg="thresholds on metrics 'http_req_duration' have been crossed"
```

### 6. แก้กลับ

แก้กลับเป็น `'p(95)<500'` แล้วรันอีกรอบ ต้องได้ ✓ ทุกบรรทัด และ Exit Code `0`

## สิ่งที่ได้เรียนรู้

| | `check()` | `thresholds` |
|---|---|---|
| ตรวจอะไร | Response **แต่ละตัว** (Status, Body) | **ทั้ง Test** จาก Metric (P95, Error Rate, Check Rate) |
| ไม่ผ่านแล้วเป็นอย่างไร | ถูกนับเป็น % ใน `checks` — Test รันต่อ | k6 จบด้วย Exit Code `99` |

- ต้องมี `checks: ['rate>0.99']` ใน thresholds ไม่เช่นนั้น check ที่ไม่ผ่านจะไม่ทำให้ Test Fail
- ใช้ Percentile (`p(95)`) ไม่ใช้ `avg` เพราะ Average ซ่อนผู้ใช้กลุ่มที่รอนาน
- Exit Code `99` คือสิ่งที่ CI ใช้ตัดสินว่า Job ไม่ผ่าน

## ปัญหาที่พบบ่อย

| อาการ | สาเหตุ / วิธีแก้ |
|---|---|
| `Login failed for perf-user-001@example.com: HTTP 401` | ยังไม่ได้รัน `db:seed:perf` → ทำข้อ 3 ใน `setup_install.md` |
| Login ได้ `HTTP 429` | Login ถี่เกินกำหนด (20 ครั้งต่อนาที) → รอ 1 นาทีแล้วรันใหม่ · ห้ามย้าย Login ไปไว้ใน default function |
| k6 แจ้ง Syntax Error | มักลืม `,` ระหว่าง Metric ใน `thresholds` หรือระหว่าง check 2 ข้อ |

## เฉลย / คืนค่า

- รันเฉลย: `k6 run training/module-08/solution/list-requests.js`
- คืน Starter เป็นแบบเดิม: `git checkout -- training/module-08/starter/list-requests.js`
