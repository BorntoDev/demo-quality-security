#!/usr/bin/env bash
# Local fallback for the Module 7 reference pipeline — for when no GitLab Runner (or no GitLab)
# is available in class. Runs the jobs of pipelines/gitlab-ci.reference.yml one at a time, with
# the same commands and images, and prints a pipeline-style summary.
#
#   training/module-07/scripts/run-local-pipeline.sh
#   SONAR_HOST_URL=http://localhost:9000 SONAR_TOKEN=... training/module-07/scripts/run-local-pipeline.sh
#   DAST=1 training/module-07/scripts/run-local-pipeline.sh       # + ZAP baseline on http://localhost:3000
#
# This is NOT a GitLab pipeline: there is no merge request widget and no merge check. Report the
# result as "local run", never as "pipeline passed". Mobile (Flutter) jobs are not included.
# Needs: Docker, git. Exit code 1 when a blocking job failed.
set -uo pipefail
DOCKER=${DOCKER:-docker}
read -r -a EXTRA <<< "${EXTRA_DOCKER_ARGS:-}"
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
SCRIPTS="$ROOT/training/module-07/scripts"
NODE_IMAGE=${NODE_IMAGE:-node:24-alpine}
RUN_ID=$$

NAMES=(); STAGES=(); RESULTS=(); BLOCKING=()
record() { NAMES+=("$1"); STAGES+=("$2"); RESULTS+=("$3"); BLOCKING+=("$4"); }

# node_modules live in per-run Docker volumes, so your own apps/*/node_modules are never replaced
node_job() { # app command...
  local app=$1; shift
  $DOCKER run --rm ${EXTRA[@]+"${EXTRA[@]}"} -e CI=true -e NPM_CONFIG_FUND=false \
    -v "$ROOT":/builds/rms -v "rms-local-ci-$app-$RUN_ID":/builds/rms/apps/$app/node_modules \
    -w "/builds/rms/apps/$app" "$NODE_IMAGE" sh -ec "$*"
}

job() { # name stage blocking(yes|no) command...
  local name=$1 stage=$2 blocking=$3; shift 3
  echo; echo "================ [$stage] $name"
  if "$@"; then record "$name" "$stage" passed "$blocking"; else record "$name" "$stage" FAILED "$blocking"; fi
}

cleanup() { $DOCKER volume rm -f "rms-local-ci-api-$RUN_ID" "rms-local-ci-web-$RUN_ID" >/dev/null 2>&1 || true; }
trap cleanup EXIT

COV='--coverage.reporter=text-summary --coverage.reporter=lcov --coverage.reporter=cobertura'
job "install (api)"          setup    yes node_job api 'npm ci --no-audit'
job "install (web)"          setup    yes node_job web 'npm ci --no-audit'
job "api:lint"               lint     yes node_job api 'npm run lint && npm run lint:report'
job "api:typecheck"          lint     yes node_job api 'npm run typecheck'
job "web:lint"               lint     yes node_job web 'npm run lint && npm run lint:report'
job "web:typecheck"          lint     yes node_job web 'npm run typecheck'
job "api:unit"               test     yes node_job api "npm run test:cov -- $COV --reporter=default --reporter=junit --outputFile.junit=reports/junit-unit.xml"
job "web:test"               test     yes node_job web "npm run test:cov -- $COV --reporter=default --reporter=junit --outputFile.junit=reports/junit.xml"
job "api:security-regression" test    yes env SKIP_NPM_CI="${SECREG_SKIP_NPM_CI:-0}" \
                                  EXTRA_DOCKER_ARGS="${SECREG_DOCKER_ARGS-${EXTRA_DOCKER_ARGS:-}}" "$SCRIPTS/run-security-regression.sh"
if [ -n "${SONAR_HOST_URL:-}" ] && [ -n "${SONAR_TOKEN:-}" ]; then
  job "sonarqube"            quality  yes $DOCKER run --rm ${EXTRA[@]+"${EXTRA[@]}"} -e SONAR_HOST_URL -e SONAR_TOKEN \
                                  -v "$ROOT":/usr/src -w /usr/src sonarsource/sonar-scanner-cli:12.5 \
                                  -Dsonar.qualitygate.wait=true -Dsonar.qualitygate.timeout=300
else
  record "sonarqube" quality "skipped (SONAR_HOST_URL / SONAR_TOKEN not set)" yes
fi
job "sast:semgrep"           security yes "$SCRIPTS/run-sast.sh"
job "sca:trivy"              security yes "$SCRIPTS/run-sca.sh"
job "api:build"              build    yes node_job api 'npm run build'
job "web:build"              build    yes node_job web 'npm run build'
if [ "${DAST:-0}" = "1" ]; then
  job "dast:zap-baseline"    dast     no  "$SCRIPTS/run-dast.sh" "${DAST_TARGET_URL:-http://localhost:3000}"
else
  record "dast:zap-baseline" dast "skipped (set DAST=1)" no
fi

echo; echo "================ LOCAL RUN SUMMARY (not a GitLab pipeline)"
printf '%-26s %-9s %-10s %s\n' JOB STAGE BLOCKING RESULT
EXIT=0
for i in "${!NAMES[@]}"; do
  printf '%-26s %-9s %-10s %s\n' "${NAMES[$i]}" "${STAGES[$i]}" "${BLOCKING[$i]}" "${RESULTS[$i]}"
  [ "${RESULTS[$i]}" = FAILED ] && [ "${BLOCKING[$i]}" = yes ] && EXIT=1
done
[ $EXIT -eq 0 ] && echo "==> all blocking jobs passed" || echo "==> at least one blocking job FAILED (a real pipeline would fail)"
exit $EXIT
