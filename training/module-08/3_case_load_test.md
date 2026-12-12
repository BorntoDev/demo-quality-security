# Case 3 — Load Test: ให้ Load ขึ้นลงตามเวลาด้วย Stages

**ทำอะไร:** เอา Script ของ Case 2 (มี `check()` และ `thresholds` แล้ว) มาเปลี่ยน `vus` / `duration` เป็น `stages` ให้เป็น Load Test จริง คือค่อย ๆ เพิ่มเป็น 10 VU, ค้างไว้ 2 นาที แล้วลดกลับเป็น 0 จากนั้นดูว่าระบบยังผ่านเกณฑ์ไหม

**ก่อนเริ่ม:** ทำ [Case 2](2_case_check_vs_threshold.md) แล้ว และเปิด Terminal ดู `docker stats` กับ `pg_stat_activity` ไว้ตาม [`setup_install.md`](setup_install.md) ข้อ 5

## ไฟล์

- ไฟล์ที่ต้องแก้: `training/module-08/starter/load-test.js` (เหมือนเฉลย Case 2 ทุกอย่าง ต่างแค่ยังใช้ `vus` / `duration`)
- เฉลย: `training/module-08/solution/load-test.js`

ต้องแก้จุดเดียว คือ `TODO` ใน `options`

## ขั้นตอน

ทุกคำสั่งรันจาก root ของ repo · ดู Exit Code หลังรันด้วย `echo $?` (macOS / Linux / WSL) หรือ `$LASTEXITCODE` (PowerShell)

### 1. เปลี่ยน vus / duration เป็น stages

ลบ 2 บรรทัด `vus: 5,` และ `duration: '30s',` แล้วเขียน `stages` 3 ขั้นแทน (ดูวิธีเขียนจากหน้า Stages 8.3.4: `duration` คือเวลาของขั้น, `target` คือจำนวน VU ตอนจบขั้น)

| ขั้น | เวลา | จำนวน VU ตอนจบขั้น | ช่วง |
|---|---|---|---|
| 1 | 30 วินาที | 10 | Ramp-up: เพิ่มเป็น 10 VU |
| 2 | 2 นาที | 10 | Hold: ค้างที่ 10 VU (อ่านผลช่วงนี้) |
| 3 | 15 วินาที | 0 | Ramp-down: ลดเป็น 0 VU |

ต้องลบ `duration` ออกด้วย เพราะ k6 ไม่ยอมให้ใส่ `duration` คู่กับ `stages`

### 2. รัน

```bash
k6 run training/module-08/starter/load-test.js
```

- ใช้เวลา 2 นาที 45 วินาที (30 วินาที + 2 นาที + 15 วินาที)
- ระหว่างรัน ดูหน้าต่าง `docker stats` ว่า CPU / Memory ของ API และ PostgreSQL เป็นเท่าไร

### 3. อ่านผล

- ส่วน THRESHOLDS ต้องเป็น ✓ ทุกบรรทัด และ Exit Code `0` แปลว่าระบบรับ 10 VU ได้ตามเกณฑ์
- `http_reqs` บอกจำนวน Request ทั้งหมดและ RPS (ต่อวินาที)
- Summary ของ k6 รวมช่วง Ramp-up / Ramp-down ด้วย แต่ช่วง Hold ยาวที่สุด (2 นาทีจาก 2 นาที 45 วินาที) ตัวเลขส่วนใหญ่จึงมาจากช่วง Hold

### 4. ลองต่อ (ถ้ามีเวลา)

เปลี่ยน `target` จาก `10` เป็น `40` ในขั้นที่ 1 และ 2 แล้วรันใหม่ เทียบกับรอบ 10 VU

- P95 เพิ่มขึ้นแค่ไหน และ `http_reqs` (RPS) เพิ่มขึ้นตามจำนวน VU ไหม
- CPU ใน `docker stats` ตัวไหนขึ้นสูงสุด
- ถ้าเพิ่ม VU แล้ว RPS แทบไม่เพิ่มแต่ P95 พุ่ง แปลว่าเริ่มถึงขีดจำกัด — การหาจุดนั้นจริง ๆ คือ Case 4 (Stress)

## ปัญหาที่พบบ่อย

| อาการ | สาเหตุ / วิธีแก้ |
|---|---|
| ``using `duration` and `stages` options simultaneously is not allowed`` | ยังไม่ได้ลบ `duration` → ลบออก ใช้ `stages` อย่างเดียว |
| `Login failed for perf-user-001@example.com: HTTP 401` | ยังไม่ได้รัน `db:seed:perf` → ทำข้อ 3 ใน `setup_install.md` |
| k6 แจ้ง Syntax Error | มักลืม `,` ระหว่างขั้นใน `stages` |

## เฉลย / คืนค่า

- รันเฉลย: `k6 run training/module-08/solution/load-test.js`
- คืน Starter เป็นแบบเดิม: `git checkout -- training/module-08/starter/load-test.js`
- Script วัดผลแบบเต็มของผู้สอน (ผสม 3 Endpoint, ปรับทุกค่าด้วย `-e`) อยู่ที่ `performance/k6/load.js` — ไม่ได้ใช้ใน Workshop นี้
