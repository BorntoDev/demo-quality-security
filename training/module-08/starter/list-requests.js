// CASE 2 — Check vs Threshold (training/module-08/2_case_check_vs_threshold.md)
//
// Module 8 Workshop — STARTER: ใส่ check() และ thresholds ให้ Test ของหน้าดูรายการคำร้อง (GET /api/requests)
//
// เติม TODO 1–2 แล้วรันจาก root ของ repo (ระบบรันอยู่และ seed แล้ว ตาม training/module-08/setup_install.md):
//   k6 run training/module-08/starter/list-requests.js
// ไม่มี k6 บนเครื่อง: ตั้ง alias ตาม setup_install.md แล้วใช้คำสั่งเดิม
// เฉลย: training/module-08/solution/list-requests.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const API = __ENV.API_URL || 'http://localhost:4000/api';
const EMAIL = __ENV.USER_EMAIL || 'perf-user-001@example.com'; // created by `npm run db:seed:perf`
const PASSWORD = __ENV.USER_PASSWORD || 'Password123!'; // SEED_DEMO_PASSWORD (local training only)

export const options = {
  vus: 5,
  duration: '30s',

  // TODO 1: thresholds เกณฑ์ตัดสินทั้ง Test 4 ข้อ
  //   http_req_duration  P95 ต่ำกว่า 500 ms และ P99 ต่ำกว่า 1000 ms
  //   http_req_failed    Error ต่ำกว่า 1%
  //   checks             check ผ่านมากกว่า 99%
  // ลองทำ (Case 2): รันผ่านแล้ว แก้ 'p(95)<500' เป็น 'p(95)<1' แล้วรันใหม่ ต้องได้ ✗ และ exit code 99 จากนั้นแก้กลับ
  thresholds: {},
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

  // TODO 2: check() 2 ข้อกับ response
  //   'status is 200'    Status ต้องเป็น 200
  //   'body has data[]'  Response มีรายการคำร้อง (ช่อง data เป็น Array)
  sleep(0.5); // think time between two requests of the same user
}
