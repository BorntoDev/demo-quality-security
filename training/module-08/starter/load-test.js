// CASE 3 — Load Test (training/module-08/3_case_load_test.md)
//
// Module 8 Workshop — STARTER: Script เดียวกับเฉลย Case 2 (มี check() และ thresholds แล้ว)
// เหลือแค่เปลี่ยน vus / duration เป็น stages ให้ Load ขึ้นลงตามเวลา
//
// เติม TODO แล้วรันจาก root ของ repo:
//   k6 run training/module-08/starter/load-test.js
// ไม่มี k6 บนเครื่อง: ตั้ง alias ตาม setup_install.md แล้วใช้คำสั่งเดิม
// เฉลย: training/module-08/solution/load-test.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const API = __ENV.API_URL || 'http://localhost:4000/api';
const EMAIL = __ENV.USER_EMAIL || 'perf-user-001@example.com'; // created by `npm run db:seed:perf`
const PASSWORD = __ENV.USER_PASSWORD || 'Password123!'; // SEED_DEMO_PASSWORD (local training only)

export const options = {
  // TODO: ลบ vus และ duration 2 บรรทัดนี้ (ไม่ยอมให้ใส่ duration คู่กับ stages) แล้วเขียน stages 3 ขั้นแทน
  //   duration คือเวลาของขั้น, target คือจำนวน VU ตอนจบขั้น
  //   ขั้นที่ 1  30 วินาที  เพิ่มเป็น 10 VU  (Ramp-up)
  //   ขั้นที่ 2  2 นาที     ค้างที่ 10 VU    (Hold: อ่านผลช่วงนี้)
  //   ขั้นที่ 3  15 วินาที  ลดเป็น 0 VU     (Ramp-down)
  vus: 5,
  duration: '30s',

  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

// ให้มาแล้ว: Login ครั้งเดียวก่อนเริ่ม แล้วส่ง Token ให้ทุก VU (Login ทุกรอบจะติด Rate Limit ของ Login)
export function setup() {
  const response = http.post(`${API}/auth/login`, JSON.stringify({ email: EMAIL, password: PASSWORD }), {
    headers: { 'Content-Type': 'application/json' },
  });
  if (response.status !== 200) {
    throw new Error(`Login failed for ${EMAIL}: HTTP ${response.status}`);
  }
  return { token: response.json('accessToken') };
}

// ให้มาแล้ว: 1 Iteration คือดูรายการคำร้อง 1 หน้า (สุ่มหน้า 1–5 หน้าละ 20 รายการ) แล้วพัก 0.5 วินาที
export default function (data) {
  const page = 1 + Math.floor(Math.random() * 5);
  const response = http.get(`${API}/requests?page=${page}&pageSize=20`, {
    headers: { Authorization: `Bearer ${data.token}` },
    tags: { name: 'GET /requests' },
  });

  check(response, {
    'status is 200': (r) => r.status === 200,
    'body has data[]': (r) => Array.isArray(r.json('data')),
  });

  sleep(0.5); // think time between two requests of the same user
}
