#!/usr/bin/env bash
# Runs ONE k6 script against the perf stack and records the evidence needed to find a bottleneck.
#
#   performance/bench/run.sh <label> <script.js> [k6 args]
#   performance/bench/run.sh lb1-user-vus40 load.js -e VUS=40 -e HOLD=2m
#   performance/bench/run.sh stress-user stress.js -e START_RATE=25 -e STEP_RATE=25 -e STEPS=8
#
# Output: training/module-08/results/<timestamp>-<label>/
#   k6-stdout.txt          end-of-test summary printed by k6
#   k6-summary.json        k6 --summary-export (setup_data with the JWTs removed)
#   docker-stats.csv       CPU / memory / network / block I/O per container (incl. k6), every ~3 s
#   pg-activity.csv        PostgreSQL connections: total / active / idle / idle-in-tx / lock-wait, every 2 s
#   pg-stat-database.csv   transactions, cache hits/reads, rows — snapshot before and after the run
#   vmstat.txt             host CPU (us sy id wa) and run queue every 2 s (Linux hosts only)
#   meta.json              stack configuration, k6 args, git commit, dataset size, exit code
#   digest.json/.md        numbers for the report (summarize.mjs; steady-state window only)
#   latency-histogram.csv  response-time distribution of the reads (for the percentile chart)
# Raw per-request samples go to performance/bench/.raw/ (git-ignored).
#
# Env: PERF_USERS (default 10), INTERVAL (sampling, default 2), K6_LOCAL=1 (use a local k6 binary),
#      MONITOR_PROJECT (compose project to sample, default PERF_PROJECT), plus lib.sh settings.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

if [[ $# -lt 2 ]]; then
  sed -n '2,24p' "$0"
  exit 1
fi
label="$1"
script="$2"
shift 2

INTERVAL="${INTERVAL:-2}"
MONITOR_PROJECT="${MONITOR_PROJECT:-$PERF_PROJECT}"
PERF_USERS="${PERF_USERS:-10}"
stamp="$(date +%Y%m%d-%H%M%S)"
OUT="$RESULTS_DIR/$stamp-$label"
RAW="$RAW_DIR/$stamp-$label"
mkdir -p "$OUT" "$RAW"

PG_SQL_ACTIVITY="SELECT extract(epoch FROM now())::bigint, count(*),
  count(*) FILTER (WHERE state = 'active'), count(*) FILTER (WHERE state = 'idle'),
  count(*) FILTER (WHERE state LIKE 'idle in transaction%'), count(*) FILTER (WHERE wait_event_type = 'Lock')
  FROM pg_stat_activity
  WHERE datname = current_database() AND backend_type = 'client backend' AND pid <> pg_backend_pid()"
PG_SQL_DATABASE="SELECT extract(epoch FROM now())::bigint, numbackends, xact_commit, xact_rollback,
  blks_read, blks_hit, tup_returned, tup_fetched, tup_inserted, temp_bytes, deadlocks
  FROM pg_stat_database WHERE datname = current_database()"

monitor_docker() {
  echo "ts,container,cpu_perc,mem_usage,mem_perc,net_io,block_io,pids"
  while true; do
    local ids
    ids=$(docker_ ps -q --filter "label=com.docker.compose.project=$MONITOR_PROJECT")
    if [[ -n "$ids" ]]; then
      # shellcheck disable=SC2086
      docker_ stats --no-stream --format '{{.Name}},{{.CPUPerc}},{{.MemUsage}},{{.MemPerc}},{{.NetIO}},{{.BlockIO}},{{.PIDs}}' $ids |
        sed "s/^/$(date +%s),/"
    fi
    sleep 1 # `docker stats --no-stream` itself needs ~2 s → one sample every ~3 s
  done
}

monitor_pg() {
  echo "ts,total,active,idle,idle_in_tx,lock_wait"
  # One psql session that re-runs the query every INTERVAL seconds (\watch), instead of one exec per sample
  printf '%s\n\\watch interval=%s count=%s\n' "$PG_SQL_ACTIVITY" "$INTERVAL" 100000 |
    docker_ exec -i "$(pg_container)" sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -AtqF,'
}

monitor_host() {
  command -v vmstat >/dev/null || return 0
  vmstat -n "$INTERVAL" | while read -r line; do echo "$(date +%s) $line"; done
}

pg_database_snapshot() {
  psql_ -F, -c "$PG_SQL_DATABASE" 2>/dev/null || true
}

pids=()
stop_monitors() {
  for pid in "${pids[@]}"; do
    pkill -P "$pid" 2>/dev/null || true
    kill "$pid" 2>/dev/null || true
  done
  docker_ exec "$(pg_container)" pkill -f 'psql -U' 2>/dev/null || true
}
trap stop_monitors EXIT

# ----- meta (before) ---------------------------------------------------------------------------------
dataset=$(psql_ -c "SELECT (SELECT count(*) FROM users) || ' users, ' || (SELECT count(*) FROM requests) || ' requests'" 2>/dev/null || echo unknown)
api_count=$(docker_ ps -q --filter "label=com.docker.compose.project=$PERF_PROJECT" --filter "label=com.docker.compose.service=api" | wc -l | tr -d ' ')
echo "ts,numbackends,xact_commit,xact_rollback,blks_read,blks_hit,tup_returned,tup_fetched,tup_inserted,temp_bytes,deadlocks" >"$OUT/pg-stat-database.csv"
pg_database_snapshot >>"$OUT/pg-stat-database.csv"

monitor_docker >"$OUT/docker-stats.csv" 2>/dev/null &
pids+=($!)
monitor_pg >"$OUT/pg-activity.csv" 2>/dev/null &
pids+=($!)
monitor_host >"$OUT/vmstat.txt" 2>/dev/null &
pids+=($!)
sleep "$INTERVAL" # one idle sample before the load starts

# ----- k6 ----------------------------------------------------------------------------------------------
log "running $script ($label) against $API_URL — results in ${OUT#"$ROOT"/}"
started=$(date +%s)
set +e
if [[ "${K6_LOCAL:-0}" == 1 ]]; then
  k6 run --no-usage-report -q --summary-export "$RAW/summary.json" --out "csv=$RAW/samples.csv.gz" \
    -e API_URL="$API_URL" -e PERF_USERS="$PERF_USERS" "$@" "$ROOT/performance/k6/$script" 2>&1 | tee "$OUT/k6-stdout.txt"
  k6_exit=${PIPESTATUS[0]}
  k6_version=$(k6 version | head -1)
else
  docker_ run --rm --name "$PERF_PROJECT-k6-$stamp" --label "com.docker.compose.project=$PERF_PROJECT" \
    --network host -u "$(id -u):$(id -g)" \
    -v "$ROOT/performance/k6:/scripts:ro" -v "$RAW:/raw" \
    -e API_URL="$API_URL" -e PERF_USERS="$PERF_USERS" \
    "$K6_IMAGE" run --no-usage-report -q --summary-export /raw/summary.json --out csv=/raw/samples.csv.gz \
    "$@" "/scripts/$script" 2>&1 | tee "$OUT/k6-stdout.txt"
  k6_exit=${PIPESTATUS[0]}
  k6_version=$(docker_ run --rm "$K6_IMAGE" version | head -1)
fi
set -e
finished=$(date +%s)
sleep "$INTERVAL" # one sample after the load
stop_monitors
trap - EXIT
pg_database_snapshot >>"$OUT/pg-stat-database.csv"

# ----- meta + digest -----------------------------------------------------------------------------------
META_LABEL="$label" META_SCRIPT="$script" META_ARGS="$*" META_STARTED="$started" META_FINISHED="$finished" \
META_K6_EXIT="$k6_exit" META_K6_VERSION="$k6_version" META_DATASET="$dataset" META_API_CONTAINERS="$api_count" \
META_LB="$LB" META_API_CPUS="$API_CPUS" META_API_MEMORY="$API_MEMORY" META_DB_CPUS="$DB_CPUS" \
META_DB_MEMORY="$DB_MEMORY" META_LOG_LEVEL="$LOG_LEVEL" META_API_URL="$API_URL" META_PERF_USERS="$PERF_USERS" \
META_GIT_COMMIT="$(git -C "$ROOT" rev-parse --short HEAD 2>/dev/null || echo unknown)" \
META_GIT_DIRTY="$(git -C "$ROOT" status --porcelain 2>/dev/null | grep -c . || true)" \
META_HOST_CPUS="$(getconf _NPROCESSORS_ONLN 2>/dev/null || echo unknown)" \
META_HOST_MEM_KB="$(awk '/MemTotal/ {print $2}' /proc/meminfo 2>/dev/null || echo unknown)" \
  node "$BENCH_DIR/summarize.mjs" digest "$OUT" "$RAW"

log "k6 exit code $k6_exit (0 = thresholds passed, 99 = thresholds failed, 108 = aborted)"
log "digest: ${OUT#"$ROOT"/}/digest.md"
