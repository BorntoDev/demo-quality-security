#!/usr/bin/env bash
# Separate performance stack for Module 8 (compose project "rms-perf", API on :4100, DB on :5532).
#
#   performance/bench/stack.sh up                 # postgres + 1 api behind nginx (LB=1)
#   REPLICAS=3 performance/bench/stack.sh up      # postgres + 3 api replicas behind nginx
#   LB=0 performance/bench/stack.sh up            # 1 api published directly (no nginx)
#   API_CPUS=0.5 performance/bench/stack.sh up    # change the CPU limit (recreates the api containers)
#   performance/bench/stack.sh seed [users] [requests]   # demo seed + perf seed (default 200 / 100000)
#   performance/bench/stack.sh reset              # re-run the perf seed (removes k6-created requests)
#   performance/bench/stack.sh status | lb-check | psql "SELECT ..." | down
#
# Uses the existing images rms-api:local / rms-api-tools:local (built by `docker compose up --build`
# and `docker compose run --rm api-tools ...` of the normal stack). Never touches the `rms` project.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

require_images() {
  local image
  for image in rms-api:local rms-api-tools:local nginx:1.29-alpine; do
    if ! docker_ image inspect "$image" >/dev/null 2>&1; then
      if [[ "$image" == nginx:* ]]; then
        docker_ pull "$image" >/dev/null
      else
        echo "Image $image is missing. Build it once with the normal stack:" >&2
        echo "  docker compose build api api-tools" >&2
        exit 1
      fi
    fi
  done
}

wait_healthy() {
  local deadline=$((SECONDS + 180)) healthy
  log "waiting for $REPLICAS healthy api container(s)…"
  while true; do
    healthy=$(docker_ ps --filter "label=com.docker.compose.project=$PERF_PROJECT" \
      --filter "label=com.docker.compose.service=api" --filter "health=healthy" -q | wc -l)
    if [[ "$healthy" -ge "$REPLICAS" ]] && curl -fsS "$API_URL/health" >/dev/null 2>&1; then
      break
    fi
    if [[ $SECONDS -ge $deadline ]]; then
      echo "Timed out waiting for the API ($healthy/$REPLICAS healthy)" >&2
      dc ps >&2
      exit 1
    fi
    sleep 2
  done
  # nginx re-resolves "api" every 5 s (performance/nginx/nginx.conf)
  [[ "$LB" == 1 ]] && sleep 6
  log "API ready on $API_URL ($REPLICAS replica(s), LB=$LB, API_CPUS=$API_CPUS, API_MEMORY=$API_MEMORY)"
}

# Shows which replica answered each request (X-Upstream header added by nginx)
lb_check() {
  if [[ "$LB" != 1 ]]; then
    echo "LB=0: no load balancer"
    return
  fi
  for _ in $(seq 1 12); do
    curl -fsS -o /dev/null -D - "$API_URL/health" | tr -d '\r' | awk -F': ' 'tolower($1)=="x-upstream"{print $2}'
  done | sort | uniq -c
}

cmd="${1:-status}"
shift || true
case "$cmd" in
  up)
    if [[ "$LB" != 1 && "$REPLICAS" -gt 1 ]]; then
      echo "LB=0 publishes the API port directly, so only one replica can run. Use LB=1 to scale." >&2
      exit 1
    fi
    require_images
    services=(postgres api)
    [[ "$LB" == 1 ]] && services+=(api-lb)
    dc up -d --no-build --remove-orphans --scale "api=$REPLICAS" "${services[@]}"
    wait_healthy
    ;;
  seed)
    users="${1:-200}"
    requests="${2:-100000}"
    log "seeding demo accounts + $users perf users / $requests requests (takes a minute)…"
    dc --profile tools run --rm --no-deps api-tools sh -c \
      "npx prisma migrate deploy && npm run db:seed && npm run db:seed:perf -- --users $users --requests $requests"
    "$0" vacuum
    ;;
  reset)
    # Re-running the perf seed deletes every request created by perf users (incl. k6 writes)
    "$0" seed "$@"
    ;;
  vacuum)
    # Fresh statistics + visibility map after the bulk insert, so every run starts from the same state
    psql_ -c 'VACUUM (ANALYZE) requests' -c 'VACUUM (ANALYZE) users'
    log "VACUUM ANALYZE done"
    ;;
  status)
    dc ps
    psql_ -c "SELECT 'users=' || (SELECT count(*) FROM users) || ' requests=' || (SELECT count(*) FROM requests)" 2>/dev/null || true
    ;;
  lb-check)
    lb_check
    ;;
  psql)
    psql_ -c "$*"
    ;;
  down)
    # Full reset: containers, network and the perf database volume
    dc down -v --remove-orphans
    ;;
  *)
    sed -n '2,13p' "$0"
    exit 1
    ;;
esac
