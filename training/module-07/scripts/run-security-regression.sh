#!/usr/bin/env bash
# Local fallback for the `api:security-regression` CI job (Module 7.3 / 7.5).
# Runs the same commands as the job, in the same images, against a THROW-AWAY PostgreSQL
# on a private Docker network — never against the classroom stack's database.
#
#   training/module-07/scripts/run-security-regression.sh            # npm ci + all API e2e tests
#   SKIP_NPM_CI=1 training/module-07/scripts/run-security-regression.sh   # reuse apps/api/node_modules
#   TESTS=test/security training/module-07/scripts/run-security-regression.sh  # only the security suite
#
# Needs: Docker. Exit code = the test run's exit code. JUnit: apps/api/reports/junit-security.xml
set -euo pipefail
# Behind a proxy: EXTRA_DOCKER_ARGS="-e HTTPS_PROXY=http://proxy:3128 -v /path/ca:/ca:ro -e SSL_CERT_FILE=/ca/ca.crt"
read -r -a EXTRA <<< "${EXTRA_DOCKER_ARGS:-}"

DOCKER=${DOCKER:-docker}
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
NET=rms-secreg-$$
DB=rms-secreg-db-$$
NODE_IMAGE=${NODE_IMAGE:-node:24-alpine}
PG_IMAGE=${PG_IMAGE:-postgres:18-alpine}
TESTS=${TESTS:-}

cleanup() {
  $DOCKER rm -f "$DB" >/dev/null 2>&1 || true
  $DOCKER network rm "$NET" >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "==> private network + throw-away PostgreSQL (alias: postgres, no published port)"
$DOCKER network create "$NET" >/dev/null
$DOCKER run -d --name "$DB" --network "$NET" --network-alias postgres \
  -e POSTGRES_DB=request_management -e POSTGRES_USER=rms -e POSTGRES_HOST_AUTH_METHOD=trust \
  "$PG_IMAGE" >/dev/null
for _ in $(seq 1 30); do
  $DOCKER exec "$DB" pg_isready -U rms -d request_management >/dev/null 2>&1 && break
  sleep 1
done

INSTALL='npm ci --no-audit'
# npm ci writes Linux binaries: keep them in a throw-away volume, not in your apps/api/node_modules
NM_VOLUME=(-v /builds/rms/apps/api/node_modules)
if [ "${SKIP_NPM_CI:-0}" = "1" ]; then
  INSTALL='echo "(SKIP_NPM_CI=1: reusing apps/api/node_modules)"'
  NM_VOLUME=()
fi

echo "==> job script in $NODE_IMAGE"
set +e
$DOCKER run --rm ${EXTRA[@]+"${EXTRA[@]}"} --network "$NET" \
  -e DATABASE_URL='postgresql://rms@postgres:5432/request_management?schema=public' \
  -e NODE_ENV=test -e LOG_LEVEL=error,warn -e CI=true -e PRISMA_HIDE_UPDATE_MESSAGE=true \
  -v "$ROOT":/builds/rms ${NM_VOLUME[@]+"${NM_VOLUME[@]}"} -w /builds/rms/apps/api "$NODE_IMAGE" sh -ec "
    $INSTALL
    export JWT_SECRET=\"\$(head -c 48 /dev/urandom | base64)\"
    export SEED_DEMO_PASSWORD=\"ci-\$(head -c 18 /dev/urandom | base64 | tr -dc 'A-Za-z0-9')\"
    npx prisma migrate deploy
    npm run db:seed
    npm run test:e2e -- $TESTS --reporter=default --reporter=junit --outputFile.junit=reports/junit-security.xml
  "
STATUS=$?
set -e
echo "==> exit code $STATUS (0 = job passed)"
exit $STATUS
