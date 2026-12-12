// Load Test (mixed read workload) — instructor demo and benchmark (performance/bench); the Case 3 workshop uses training/module-08/starter/load-test.js
//
// k6 LOAD test — expected (normal) traffic for a few minutes: ramp up → hold → ramp down.
// Closed model (ramping-vus): each VU sends one request, thinks THINK_TIME seconds, repeats.
// Three read scenarios run in parallel (50% / 30% / 20% of the VUs) + an optional write scenario.
//
//   k6 run performance/k6/load.js                                    # 10 VUs, 30s + 2m + 15s
//   k6 run -e VUS=40 -e HOLD=3m -e PERF_USERS=10 performance/k6/load.js
//   k6 run -e ACTOR=admin performance/k6/load.js                     # admin: every request, heavier queries
//   k6 run -e ENABLE_WRITE=true -e WRITE_RATE=2 performance/k6/load.js  # + Create Request (perf stack only)
//   k6 run --scenario list_requests performance/k6/load.js           # one scenario only
//
// Env: API_URL, VUS, RAMP_UP, HOLD, RAMP_DOWN, THINK_TIME, ACTOR, PERF_USERS, PAGE_SIZE, MAX_PAGE,
//      STATUS, SEARCH, ENABLE_WRITE, WRITE_RATE, P95_MS, P99_MS, ERROR_RATE (see lib/config.js)
import { sleep } from 'k6';
import { setupActors } from './lib/auth.js';
import {
  ACTOR,
  assertLocalTarget,
  assertWithinLimits,
  CRITERIA,
  ENABLE_WRITE,
  envDuration,
  envNumber,
  READ_MIX,
  stagesSeconds,
  SUMMARY_TREND_STATS,
  THINK_TIME,
  WRITE_RATE,
} from './lib/config.js';
import * as rms from './lib/rms.js';

// ----- init context: runs once per VU before the test; no HTTP requests allowed here -------------------
// เพิ่ม Load ได้ด้วย -e VUS=10 / 20 / 40 แล้วเทียบ RPS และ P95
const VUS = envNumber('VUS', 10);
const STAGES = (target) => [
  { duration: envDuration('RAMP_UP', '30s'), target }, // ramp up
  { duration: envDuration('HOLD', '2m'), target }, // steady load ← read the results here
  { duration: envDuration('RAMP_DOWN', '15s'), target: 0 }, // ramp down
];
const share = (fraction) => Math.max(1, Math.round(VUS * fraction));

function readScenario(exec, fraction) {
  return {
    executor: 'ramping-vus',
    exec,
    startVUs: 0,
    stages: STAGES(share(fraction)),
    gracefulRampDown: '10s',
    tags: { workload: 'read' }, // lets thresholds exclude the setup() logins
  };
}

const scenarios = {
  list_requests: readScenario('listRequests', READ_MIX.list),
  request_detail: readScenario('requestDetail', READ_MIX.detail),
  dashboard_summary: readScenario('dashboardSummary', READ_MIX.dashboard),
};
if (ENABLE_WRITE) {
  // Open model: a fixed number of new requests per second, whatever the response time
  scenarios.create_request = {
    executor: 'constant-arrival-rate',
    exec: 'createRequest',
    rate: WRITE_RATE,
    timeUnit: '1s',
    duration: `${stagesSeconds(STAGES(0))}s`,
    preAllocatedVUs: 2,
    maxVUs: 10,
    tags: { workload: 'write' },
  };
}

assertLocalTarget();
assertWithinLimits({
  vus: Object.values(scenarios).reduce((sum, s) => sum + (s.maxVUs || s.stages[0].target), 0),
  durationSeconds: stagesSeconds(STAGES(0)),
});

// -e P95_MS=20 ทำให้เกณฑ์เข้มขึ้น → threshold Fail ที่ Load สูง และ exit code 99 (ค่าปกติ 500 ms)
const p95 = `p(95)<${CRITERIA.p95}`;
export const options = {
  scenarios,
  // Training acceptance criteria (example values for this course) — NOT a production SLA
  thresholds: {
    http_req_failed: [`rate<${CRITERIA.errorRate}`],
    'http_req_duration{workload:read}': [p95, `p(99)<${CRITERIA.p99}`], // every read, without setup()
    'http_req_duration{scenario:list_requests}': [p95],
    'http_req_duration{scenario:request_detail}': [p95],
    'http_req_duration{scenario:dashboard_summary}': [p95],
    ...(ENABLE_WRITE ? { 'http_req_duration{scenario:create_request}': [p95] } : {}),
    'http_reqs{workload:read}': ['count>0'], // also shows read throughput in the summary
    checks: ['rate>0.99'],
  },
  summaryTrendStats: SUMMARY_TREND_STATS,
};

// ----- setup: runs once; the return value is passed to every VU ------------------------------------
export function setup() {
  return setupActors({ admin: ACTOR === 'admin', users: ACTOR === 'user' || ENABLE_WRITE });
}

// ----- VU code: one function per scenario (options.scenarios[*].exec) --------------------------------
export function listRequests(data) {
  rms.listRequests(rms.readerFor(data));
  sleep(THINK_TIME);
}

export function requestDetail(data) {
  rms.getRequestDetail(rms.readerFor(data));
  sleep(THINK_TIME);
}

export function dashboardSummary(data) {
  rms.getDashboardSummary(rms.readerFor(data));
  sleep(THINK_TIME);
}

export function createRequest(data) {
  rms.createRequest(rms.writerFor(data));
}
