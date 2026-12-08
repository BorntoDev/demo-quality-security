#!/usr/bin/env bash
# Shared settings for the Module 8 benchmark harness (sourced by stack.sh, run.sh, compare.sh).
#
# The harness runs its OWN compose project (default "rms-perf") on its own ports, so it never touches
# the normal `rms` stack students use for the other modules. Everything here is LOCAL TRAINING ONLY.
set -euo pipefail

BENCH_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$BENCH_DIR/../.." && pwd)"

PERF_PROJECT="${PERF_PROJECT:-rms-perf}"
PERF_API_PORT="${PERF_API_PORT:-4100}"   # api (direct) or api-lb (nginx) on the host
PERF_DB_PORT="${PERF_DB_PORT:-5532}"     # postgres on the host (psql / GUI tools)
PERF_WEB_PORT="${PERF_WEB_PORT:-3100}"   # web is not started; compose still interpolates the value
API_URL="${API_URL:-http://localhost:${PERF_API_PORT}/api}"

# Prefix for docker when it needs root, e.g. SUDO="sudo -n" on a Linux host. Empty on Docker Desktop.
SUDO="${SUDO:-}"
K6_IMAGE="${K6_IMAGE:-grafana/k6:2.4.0}"
RESULTS_DIR="${RESULTS_DIR:-$ROOT/training/module-08/results}"
RAW_DIR="${RAW_DIR:-$BENCH_DIR/.raw}"     # large raw k6 samples (git-ignored)

# Stack configuration for this run (exported to compose; .env still provides passwords / secrets)
LB="${LB:-1}"                                 # 1 = nginx overlay (api-lb), 0 = API published directly
REPLICAS="${REPLICAS:-1}"
API_CPUS="${API_CPUS:-1.0}"
API_MEMORY="${API_MEMORY:-512M}"
DB_CPUS="${DB_CPUS:-2.0}"
DB_MEMORY="${DB_MEMORY:-1G}"
LOG_LEVEL="${LOG_LEVEL:-error,warn}"          # one log line per request costs CPU; see experiments
LOGIN_RATE_LIMIT_PER_MINUTE="${LOGIN_RATE_LIMIT_PER_MINUTE:-100}"  # setup() logs in PERF_USERS + admin
JWT_EXPIRES_IN_SECONDS="${JWT_EXPIRES_IN_SECONDS:-7200}"           # long enough for soak.js runs

if [[ "$PERF_PROJECT" == "rms" ]]; then
  echo "Refusing to use compose project 'rms' (the normal stack). Pick another PERF_PROJECT." >&2
  exit 1
fi

log() { printf '\033[1;35m[bench]\033[0m %s\n' "$*" >&2; }

docker_() { $SUDO docker "$@"; }

# docker compose for the perf project (passwords and JWT secret still come from the project's .env)
dc() {
  local files=(-f "$ROOT/docker-compose.yml")
  if [[ "$LB" == 1 ]]; then
    files+=(-f "$ROOT/performance/docker-compose.perf.yml")
  fi
  if [[ -n "${API_IMAGE:-}" ]]; then
    files+=(-f "$BENCH_DIR/compose.api-image.yml") # experiment image instead of rms-api:local
  fi
  $SUDO env API_IMAGE="${API_IMAGE:-}" \
    API_PORT="$PERF_API_PORT" POSTGRES_PORT="$PERF_DB_PORT" WEB_PORT="$PERF_WEB_PORT" \
    API_CPUS="$API_CPUS" API_MEMORY="$API_MEMORY" DB_CPUS="$DB_CPUS" DB_MEMORY="$DB_MEMORY" \
    LOG_LEVEL="$LOG_LEVEL" LOGIN_RATE_LIMIT_PER_MINUTE="$LOGIN_RATE_LIMIT_PER_MINUTE" \
    JWT_EXPIRES_IN_SECONDS="$JWT_EXPIRES_IN_SECONDS" DATABASE_POOL_MAX="${DATABASE_POOL_MAX:-10}" \
    docker compose --project-directory "$ROOT" -p "$PERF_PROJECT" "${files[@]}" "$@"
}

pg_container() { echo "${PG_CONTAINER:-${PERF_PROJECT}-postgres-1}"; }

# Run SQL in the perf database (credentials are read inside the container)
psql_() {
  docker_ exec -i "$(pg_container)" sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -At "$@"' psql "$@"
}

api_containers() {
  docker_ ps --filter "label=com.docker.compose.project=$PERF_PROJECT" \
    --filter "label=com.docker.compose.service=api" --format '{{.Names}}'
}
