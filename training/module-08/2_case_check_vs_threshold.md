# Case 2 — Check vs Threshold: เขียน Load Test แรก แล้วทำให้ Threshold ไม่ผ่าน

**ทำอะไร:** เติม Script ที่เตรียมไว้ (Starter) ให้เป็น Load Test ของหน้าดูรายการคำร้อง (`GET /api/requests`) ด้วยผู้ใช้จำลอง 5 คน (5 VU) แล้วลองตั้งเกณฑ์ให้เข้มเกินจริง เพื่อดูว่า Threshold ที่ไม่ผ่านทำให้ k6 จบด้วย Exit Code `99`

**ก่อนเริ่ม:** เตรียมเครื่องตาม [`setup_install.md`](setup_install.md) แล้ว คือระบบรันอยู่ และรัน seed ครบทั้ง 2 คำสั่ง (Script นี้ Login ด้วย `perf-user-001@example.com` ที่สร้างจาก `db:seed:perf`)

## ไฟล์

- ไฟล์ที่ต้องแก้: `training/module-08/starter/list-requests.js`
- เฉลย: `training/module-08/solution/list-requests.js`

Starter ทำส่วนนี้ให้แล้ว:

- `setup()` Login ครั้งเดียวก่อนเริ่ม แล้วส่ง Token ให้ทุก VU
- `default function` คือ 1 Iteration: ดูรายการคำร้อง 1 หน้า แล้วพัก 0.5 วินาที

ต้องเติมเอง 3 จุด (ในไฟล์มีคอมเมนต์ `TODO 1`–`TODO 3` บอกตำแหน่ง):

| TODO | เติมตรงไหน | เติมอะไร |
|---|---|---|
| 1 | `options` → `stages` | 3 ขั้น: 15 วินาทีเพิ่มเป็น 5 VU · ค้างที่ 5 VU 20 วินาที · 10 วินาทีลดเป็น 0 VU |
| 2 | `options` → `thresholds` | P95 ต่ำกว่า 500 ms และ P99 ต่ำกว่า 1000 ms · Error ต่ำกว่า 1% · check ผ่านมากกว่า 99% |
| 3 | `default function` หลัง `http.get` | `check()` 2 ข้อ: Status เป็น 200 · Response มีรายการคำร้อง (`data` เป็น Array) |

## ขั้นตอน

ทุกคำสั่งรันจาก root ของ repo · ดู Exit Code หลังรันด้วย `echo $?` (macOS / Linux / WSL) หรือ `$LASTEXITCODE` (PowerShell)

### 1. รัน Starter ก่อนแก้

```bash
k6 run training/module-08/starter/list-requests.js
```

- รันได้ 1 VU นาน 10 วินาที (Stages ชั่วคราวที่ใส่ไว้ให้)
- Report **ไม่มีส่วน THRESHOLDS** แปลว่ายังไม่มีเกณฑ์ k6 จึงจบด้วย Exit Code `0` เสมอ ไม่ว่าระบบจะช้าแค่ไหน

### 2. เติม TODO 1: Stages

แทนบรรทัด `stages: [{ duration: '10s', target: 1 }]` ด้วย 3 ขั้น (`duration` คือเวลาของขั้น, `target` คือจำนวน VU ตอนจบขั้น — หน้า Stages 8.3.4)

| ขั้น | duration | target | ช่วง |
|---|---|---|---|
| 1 | `'15s'` | `5` | Ramp-up: เพิ่มเป็น 5 VU |
| 2 | `'20s'` | `5` | Hold: ค้างที่ 5 VU (อ่านผลช่วงนี้) |
| 3 | `'10s'` | `0` | Ramp-down: ลดเป็น 0 VU |

ขั้นที่ 1 เขียนว่า `{ duration: '15s', target: 5 }` ขั้นที่ 2 และ 3 เขียนแบบเดียวกัน

### 3. เติม TODO 2: Thresholds

เติม `thresholds: {}` ให้มี 3 Metric (เขียนแบบหน้า Checks vs Thresholds 8.3.5)

| Metric | เกณฑ์ | เขียนว่า |
|---|---|---|
| `http_req_duration` | P95 ต่ำกว่า 500 ms และ P99 ต่ำกว่า 1000 ms | `['p(95)<500', 'p(99)<1000']` |
| `http_req_failed` | Error ต่ำกว่า 1% | `['rate<0.01']` |
| `checks` | check ผ่านมากกว่า 99% | `['rate>0.99']` |

ค่าเหล่านี้เป็นเกณฑ์สำหรับฝึก (Training Acceptance Criteria) **ไม่ใช่ SLA ของ Production**

### 4. เติม TODO 3: check()

ใต้คอมเมนต์ `TODO 3` เขียน `check(response, { ... })` ให้มี 2 ข้อ

| ชื่อ check | ตรวจอะไร | เขียนว่า |
|---|---|---|
| `'status is 200'` | Status ต้องเป็น 200 | `(r) => r.status === 200` |
| `'body has data[]'` | Response มีรายการคำร้อง | `(r) => Array.isArray(r.json('data'))` |

### 5. รันอีกครั้ง: ต้องผ่าน

```bash
k6 run training/module-08/starter/list-requests.js
```

- ใช้เวลาราว 45 วินาที (15 + 20 + 10)
- ส่วน THRESHOLDS ต้องเป็น ✓ ทุกบรรทัด และ check ทั้ง 2 ข้อเป็น ✓
- Exit Code `0`

ตัวอย่างผลจากเครื่อง 2 vCPU (5 VU ค้าง 20 วินาที — ตัวเลขของแต่ละเครื่องจะต่างกัน):

```text
✓ 'p(95)<500' p(95)=47.55ms
✓ 'p(99)<1000' p(99)=94.76ms
✓ 'rate<0.01' rate=0.00%
✓ status is 200   ✓ body has data[]
```

### 6. ทำให้ไม่ผ่าน

แก้ `'p(95)<500'` เป็น `'p(95)<1'` แล้วรันใหม่

- `p(95)<1` แปลว่า 95% ของ Request ต้องตอบภายใน 1 ms ซึ่งเร็วเกินกว่าที่ API ทำได้จริง
- บรรทัดนี้ต้องเป็น ✗ และ Exit Code `99`

```text
✗ 'p(95)<1' p(95)=45.27ms
level=error msg="thresholds on metrics 'http_req_duration' have been crossed"
```

### 7. แก้กลับ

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
| k6 แจ้ง Syntax Error | มักลืม `,` ระหว่างขั้นใน `stages` หรือระหว่าง Metric ใน `thresholds` |
| ``using `duration` and `stages` options simultaneously is not allowed`` | ใส่ `duration` ไว้พร้อม `stages` → ลบ `duration` ออก ใช้ `stages` อย่างเดียว |

## เฉลย / คืนค่า

- รันเฉลย: `k6 run training/module-08/solution/list-requests.js`
- คืน Starter เป็นแบบเดิม: `git checkout -- training/module-08/starter/list-requests.js`
