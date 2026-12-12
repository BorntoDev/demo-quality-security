// CASE 2 — Check vs Threshold (training/module-08/2_case_check_vs_threshold.md)
//
// Module 8 Workshop — STARTER: Load Test ของหน้าดูรายการคำร้อง (GET /api/requests)
//
// เติม TODO 1–3 แล้วรันจาก root ของ repo (ระบบรันอยู่และ seed แล้ว ตาม training/module-08/setup_install.md):
//   k6 run training/module-08/starter/list-requests.js
// ไม่มี k6 บนเครื่อง: ตั้ง alias ตาม setup_install.md แล้วใช้คำสั่งเดิม
// เฉลย: training/module-08/solution/list-requests.js
import http from "k6/http";
import { check, sleep } from "k6";

const API = __ENV.API_URL || "http://localhost:4000/api";
const EMAIL = __ENV.USER_EMAIL || "perf-user-001@example.com"; // created by `npm run db:seed:perf`
const PASSWORD = __ENV.USER_PASSWORD || "Password123!"; // SEED_DEMO_PASSWORD (local training only)

export const options = {
  // TODO 1: Stages 3 ขั้น
  //   ขั้นที่ 1  15 วินาที  เพิ่มเป็น 5 VU  (Ramp-up)
  //   ขั้นที่ 2  20 วินาที  ค้างที่ 5 VU    (Hold: อ่านผลช่วงนี้)
  //   ขั้นที่ 3  10 วินาที  ลดเป็น 0 VU    (Ramp-down)
  stages: [{ duration: "10s", target: 1 }],

  // TODO 2: เกณฑ์ตัดสินทั้ง Test 4 ข้อ
  //   http_req_duration  P95 ต่ำกว่า 500 ms และ P99 ต่ำกว่า 1000 ms  เขียนว่า ['p(95)<500', 'p(99)<1000']
  //   http_req_failed    Error ต่ำกว่า 1%                           เขียนว่า ['rate<0.01']
  //   checks             check ผ่านมากกว่า 99%                      เขียนว่า ['rate>0.99']
  thresholds: {},
};

// ให้มาแล้ว: Login ครั้งเดียวก่อนเริ่ม แล้วส่ง Token ให้ทุก VU (Login ทุกรอบจะติด Rate Limit ของ Login)
export function setup() {
  const response = http.post(
    `${API}/auth/login`,
    JSON.stringify({ email: EMAIL, password: PASSWORD }),
    {
      headers: { "Content-Type": "application/json" },
    },
  );
  if (response.status !== 200) {
    throw new Error(`Login failed for ${EMAIL}: HTTP ${response.status}`);
  }
  return { token: response.json("accessToken") };
}

// ให้มาแล้ว: 1 Iteration คือดูรายการคำร้อง 1 หน้า (สุ่มหน้า 1–5 หน้าละ 20 รายการ) แล้วพัก 0.5 วินาที
export default function (data) {
  const page = 1 + Math.floor(Math.random() * 5);
  const response = http.get(`${API}/requests?page=${page}&pageSize=20`, {
    headers: { Authorization: `Bearer ${data.token}` },
    tags: { name: "GET /requests" },
  });

  // TODO 3: check() 2 ข้อกับ response
  //   'status is 200'    Status ต้องเป็น 200
  //   'body has data[]'  Response มีรายการคำร้อง

  sleep(0.5); // think time between two requests of the same user
}
