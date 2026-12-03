#!/usr/bin/env bash
# Module 8 experiment: the SAME k6 workload against different stack configurations.
#
#   SUDO="sudo -n" performance/bench/compare.sh                       # lb1 (baseline) vs lb3 vs lb3eq
#   CONFIGS="lb1 lb3" ACTOR=admin VUS=40 performance/bench/compare.sh
#
# Configurations (API_MEMORY stays 512M per container; postgres stays DB_CPUS=2.0 / DB_MEMORY=1G):
#   direct1  1 API published directly (no nginx)             — cost of the extra nginx hop
#   lb1      1 API behind nginx, API_CPUS=1.0                 — BASELINE
#   lb3      3 APIs behind nginx, API_CPUS=1.0 each           — horizontal scaling (3x the CPU *limit*;
#                                                               the host still has only its real vCPUs)
#   lb3eq    3 APIs behind nginx, API_CPUS=0.33 each          — same total CPU budget as lb1 (fairness control)
#   v05      1 API behind nginx, API_CPUS=0.5                 — vertical scaling down
#   v20      1 API behind nginx, API_CPUS=2.0                 — vertical scaling up (Node.js runs JS on 1 thread)
#
# Env: CONFIGS (default "lb1 lb3 lb3eq"), ACTOR (user|admin, default user), VUS (default 60),
#      THINK_TIME (default 0.2), HOLD (default 2m), REPEAT (default 2), SEED (1 = seed first, default 1),
#      KEEP (1 = leave the stack running at the end, default 0 = `stack.sh down`), EXTRA_K6_ARGS.
# Before choosing VUS, find the baseline knee with stress.js (see training/module-08/instructor-guide.md).
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

CONFIGS="${CONFIGS:-lb1 lb3 lb3eq}"
ACTOR="${ACTOR:-user}"
VUS="${VUS:-60}"
THINK_TIME="${THINK_TIME:-0.2}"
HOLD="${HOLD:-2m}"
REPEAT="${REPEAT:-2}"
SEED="${SEED:-1}"
KEEP="${KEEP:-0}"
STAMP="$(date +%Y%m%d-%H%M%S)"

configure() {
  case "$1" in
    direct1) export LB=0 REPLICAS=1 API_CPUS=1.0 ;;
    lb1) export LB=1 REPLICAS=1 API_CPUS=1.0 ;;
    lb3) export LB=1 REPLICAS=3 API_CPUS=1.0 ;;
    lb3eq) export LB=1 REPLICAS=3 API_CPUS=0.33 ;;
    v05) export LB=1 REPLICAS=1 API_CPUS=0.5 ;;
    v20) export LB=1 REPLICAS=1 API_CPUS=2.0 ;;
    *)
      echo "Unknown configuration $1" >&2
      exit 1
      ;;
  esac
}

k6_args=(-e "ACTOR=$ACTOR" -e "VUS=$VUS" -e "THINK_TIME=$THINK_TIME" -e "HOLD=$HOLD" -e RAMP_UP=20s -e RAMP_DOWN=5s)
# shellcheck disable=SC2206
k6_args+=(${EXTRA_K6_ARGS:-})

first=1
declare -A last_run
for config in $CONFIGS; do
  configure "$config"
  log "=== $config: LB=$LB REPLICAS=$REPLICAS API_CPUS=$API_CPUS"
  "$BENCH_DIR/stack.sh" up
  if [[ "$first" == 1 && "$SEED" == 1 ]]; then
    "$BENCH_DIR/stack.sh" seed
  fi
  first=0
  mkdir -p "$RESULTS_DIR"
  "$BENCH_DIR/stack.sh" lb-check >"$RESULTS_DIR/$STAMP-$config-lb-check.txt"

  # Warm-up (JIT, connection pools, PostgreSQL cache) — recorded under .raw only, not reported
  RESULTS_DIR="$RAW_DIR/warmup" "$BENCH_DIR/run.sh" "warmup-$config" load.js \
    -e "ACTOR=$ACTOR" -e "VUS=$((VUS / 2 > 0 ? VUS / 2 : 1))" -e "THINK_TIME=$THINK_TIME" \
    -e HOLD=20s -e RAMP_UP=10s -e RAMP_DOWN=5s >/dev/null || true

  for run in $(seq 1 "$REPEAT"); do
    label="$STAMP-$ACTOR-$config-r$run"
    "$BENCH_DIR/run.sh" "$label" load.js "${k6_args[@]}" || true
    last_run[$config]="$(ls -d "$RESULTS_DIR"/*-"$label" | tail -1)"
    sleep 10 # let CPU, connections and GC settle between runs
  done
done

# Before / After tables: every configuration against the first one (the baseline), last repeat of each
baseline="${CONFIGS%% *}"
for config in $CONFIGS; do
  [[ "$config" == "$baseline" ]] && continue
  node "$BENCH_DIR/summarize.mjs" compare \
    "$RESULTS_DIR/$STAMP-comparison-$ACTOR-$baseline-vs-$config.md" "${last_run[$baseline]}" "${last_run[$config]}" >/dev/null
  log "wrote ${RESULTS_DIR#"$ROOT"/}/$STAMP-comparison-$ACTOR-$baseline-vs-$config.md"
done
# All runs side by side (shows run-to-run variation)
mapfile -t all_runs < <(ls -d "$RESULTS_DIR"/*-"$STAMP-$ACTOR"-*-r* 2>/dev/null)
node "$BENCH_DIR/summarize.mjs" compare "$RESULTS_DIR/$STAMP-all-runs-$ACTOR.md" "${all_runs[@]}" >/dev/null

if [[ "$KEEP" != 1 ]]; then
  "$BENCH_DIR/stack.sh" down
fi
