# Performance Testing (Module 8)

## 1. Endpoints ที่เตรียมไว้

| Endpoint | ลักษณะ workload |
|---|---|
| `GET /api/requests?page=&pageSize=&status=&search=` | อ่าน + count + join (search ใช้ `ILIKE` — ช้าลงเมื่อข้อมูลมาก) |
| `GET /api/requests/:id` | อ่านแถวเดียวตาม primary key |
| `POST /api/requests` | เขียน (USER token) |
| `GET /api/dashboard/summary` | `GROUP BY status` |

ทุก endpoint ต้องใช้ `Authorization: Bearer <token>` — **login ครั้งเดียวใน `setup()`** แล้วแชร์ token
(ถ้า login ทุก iteration จะติด rate limit `LOGIN_RATE_LIMIT_PER_MINUTE` และวัดเวลา bcrypt แทน endpoint ที่สนใจ)

## 2. ข้อมูลจำนวนมาก

```bash
# Docker
docker compose run --rm api-tools npm run db:seed:perf -- --users 200 --requests 100000
# หรือรันบนเครื่อง
cd apps/api && npm run db:seed:perf -- --users 200 --requests 100000
```

- สร้างผู้ใช้ `perf-user-001@example.com` … (password = `SEED_DEMO_PASSWORD`)
- รันซ้ำได้: ลบข้อมูล perf ชุดเดิมก่อน, ใช้ random seed คงที่ → ข้อมูลเหมือนเดิมทุกครั้ง
- ต้องรัน `db:seed` ก่อน (ใช้บัญชี admin เป็นผู้ review)

## 3. k6 smoke test

ตรวจว่า endpoint พร้อมก่อนเขียน load test จริง (1 VU, 1 iteration)

```bash
k6 run performance/k6/smoke.js
# ไม่มี k6 บนเครื่อง:
docker run --rm -i -e API_URL=http://host.docker.internal:4000/api grafana/k6 run - < performance/k6/smoke.js
```

Environment: `API_URL`, `USER_EMAIL`, `USER_PASSWORD`

## 4. ปรับ CPU / Memory

แก้ค่าใน `.env` แล้ว `docker compose up -d` อีกครั้ง

```dotenv
API_CPUS=0.5
API_MEMORY=256M
DB_CPUS=1.0
DB_MEMORY=512M
```

ดูการใช้ทรัพยากรระหว่างทดสอบ: `docker stats`

## 5. Scale API หลาย instance

```bash
docker compose -f docker-compose.yml -f performance/docker-compose.perf.yml up -d --build --scale api=3
curl -sI http://localhost:4000/api/health | grep -i x-upstream   # เห็น replica ที่ตอบ
# กลับสู่ค่าปกติ
docker compose up -d --remove-orphans
```

- `api-lb` (nginx) รับ request ที่พอร์ต `API_PORT` แล้วกระจายแบบ round robin ไปยังทุก replica
- nginx resolve ชื่อ `api` ใหม่ทุก 5 วินาที จึง scale ขึ้น/ลงได้โดยไม่ต้อง restart load balancer

## สิ่งที่ควรสังเกต

- `http_req_duration` p(95) / p(99), `http_req_failed`, throughput (`http_reqs`)
- ผลของ index (`apps/api/prisma/schema.prisma`) กับ query ที่ filter / sort
- `search` แบบ `contains` (ILIKE `%...%`) ใช้ index ไม่ได้
- Connection pool ของ Prisma / PostgreSQL เมื่อเพิ่ม replica
- Log level: ลด `LOG_LEVEL` เหลือ `error,warn` เพื่อลด overhead ระหว่างทดสอบ
