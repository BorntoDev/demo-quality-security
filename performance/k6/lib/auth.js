// JWT login helpers. Log in ONCE in setup() and share the tokens with every VU:
// logging in per iteration would hit LOGIN_RATE_LIMIT_PER_MINUTE (HTTP 429) and would measure
// bcrypt (POST /auth/login) instead of the endpoints under test.
import http from 'k6/http';
import { check } from 'k6';
import exec from 'k6/execution';
import { ADMIN_EMAIL, API_URL, PASSWORD, PERF_USERS, USER_EMAIL } from './config.js';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export function authHeaders(token) {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

/** POST /api/auth/login → { email, role, token, expiresIn }. Aborts the test when login fails. */
export function login(email, password = PASSWORD) {
  const response = http.post(`${API_URL}/auth/login`, JSON.stringify({ email, password }), {
    headers: JSON_HEADERS,
    tags: { name: 'POST /auth/login' },
  });
  if (response.status === 429) {
    exec.test.abort(
      `Login for ${email} was rate limited (HTTP 429). Wait one minute, log in fewer users ` +
        `(PERF_USERS) or raise LOGIN_RATE_LIMIT_PER_MINUTE on the performance stack.`,
    );
  }
  const ok = check(response, { 'login 200': (r) => r.status === 200 });
  if (!ok) {
    exec.test.abort(`Login for ${email} failed with HTTP ${response.status}: ${response.body}`);
  }
  return {
    email,
    role: response.json('user.role'),
    token: response.json('accessToken'),
    expiresIn: response.json('expiresIn'),
  };
}

/** Adds the ids of the actor's newest requests (used by the Get Request Detail scenario). */
function withRequestIds(actor) {
  const response = http.get(`${API_URL}/requests?page=1&pageSize=100`, {
    headers: authHeaders(actor.token),
    tags: { name: 'GET /requests (setup)' },
  });
  const ids = response.status === 200 ? response.json('data.#.id') : [];
  if (!ids || ids.length === 0) {
    exec.test.abort(`${actor.email} has no requests to read (HTTP ${response.status}). Seed the database first.`);
  }
  return { ...actor, ids };
}

function userEmails() {
  if (PERF_USERS === 0) {
    return [USER_EMAIL];
  }
  return Array.from({ length: PERF_USERS }, (_, index) => {
    return `perf-user-${String(index + 1).padStart(3, '0')}@example.com`;
  });
}

/**
 * Logs in the accounts a script needs and returns them as setup data:
 *   { admin: Actor | null, users: Actor[] }
 * Users are always needed for writes (only USER may POST /requests); the admin only for ACTOR=admin.
 */
export function setupActors({ admin = false, users = true } = {}) {
  return {
    admin: admin ? withRequestIds(login(ADMIN_EMAIL)) : null,
    users: users ? userEmails().map((email) => withRequestIds(login(email))) : [],
  };
}
