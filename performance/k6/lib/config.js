// Shared settings for the RMS k6 scripts (Module 8 — Performance Testing).
//
// Every value can be overridden on the command line, e.g.
//   k6 run -e VUS=20 -e HOLD=5m performance/k6/load.js
//
// Safety: the scripts refuse to run against anything other than a local / private training
// environment, and refuse load or duration above SAFETY_MAX_VUS / SAFETY_MAX_DURATION.

export const API_URL = (__ENV.API_URL || 'http://localhost:4000/api').replace(/\/+$/, '');

export function envString(name, fallback) {
  const value = __ENV[name];
  return value === undefined || value === '' ? fallback : value;
}

export function envNumber(name, fallback) {
  const raw = envString(name, undefined);
  if (raw === undefined) {
    return fallback;
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a number >= 0 (got "${raw}")`);
  }
  return value;
}

export function envBool(name, fallback) {
  const raw = envString(name, undefined);
  return raw === undefined ? fallback : ['1', 'true', 'yes'].includes(raw.toLowerCase());
}

/** A k6 duration such as "30s", "2m" or "1h" (validated so typos fail before the test starts). */
export function envDuration(name, fallback) {
  const value = envString(name, fallback);
  if (!/^\d+(ms|s|m|h)$/.test(value)) {
    throw new Error(`${name} must be a duration such as 30s, 2m or 1h (got "${value}")`);
  }
  return value;
}

export function toSeconds(duration) {
  const [, amount, unit] = /^(\d+)(ms|s|m|h)$/.exec(duration);
  const factor = { ms: 0.001, s: 1, m: 60, h: 3600 }[unit];
  return Number(amount) * factor;
}

// ----- Who calls the API -------------------------------------------------------------------------
// ACTOR=user  : regular users (each sees only their own requests — indexed, cheap queries)
// ACTOR=admin : the admin account (sees every request — COUNT / GROUP BY over the whole table)
export const ACTOR = envString('ACTOR', 'user');
if (!['user', 'admin'].includes(ACTOR)) {
  throw new Error(`ACTOR must be "user" or "admin" (got "${ACTOR}")`);
}
// PERF_USERS=0 uses USER_EMAIL (demo seed). PERF_USERS=N logs in perf-user-001 … perf-user-N
// (created by `npm run db:seed:perf`). Each login counts towards LOGIN_RATE_LIMIT_PER_MINUTE.
export const PERF_USERS = envNumber('PERF_USERS', 0);
export const USER_EMAIL = envString('USER_EMAIL', 'user@example.com');
export const ADMIN_EMAIL = envString('ADMIN_EMAIL', 'admin@example.com');
// Local training password from .env (SEED_DEMO_PASSWORD) — never a real credential
export const PASSWORD = envString('USER_PASSWORD', envString('SEED_DEMO_PASSWORD', 'Password123!'));

// ----- Workload shape ----------------------------------------------------------------------------
export const PAGE_SIZE = envNumber('PAGE_SIZE', 20); // the API allows 1–100
export const MAX_PAGE = Math.max(1, envNumber('MAX_PAGE', 5)); // list reads a random page 1..MAX_PAGE
export const STATUS_FILTER = envString('STATUS', ''); // '', PENDING, APPROVED or REJECTED
export const SEARCH = envString('SEARCH', ''); // e.g. SEARCH=laptop → ILIKE '%laptop%'
export const THINK_TIME = envNumber('THINK_TIME', 0.5); // seconds between iterations (closed model)
export const ENABLE_WRITE = envBool('ENABLE_WRITE', false); // optional Create Request scenario
export const WRITE_RATE = envNumber('WRITE_RATE', 1); // create requests per second

/** Read mix used by stress.js / soak.js (and the VU split in load.js). */
export const READ_MIX = { list: 0.5, detail: 0.3, dashboard: 0.2 };

// ----- Training acceptance criteria — example values for this course, NOT a production SLA ----------
export const CRITERIA = {
  p95: envNumber('P95_MS', 500),
  p99: envNumber('P99_MS', 1000),
  errorRate: envNumber('ERROR_RATE', 0.01),
};

export const SUMMARY_TREND_STATS = ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'];

// ----- Safety limits (shared 2-vCPU / 8 GB training machine) ------------------------------------------
export const SAFETY = {
  maxVUs: envNumber('SAFETY_MAX_VUS', 200),
  maxDurationSeconds: toSeconds(envDuration('SAFETY_MAX_DURATION', '2h')),
};

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]', 'host.docker.internal', 'api', 'api-lb'];
const PRIVATE_IPV4 = /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;

/** Load tests are only allowed against the local / private training environment. */
export function assertLocalTarget(url = API_URL) {
  const match = /^https?:\/\/(\[[^\]]+\]|[^/:]+)/i.exec(url);
  const host = match ? match[1].toLowerCase() : '';
  if (!LOCAL_HOSTS.includes(host) && !PRIVATE_IPV4.test(host)) {
    throw new Error(
      `Refusing to load-test "${host || url}". Only the local training environment is allowed ` +
        `(localhost, host.docker.internal, compose service names or a private IP).`,
    );
  }
}

/** Fails at init time (before any request) when the planned load is above the safety limits. */
export function assertWithinLimits({ vus, durationSeconds }) {
  if (vus > SAFETY.maxVUs) {
    throw new Error(`${vus} VUs is above SAFETY_MAX_VUS=${SAFETY.maxVUs} for the training machine`);
  }
  if (durationSeconds > SAFETY.maxDurationSeconds) {
    throw new Error(
      `${durationSeconds}s is above SAFETY_MAX_DURATION (${SAFETY.maxDurationSeconds}s) for the training machine`,
    );
  }
}

/** Sum of the stage durations in seconds. */
export function stagesSeconds(stages) {
  return stages.reduce((total, stage) => total + toSeconds(stage.duration), 0);
}
