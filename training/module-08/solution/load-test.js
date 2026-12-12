// CASE 3 — Load Test: เฉลย (training/module-08/3_case_load_test.md)
//
// Module 8 Workshop — REFERENCE SOLUTION: Script ของ Case 2 ที่เปลี่ยน vus / duration เป็น stages
//
//   k6 run training/module-08/solution/load-test.js
// ไม่มี k6 บนเครื่อง: ตั้ง alias ตาม setup_install.md แล้วใช้คำสั่งเดิม
import http from 'k6/http';
import { check, sleep } from 'k6';

const API = __ENV.API_URL || 'http://localhost:4000/api';
const EMAIL = __ENV.USER_EMAIL || 'perf-user-001@example.com'; // created by `npm run db:seed:perf`
const PASSWORD = __ENV.USER_PASSWORD || 'Password123!'; // SEED_DEMO_PASSWORD (local training only)

export const options = {
  // TODO: 3 ขั้น รวม 2 นาที 45 วินาที (vus และ duration ถูกลบออกแล้ว)
  stages: [
    { duration: '30s', target: 10 }, // Ramp-up: เพิ่มเป็น 10 VU
    { duration: '2m', target: 10 }, // Hold: ค้างที่ 10 VU (อ่านผลช่วงนี้)
    { duration: '15s', target: 0 }, // Ramp-down: ลดเป็น 0 VU
  ],
  // ลองต่อ (Case 3): เปลี่ยน target 10 เป็น 40 ในขั้นที่ 1 และ 2 แล้วเทียบ P95 กับ http_reqs

  // จาก Case 2 — Training acceptance criteria, NOT a production SLA
  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

export function setup() {
  const response = http.post(`${API}/auth/login`, JSON.stringify({ email: EMAIL, password: PASSWORD }), {
    headers: { 'Content-Type': 'application/json' },
  });
  if (response.status !== 200) {
    throw new Error(`Login failed for ${EMAIL}: HTTP ${response.status}`);
  }
  return { token: response.json('accessToken') };
}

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

  sleep(0.5);
}
