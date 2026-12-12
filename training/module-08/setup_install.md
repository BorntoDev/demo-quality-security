# เตรียมเครื่องก่อน Workshop — Module 8

ทำครั้งเดียว ใช้กับทุก Case ใน Module นี้ (Case 1–5) · รันทุกคำสั่งจาก root ของ repo

ภาพรวม: **k6 (บนเครื่อง)** → `http://localhost:4000/api` → **API ใน Docker** → **PostgreSQL ใน Docker**

- Docker Desktop รันระบบที่เราจะทดสอบ (RMS)
- k6 คือเครื่องมือยิง Load รันด้วยคำสั่ง `k6 run ...` ใน Terminal

> ทดสอบเฉพาะ RMS บนเครื่องตัวเอง — Script ปฏิเสธ URL ที่ไม่ใช่ localhost / private IP และไม่รันเกิน 200 VUs หรือ 2 ชั่วโมง

## 1. เปิด Docker Desktop

ระบบ RMS (`postgres`, `api`, `web`) ตั้ง `restart: unless-stopped` ไว้ ถ้าเคยรันไว้ตั้งแต่ Module ก่อน เปิด Docker Desktop แล้วจะกลับมาเอง

## 2. ติดตั้ง k6

ต้องมี internet

```bash
# macOS (Homebrew)
brew install k6

# Windows (Windows Package Manager)
winget install k6 --source winget
```

เช็กว่าติดตั้งแล้ว:

```bash
k6 version
```

ต้องเห็นเลขเวอร์ชัน (repo นี้ใช้ k6 2.4.0 ตาม image `grafana/k6:2.4.0`)

k6 ที่ติดตั้งในเครื่องยิงไปที่ `http://localhost:4000/api` เป็นค่าเริ่มต้น **ไม่ต้องตั้ง `API_URL`**

> ติดตั้งไม่ได้ (เช่น ไม่มี internet) → ใช้ k6 ผ่าน Docker แทน ดู [ไม่มี k6 บนเครื่อง](#ไม่มี-k6-บนเครื่อง-ทางสำรอง)

## 3. ใส่ข้อมูลทดสอบ

```bash
# บัญชี demo (รันซ้ำได้ ไม่สร้างซ้ำ)
docker compose run --rm api-tools npm run db:seed

# ผู้ใช้ 200 คน + คำร้อง 100,000 รายการ สำหรับ Performance Test
docker compose run --rm api-tools npm run db:seed:perf -- --users 200 --requests 100000
```

## 4. เช็กว่าระบบพร้อม

เปิด http://localhost:4000/api/health ใน Browser ต้องเห็น `"status":"ok"`

ถ้าไม่ขึ้น ให้เปิดระบบ:

```bash
docker compose up -d
```

> ห้องเรียนที่ไม่มี internet ห้ามใส่ `--build` เพราะการ build ต้องโหลดของจาก internet (ดู [`training/offline/README.md`](../offline/README.md) ข้อ 5)

## 5. เปิด Terminal เพิ่ม 2 หน้าต่าง

เปิดค้างไว้ดูระหว่างรัน Load

หน้าต่างที่ 1 — CPU / Memory ของแต่ละ Container (CPU 100% = 1 core):

```bash
docker stats --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}"
```

หน้าต่างที่ 2 — DB Connections (รันซ้ำเมื่ออยากดูค่าล่าสุด):

```bash
docker compose exec postgres psql -U rms -d request_management -c "SELECT state, count(*) FROM pg_stat_activity WHERE datname = current_database() GROUP BY state;"
```

## ไม่มี k6 บนเครื่อง (ทางสำรอง)

ใช้ k6 ผ่าน Docker ด้วย image `grafana/k6:2.4.0` — `alias` ใช้ได้ใน bash / zsh (macOS Terminal, Linux, Windows ใน WSL 2) และต้องรันจาก root ของ repo

```bash
# macOS / Windows (Docker Desktop) — ต้องส่ง API_URL ทุกครั้ง
alias k6='docker run --rm -i -v "$PWD:/repo" -w /repo -e API_URL=http://host.docker.internal:4000/api grafana/k6:2.4.0'

# Linux
alias k6='docker run --rm -i --network host -v "$PWD:/repo" -w /repo grafana/k6:2.4.0'
```

## ปัญหาที่พบบ่อย

| อาการ | สาเหตุ / วิธีแก้ |
|---|---|
| ไม่พบคำสั่ง `k6` | ยังไม่ได้ติดตั้ง → ข้อ 2 หรือใช้ทางสำรอง |
| `HTTP 401` ตอนรัน k6 | ยังไม่ seed หรือรหัสผ่านไม่ตรง `SEED_DEMO_PASSWORD` → ทำข้อ 3 อีกครั้ง |
| `connection refused` | ระบบยังไม่ขึ้น → ข้อ 4 · ถ้าใช้ k6 ผ่าน Docker บน macOS / Windows แปลว่าลืม `API_URL` |
| `Set JWT_SECRET in .env` ตอน `docker compose up` | ยังไม่มีไฟล์ `.env` → `cp .env.example .env` |

## ต่อไป

[Case 1 — Smoke Test](1_case_smoke_test.md)
