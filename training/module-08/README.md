# Module 8 — Performance Testing

รายละเอียดทั้งหมดอยู่ที่ [`performance/README.md`](../../performance/README.md)

สรุปสิ่งที่เตรียมไว้

- API 4 ตัวสำหรับ k6: `GET /requests`, `GET /requests/:id`, `POST /requests`, `GET /dashboard/summary`
- Seed ข้อมูลจำนวนมาก: `npm run db:seed:perf -- --users 200 --requests 100000`
- k6 smoke script (1 VU) สำหรับตรวจความพร้อม: `performance/k6/smoke.js`
- ปรับ CPU / Memory ของแต่ละ container ผ่าน `.env` (`API_CPUS`, `API_MEMORY`, `DB_CPUS`, ...)
- Scale API หลาย instance หลัง nginx load balancer: `performance/docker-compose.perf.yml`

Load / stress / spike / soak test scripts เป็นงานใน Workshop
