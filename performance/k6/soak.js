// k6 SOAK test (instructor reference — too long for the classroom) — normal load for a long time
// to find problems that only appear over time: memory leaks, connection-pool exhaustion,
// growing tables / logs, slow degradation.
//
//   k6 run performance/k6/soak.js                             # 10 VUs, 1m + 30m + 1m
//   k6 run -e VUS=20 -e SOAK_DURATION=2h performance/k6/soak.js
//
// Requests are tagged soak_phase=early | middle | late (thirds of the hold period); the summary shows
// P95 per phase — "late" much slower than "early" points to degradation over time.
// Watch the API container memory with `docker stats` during the run (performance/bench/run.sh
// samples it to CSV).
//
// The JWT from setup() expires after JWT_EXPIRES_IN_SECONDS (default 3600). setup() aborts when
// the soak would outlive the token; raise JWT_EXPIRES_IN_SECONDS (max 86400) on the perf stack.
//
// Env: API_URL, VUS, RAMP_UP, SOAK_DURATION, RAMP_DOWN, THINK_TIME, ACTOR, PERF_USERS, … (lib/config.js)
import { sleep } from 'k6';
import exec from 'k6/execution';
import { setupActors } from './lib/auth.js';
import {
  ACTOR,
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

const VUS = envNumber('VUS', 10);
const THINK = envNumber('THINK_TIME', 1);
const RAMP_UP = envDuration('RAMP_UP', '1m');
const SOAK = envDuration('SOAK_DURATION', '30m');
const STAGES = [
  { duration: RAMP_UP, target: VUS },
  { duration: SOAK, target: VUS },
  { duration: envDuration('RAMP_DOWN', '1m'), target: 0 },
];
const TOTAL_SECONDS = stagesSeconds(STAGES);

assertLocalTarget();
assertWithinLimits({ vus: VUS, durationSeconds: TOTAL_SECONDS });

const p95 = `p(95)<${CRITERIA.p95}`;
export const options = {
  scenarios: {
    soak_mixed_reads: {
      executor: 'ramping-vus',
      exec: 'mixedReads',
      startVUs: 0,
      stages: STAGES,
      tags: { workload: 'read' },
    },
  },
  // Training acceptance criteria — NOT a production SLA
  thresholds: {
    http_req_failed: [`rate<${CRITERIA.errorRate}`],
    'http_req_duration{workload:read}': [p95, `p(99)<${CRITERIA.p99}`],
    'http_req_duration{soak_phase:early}': [p95],
    'http_req_duration{soak_phase:middle}': [p95],
    'http_req_duration{soak_phase:late}': [p95],
    'http_reqs{workload:read}': ['count>0'],
    checks: ['rate>0.99'],
  },
  summaryTrendStats: SUMMARY_TREND_STATS,
};

export function setup() {
  const data = setupActors({ admin: ACTOR === 'admin', users: ACTOR === 'user' });
  const actor = data.admin || data.users[0];
  if (actor.expiresIn < TOTAL_SECONDS) {
    exec.test.abort(
      `The JWT expires after ${actor.expiresIn}s but the soak runs ${TOTAL_SECONDS}s — ` +
        'raise JWT_EXPIRES_IN_SECONDS on the performance stack or shorten SOAK_DURATION.',
    );
  }
  return data;
}

function soakPhase() {
  const inHold = (Date.now() - exec.scenario.startTime) / 1000 - toSeconds(RAMP_UP);
  const third = toSeconds(SOAK) / 3;
  if (inHold < 0 || inHold >= 3 * third) {
    return 'ramp';
  }
  return inHold < third ? 'early' : inHold < 2 * third ? 'middle' : 'late';
}

export function mixedReads(data) {
  exec.vu.metrics.tags.soak_phase = soakPhase();
  rms.mixedRead(rms.readerFor(data));
  sleep(THINK);
}
