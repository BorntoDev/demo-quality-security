# Module 8 — Solutions (Workshop 8.4)

> `[PHASE-2: …]` = ตัวเลขจากเครื่อง Training ที่ยังไม่ได้วัด — ผลของผู้เรียนแต่ละคน **จะต่างกันตามเครื่อง** ให้เทียบ "รูปแบบ" ไม่ใช่ตัวเลข

## 1. เฉลย Starter (TODO 1–3)

ไฟล์เต็ม: [`solution/list-requests.js`](solution/list-requests.js) (Verified: รันกับ stack ในเครื่อง Training, 1 VU, thresholds ผ่าน)

```javascript
// TODO 1 — ramping-vus: 0 → VUS → hold → 0
startVUs: 0,
stages: [
  { duration: '15s', target: VUS }, // ramp up
  { duration: HOLD, target: VUS }, // steady load — read P95 / RPS from this part
  { duration: '10s', target: 0 }, // ramp down
],

// TODO 2 — Training acceptance criteria (NOT a production SLA)
thresholds: {
  http_req_duration: ['p(95)<500', 'p(99)<1000'],
  http_req_failed: ['rate<0.01'],
  checks: ['rate>0.99'],
},

// TODO 3 — check() records pass / fail per response; it never stops the test by itself
check(response, {
  'status is 200': (r) => r.status === 200,
  'body has data[]': (r) => Array.isArray(r.json('data')),
});
```

จุดที่มักผิด

| ข้อผิดพลาด | ผล |
|---|---|
| ใส่ `check()` แต่ไม่มี threshold `checks` | check fail กี่ครั้ง test ก็ยัง "ผ่าน" (exit code 0) |
| threshold `http_req_duration: ['avg<500']` | Average ผ่านได้แม้ 5% ของผู้ใช้รอเกิน 2 วินาที — ใช้ percentile |
| Login ใน default function | ติด 429 หลังไม่กี่วินาที และวัดเวลา bcrypt แทน endpoint |
| ไม่ใส่ `tags: { name }` กับ URL ที่มี id | k6 สร้าง metric series แยกทุก id (high cardinality) |

## 2. อ่าน Summary ของ k6

| ส่วน | อ่านอะไร |
|---|---|
| `THRESHOLDS` | ✓ / ✗ ของแต่ละเกณฑ์ — มี ✗ แม้ข้อเดียว → exit code `99` (ใช้ fail CI ได้) |
| `checks_succeeded` + รายการ ✓/✗ | ความถูกต้องของ Response (status, body) ภายใต้ Load |
| `http_req_duration` `avg / med / p(90) / p(95) / p(99) / max` | Latency — ดู p(95), p(99) ก่อน avg; แยกตาม `{scenario:…}` / `{load_level:…}` |
| `http_req_failed` | สัดส่วน response ที่ไม่ใช่ 2xx/3xx (Error Rate) |
| `http_reqs` (count, /s) | Throughput (RPS) — รวม request ใน `setup()` เล็กน้อย |
| `iterations` | จำนวนรอบของ VU function — `load.js`: 1 iteration = 1 request; `smoke.js`: 1 iteration = 4 requests |
| `vus` / `vus_max` | จำนวน VU จริง — ใน arrival-rate ถ้า `vus` ชน `maxVUs` แปลว่า API ตอบไม่ทัน |
| `dropped_iterations` | (stress) iteration ที่ k6 เริ่มไม่ได้เพราะไม่มี VU ว่าง → ระบบรับ rate นั้นไม่ไหว |

Exit codes: `0` ผ่าน, `99` threshold ไม่ผ่าน, `107` script error, `108` ถูก abort (`exec.test.abort()` หรือ `abortOnFail`)

## 3. รูปแบบผลที่คาดหวังและการตีความ

**Closed model (`load.js`, ramping-vus):** RPS ≈ VUs / (Response Time + Think Time)

| สิ่งที่เห็นใน Worksheet | ความหมาย |
|---|---|
| VUs ×2 → RPS ×2, P95 คงที่ | ยังไม่อิ่มตัว — ระบบรับ Load ได้ |
| VUs ×2 → RPS เพิ่มน้อย, P95 เพิ่มมาก | **Knee / Saturation** — มีทรัพยากรหนึ่งเต็ม request ต้องรอคิว |
| RPS คงที่, P95 เพิ่มตาม VUs เป็นเส้นตรง | อิ่มตัวเต็มที่: Response Time ≈ VUs / RPS_max − Think Time |
| Error Rate เพิ่ม | เกินขีด (timeout, connection refused, 5xx) — มักเห็นใน open model (stress) มากกว่า |

**ระบุ Bottleneck จากหลักฐาน (ไม่ใช่เดา)**

| หลักฐานตอน P95 เริ่มสูง | Bottleneck ที่น่าจะเป็น | ขั้นต่อไป |
|---|---|---|
| `rms-api-1` CPU ~100% (1 core), postgres CPU ต่ำ, เครื่องยังมี CPU ว่าง | **API process** (Node.js JS thread เดียว) | Horizontal scale (8.5), ลดงานต่อ request (log level, payload) |
| postgres CPU สูง, `active` connections ชน ~10 ต่อ instance | **Database** (query หนัก: `COUNT(*)`, `GROUP BY`, `ILIKE`) | Index / query / pagination (experiments) — เพิ่ม API ไม่ช่วย |
| `active` = 10 ตลอด, postgres CPU ไม่เต็ม | **Connection pool** รอ connection | ทดลอง pool size (experiment 02) |
| CPU รวมของเครื่อง ~100% × จำนวน core (รวม k6) | **เครื่องทั้งเครื่อง** (load generator แย่ง CPU ด้วย) | ผลนี้วัด "เครื่อง" ไม่ใช่ API — แยก k6 ไปเครื่องอื่นถ้าต้องการวัดจริง |
| Memory ของ API เพิ่มเรื่อย ๆ ไม่ลง (soak) | Memory leak / cache โตไม่จำกัด | Heap snapshot, soak นานขึ้น |

รูปแบบข้อสรุปที่ดี (เติมตัวเลขจาก Worksheet ของตัวเอง): *"จาก 20 → 40 VUs RPS เพิ่มเพียง __% แต่ P95 เพิ่มจาก __ เป็น __ ms
ขณะที่ `rms-api-1` CPU __% และ postgres __% → คอขวดคือ ____"* — มีตัวเลขอย่างน้อย 2 ชุดและชี้ทรัพยากรที่อิ่มตัว

## 4. คำตอบคำถาม (ข้อ 7 ใน workshop.md)

1. **VUs 20 → 40 RPS เพิ่มเกือบ 2 เท่าหรือไม่?** ถ้ายังไม่อิ่มตัวจะเพิ่มเกือบ 2 เท่า (Think Time 0.5 s ครอบงำ) ถ้าไม่ถึงแปลว่า Response Time เพิ่มขึ้น
   เพราะ request ต้องรอทรัพยากรที่เต็ม — ดูข้อ 2 ว่าทรัพยากรไหน
2. **ทรัพยากรไหนสูงสุด?** ขึ้นกับ Workload: `ACTOR=user` (ค่า default) query ใช้ index ของผู้ใช้คนเดียว → ส่วนใหญ่ API CPU เต็มก่อน;
   `ACTOR=admin` นับ/จัดกลุ่มทั้งตาราง 100,000 แถวทุก request → PostgreSQL CPU เต็มก่อน
3. **DB connections active สูงสุดเท่าไร ทำไมไม่เกิน ~10?** Prisma 7 ใช้ `@prisma/adapter-pg` → node-postgres `Pool` ซึ่ง `max` default = 10 ต่อ API instance
   (ตรวจแล้วใน image `rms-api:local`: pg-pool 3.14.0, `this.options.max = ... || 10`) — request ที่เกินจะรอคิวใน pool (เห็นเป็น Latency ไม่ใช่ connection เพิ่ม)
4. **Average กับ P95 ต่างกันแค่ไหน?** ที่ Load สูง Tail Latency ยืดออก — Average ถูกดึงด้วย request ส่วนใหญ่ที่เร็ว จึงซ่อนผู้ใช้ 5% ที่รอนาน;
   ใช้ P95/P99 เป็นเกณฑ์ และ Average ใช้คู่กับ Throughput เท่านั้น

## 5. ผลอ้างอิงจากเครื่อง Training (2 vCPU / 7.7 GB, cloud sandbox) `[PHASE-2]`

| ระดับ | VUs | RPS | P95 (ms) | P99 (ms) | Error % | API CPU % | DB CPU % | DB active / total |
|---|---|---|---|---|---|---|---|---|
| Baseline | 5 | `[PHASE-2]` | | | | | | |
| Load 1–4 | 10–80 | `[PHASE-2]` | | | | | | |

Stress knee (`ACTOR=user` / `ACTOR=admin`): `[PHASE-2]` · Bottleneck ที่วัดได้: `[PHASE-2]`
