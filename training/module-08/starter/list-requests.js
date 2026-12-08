// CASE 2 — Check vs Threshold (training/module-08/2_case_check_vs_threshold.md)
//
// Module 8 Workshop — STARTER: load test for Get Request List (GET /api/requests)
//
// Fill in TODO 1–3, then run (normal stack on :4000, perf seed loaded):
//   k6 run -e VUS=5 training/module-08/starter/list-requests.js
//   docker run --rm --network host -v "$PWD/training/module-08:/w:ro" grafana/k6:2.4.0 run -e VUS=5 /w/starter/list-requests.js
// Docker Desktop (macOS / Windows): add -e API_URL=http://host.docker.internal:4000/api and drop --network host
import http from 'k6/http';
import { check, sleep } from 'k6';

const API = __ENV.API_URL || 'http://localhost:4000/api';
const EMAIL = __ENV.USER_EMAIL || 'perf-user-001@example.com'; // created by `npm run db:seed:perf`
const PASSWORD = __ENV.USER_PASSWORD || 'Password123!'; // SEED_DEMO_PASSWORD (local training only)
const VUS = Number(__ENV.VUS || 5);

export const options = {
  scenarios: {
    list_requests: {
      executor: 'ramping-vus',
      // ลองทำ (Case 2): TODO 1 — เฉลยอยู่ใน training/module-08/solution/list-requests.js
      // TODO 1: start from 0 VUs, ramp up to VUS in 15s, hold VUS for 1m, then ramp down to 0 in 10s
      startVUs: 1, // ← placeholder: 1 VU for 10s
      stages: [{ duration: '10s', target: 1 }],
    },
  },
  // ลองทำ (Case 2): TODO 2 — แล้วลองตั้ง 'p(95)<1' → threshold Fail และ exit code 99 → คืนเป็น 'p(95)<500'
  // TODO 2: training acceptance criteria (not a production SLA):
  //         P95 < 500 ms, P99 < 1000 ms, error rate < 1%, more than 99% of checks pass
  thresholds: {},
};

// Given: log in ONCE and share the token with every VU (per-iteration logins hit the login rate limit)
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

  // ลองทำ (Case 2): TODO 3 — check() ที่ Fail จะทำให้ Test Fail ก็ต่อเมื่อมี threshold `checks`
  // TODO 3: check() that the status is 200 and that the body has a `data` array
  //         hint: (r) => Array.isArray(r.json('data'))

  sleep(0.5); // think time between two requests of the same user
}
