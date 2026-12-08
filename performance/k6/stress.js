// CASE 4 — Stress Test: หาจุดที่เริ่มช้า (training/module-08/4_case_stress_find_the_knee.md)
//
// k6 STRESS test — raise the load step by step past normal traffic to find where the system
// starts to degrade (P95 ↑, errors ↑, achieved RPS stops following the target).
// Open model (ramping-arrival-rate): k6 starts RATE iterations per second no matter how slow the
// API becomes; 1 iteration = 1 request (READ_MIX), so the target is in requests per second.
//
//   k6 run performance/k6/stress.js            # 20 → 40 → … → 120 req/s, 1 min per step (~7 min)
//   k6 run -e START_RATE=50 -e STEP_RATE=50 -e STEPS=6 -e STEP_DURATION=45s performance/k6/stress.js
//
// Each request is tagged with load_level=<target req/s of the current step> so the end-of-test
// summary shows P95 and error rate per step (look for the first step that fails).
// Safety brake: the run aborts when the error rate or P95 is far above the criteria (abortOnFail).
//
// Env: API_URL, START_RATE, STEP_RATE, STEPS, STEP_DURATION, PREALLOCATED_VUS, MAX_VUS, ACTOR,
//      PERF_USERS, PAGE_SIZE, MAX_PAGE, STATUS, SEARCH, P95_MS, P99_MS, ERROR_RATE
import http from 'k6/http';
import { check } from 'k6';
import exec from 'k6/execution';
import { setupActors } from './lib/auth.js';
import {
  ACTOR,
  API_URL,
  assertLocalTarget,
  assertWithinLimits,
  CRITERIA,
  envDuration,
  envNumber,
  stagesSeconds,
  SUMMARY_TREND_STATS,
  toSeconds,
} from './lib/config.js';
import * as rms from './lib/rms.js';

// ลองทำ (Case 4): ปรับขั้นด้วย -e START_RATE / STEP_RATE / STEPS / STEP_DURATION แล้วหา load_level แรกที่ threshold Fail
const START_RATE = envNumber('START_RATE', 20);
const STEP_RATE = envNumber('STEP_RATE', 20);
const STEPS = envNumber('STEPS', 6);
const STEP_DURATION = envDuration('STEP_DURATION', '1m');
const RAMP = envDuration('STEP_RAMP', '10s');
const MAX_VUS = envNumber('MAX_VUS', 150);

const LEVELS = Array.from({ length: STEPS }, (_, step) => START_RATE + step * STEP_RATE);
const STAGES = LEVELS.flatMap((rate) => [
  { duration: RAMP, target: rate }, // move to the next level
  { duration: STEP_DURATION, target: rate }, // hold the level
]);
STAGES.push({ duration: RAMP, target: 0 });

assertLocalTarget();
assertWithinLimits({ vus: MAX_VUS, durationSeconds: stagesSeconds(STAGES) });

const thresholds = {
  // Training acceptance criteria — expected to FAIL at the top steps: that is what a stress test looks for
  http_req_failed: [
    `rate<${CRITERIA.errorRate}`,
    { threshold: 'rate<0.20', abortOnFail: true, delayAbortEval: '20s' }, // safety brake
  ],
  'http_req_duration{workload:read}': [
    `p(95)<${CRITERIA.p95}`,
    { threshold: 'p(95)<5000', abortOnFail: true, delayAbortEval: '20s' }, // safety brake
  ],
  'http_reqs{workload:read}': ['count>0'],
  dropped_iterations: ['count==0'], // > 0: k6 had no free VU, the API could not keep up with the rate
};
for (const level of LEVELS) {
  thresholds[`http_req_duration{load_level:${level}}`] = [`p(95)<${CRITERIA.p95}`];
  thresholds[`http_req_failed{load_level:${level}}`] = [`rate<${CRITERIA.errorRate}`];
}

export const options = {
  scenarios: {
    stress_mixed_reads: {
      executor: 'ramping-arrival-rate',
      exec: 'mixedReads',
      startRate: 0,
      timeUnit: '1s',
      preAllocatedVUs: envNumber('PREALLOCATED_VUS', 20),
      maxVUs: MAX_VUS, // if every VU is busy, k6 counts dropped_iterations instead of waiting
      stages: STAGES,
      tags: { workload: 'read' },
    },
  },
  thresholds,
  summaryTrendStats: SUMMARY_TREND_STATS,
};

/** Target rate of the current hold stage (odd stage index), or "ramp" between steps. */
function currentLevel() {
  let elapsed = (Date.now() - exec.scenario.startTime) / 1000;
  for (let index = 0; index < STAGES.length; index += 1) {
    const seconds = toSeconds(STAGES[index].duration);
    if (elapsed < seconds) {
      return index % 2 === 1 ? String(STAGES[index].target) : 'ramp';
    }
    elapsed -= seconds;
  }
  return 'ramp';
}

export function setup() {
  return setupActors({ admin: ACTOR === 'admin', users: ACTOR === 'user' });
}

export function mixedReads(data) {
  exec.vu.metrics.tags.load_level = currentLevel();
  rms.mixedRead(rms.readerFor(data));
}

// teardown: runs once after the last iteration — did the API recover after the stress?
export function teardown() {
  const response = http.get(`${API_URL}/health`, { tags: { name: 'GET /health (teardown)' } });
  check(response, { 'recovered: health 200 after the test': (r) => r.status === 200 });
}
