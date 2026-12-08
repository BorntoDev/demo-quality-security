// CASE 1 — Smoke Test (training/module-08/1_case_smoke_test.md)
//
// k6 SMOKE test (1 virtual user, 1 iteration): checks that the four endpoints used in
// Module 8 work before you write real load tests. It is NOT a load test.
//
//   k6 run performance/k6/smoke.js
//   docker run --rm -i -e API_URL=http://host.docker.internal:4000/api grafana/k6 run - < performance/k6/smoke.js
//
// Env: API_URL (default http://localhost:4000/api), USER_EMAIL, USER_PASSWORD,
//      ENABLE_WRITE (default true; set false to skip POST /requests, e.g. on a shared stack)
import http from 'k6/http';
import { check, group } from 'k6';

export const options = {
  vus: 1,
  iterations: 1,
  thresholds: {
    checks: ['rate==1.0'], // ทุก check ต้องผ่าน 100% ไม่เช่นนั้น Test Fail (exit code 99)
    http_req_failed: ['rate==0'],
  },
};

const API = __ENV.API_URL || 'http://localhost:4000/api';
const EMAIL = __ENV.USER_EMAIL || 'user@example.com';
const PASSWORD = __ENV.USER_PASSWORD || 'Password123!';
const ENABLE_WRITE = (__ENV.ENABLE_WRITE || 'true').toLowerCase() !== 'false';

// Log in once and share the token (logging in per iteration would hit the login rate limit
// and measure bcrypt instead of the endpoints under test).
export function setup() {
  const response = http.post(`${API}/auth/login`, JSON.stringify({ email: EMAIL, password: PASSWORD }), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(response, { 'login 200': (r) => r.status === 200 });
  return { token: response.json('accessToken') };
}

export default function ({ token }) {
  const params = { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } };
  let firstId;

  group('GET /requests', () => {
    const response = http.get(`${API}/requests?page=1&pageSize=20`, params);
    // ลองทำ (Case 1): เปลี่ยน 200 เป็น 201 แล้วรันใหม่ → check 'list 200' Fail และ exit code 99 → เปลี่ยนกลับเป็น 200
    check(response, { 'list 200': (r) => r.status === 200 });
    firstId = response.json('data.0.id');
  });

  group('GET /requests/:id', () => {
    // name tag: one metric series for every id instead of one per URL
    const response = http.get(`${API}/requests/${firstId}`, { ...params, tags: { name: 'GET /requests/:id' } });
    check(response, { 'detail 200': (r) => r.status === 200 });
  });

  if (ENABLE_WRITE) {
    group('POST /requests', () => {
      const body = JSON.stringify({ title: `k6 smoke ${Date.now()}`, description: 'Created by the k6 smoke test' });
      const response = http.post(`${API}/requests`, body, params);
      check(response, { 'create 201': (r) => r.status === 201 });
    });
  }

  group('GET /dashboard/summary', () => {
    const response = http.get(`${API}/dashboard/summary`, params);
    check(response, { 'summary 200': (r) => r.status === 200 });
  });
}
