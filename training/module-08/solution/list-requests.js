// CASE 2 — Check vs Threshold: เฉลย (training/module-08/2_case_check_vs_threshold.md)
//
// Module 8 Workshop — REFERENCE SOLUTION: Load Test ของหน้าดูรายการคำร้อง (GET /api/requests)
//
//   k6 run training/module-08/solution/list-requests.js
// ไม่มี k6 บนเครื่อง: ตั้ง alias ตาม setup_install.md แล้วใช้คำสั่งเดิม
import http from 'k6/http';
import { check, sleep } from 'k6';

const API = __ENV.API_URL || 'http://localhost:4000/api';
const EMAIL = __ENV.USER_EMAIL || 'perf-user-001@example.com'; // created by `npm run db:seed:perf`
const PASSWORD = __ENV.USER_PASSWORD || 'Password123!'; // SEED_DEMO_PASSWORD (local training only)

export const options = {
  // TODO 1: 3 ขั้น รวม 45 วินาที
  stages: [
    { duration: '15s', target: 5 }, // Ramp-up: เพิ่มเป็น 5 VU
    { duration: '20s', target: 5 }, // Hold: ค้างที่ 5 VU (อ่านผลช่วงนี้)
    { duration: '10s', target: 0 }, // Ramp-down: ลดเป็น 0 VU
  ],
  // TODO 2: Training acceptance criteria (example values for this course) — NOT a production SLA.
  // A failed threshold makes `k6 run` exit with code 99, so CI can fail the job.
  thresholds: {
    // ลองทำ (Case 2): เปลี่ยน 'p(95)<500' เป็น 'p(95)<1' → threshold p(95)<1 Fail และ exit code 99 → เปลี่ยนกลับ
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

  // TODO 3: check() records pass / fail per response — it never stops the test by itself
  check(response, {
    'status is 200': (r) => r.status === 200,
    'body has data[]': (r) => Array.isArray(r.json('data')),
  });

  sleep(0.5);
}
