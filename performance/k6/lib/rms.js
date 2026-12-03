// The four RMS API calls used in Module 8. Each function sends exactly ONE HTTP request,
// so with the arrival-rate executors "iterations per second" equals "requests per second".
//
// `name` tags group URLs such as /requests/123 and /requests/456 into one series
// ("GET /requests/:id"), so the report shows one line per endpoint instead of one per id.
import http from 'k6/http';
import { check } from 'k6';
import exec from 'k6/execution';
import { authHeaders } from './auth.js';
import { ACTOR, API_URL, MAX_PAGE, PAGE_SIZE, READ_MIX, SEARCH, STATUS_FILTER } from './config.js';

function params(actor, name) {
  return { headers: authHeaders(actor.token), tags: { name } };
}

function json(response, path) {
  try {
    return response.json(path);
  } catch {
    return undefined; // not JSON (e.g. an HTML error page from the load balancer)
  }
}

function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}

/** The account this VU reads with: one user per VU (round robin), or the admin for ACTOR=admin. */
export function readerFor(data) {
  return ACTOR === 'admin' ? data.admin : data.users[(exec.vu.idInTest - 1) % data.users.length];
}

/** Writes always use a USER account (admins cannot submit requests → 403). */
export function writerFor(data) {
  return data.users[(exec.vu.idInTest - 1) % data.users.length];
}

/** Get Request List — GET /api/requests?page=&pageSize=[&status=][&search=] */
export function listRequests(actor) {
  const page = 1 + Math.floor(Math.random() * MAX_PAGE);
  let url = `${API_URL}/requests?page=${page}&pageSize=${PAGE_SIZE}`;
  if (STATUS_FILTER) {
    url += `&status=${STATUS_FILTER}`;
  }
  if (SEARCH) {
    url += `&search=${encodeURIComponent(SEARCH)}`;
  }
  const response = http.get(url, params(actor, 'GET /requests'));
  check(response, {
    'list: status 200': (r) => r.status === 200,
    'list: data[] + meta.page': (r) => Array.isArray(json(r, 'data')) && json(r, 'meta.page') === page,
  });
  return response;
}

/** Get Request Detail — GET /api/requests/:id (an id the actor is allowed to see) */
export function getRequestDetail(actor) {
  const id = pick(actor.ids);
  const response = http.get(`${API_URL}/requests/${id}`, params(actor, 'GET /requests/:id'));
  check(response, {
    'detail: status 200': (r) => r.status === 200,
    'detail: same id': (r) => json(r, 'id') === id,
  });
  return response;
}

/** Get Dashboard Summary — GET /api/dashboard/summary (counts by status) */
export function getDashboardSummary(actor) {
  const response = http.get(`${API_URL}/dashboard/summary`, params(actor, 'GET /dashboard/summary'));
  check(response, {
    'summary: status 200': (r) => r.status === 200,
    'summary: total = pending + approved + rejected': (r) =>
      json(r, 'total') === json(r, 'pending') + json(r, 'approved') + json(r, 'rejected'),
  });
  return response;
}

/** Create Request (optional write scenario) — POST /api/requests as a USER */
export function createRequest(actor) {
  const body = JSON.stringify({
    title: `k6 load test ${exec.vu.idInTest}-${exec.vu.iterationInScenario}`,
    description: 'Created by the k6 write scenario (Module 8). Removed when the perf seed runs again.',
  });
  const response = http.post(`${API_URL}/requests`, body, params(actor, 'POST /requests'));
  check(response, {
    'create: status 201': (r) => r.status === 201,
    'create: status PENDING': (r) => json(r, 'status') === 'PENDING',
  });
  return response;
}

/** One read chosen with READ_MIX weights (50% list, 30% detail, 20% dashboard). */
export function mixedRead(actor) {
  const roll = Math.random();
  if (roll < READ_MIX.list) {
    return listRequests(actor);
  }
  if (roll < READ_MIX.list + READ_MIX.detail) {
    return getRequestDetail(actor);
  }
  return getDashboardSummary(actor);
}
