#!/usr/bin/env bash
# Local fallback for the `sast:semgrep` CI job (Module 7.2 / 7.4) — same image, same rules.
#   training/module-07/scripts/run-sast.sh             # registry ruleset p/default + RMS rules
#   OFFLINE=1 training/module-07/scripts/run-sast.sh   # RMS rules only (semgrep.dev not reachable)
# Reports: training/module-07/security-reports/local/{semgrep.json,gl-sast-report.json} (git-ignored).
# Exit code 1 = at least one finding (the job would fail).
set -euo pipefail
# Behind a proxy: EXTRA_DOCKER_ARGS="-e HTTPS_PROXY=http://proxy:3128 -v /path/ca:/ca:ro -e SSL_CERT_FILE=/ca/ca.crt"
read -r -a EXTRA <<< "${EXTRA_DOCKER_ARGS:-}"
DOCKER=${DOCKER:-docker}
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
IMAGE=${SEMGREP_IMAGE:-semgrep/semgrep:1.187.0}
CONFIGS=(--config training/module-07/security/semgrep/rms-rules.yml)
[ "${OFFLINE:-0}" = "1" ] || CONFIGS=(--config p/default "${CONFIGS[@]}")
OUT=${OUT_DIR:-training/module-07/security-reports/local}
mkdir -p "$ROOT/$OUT"
$DOCKER run --rm ${EXTRA[@]+"${EXTRA[@]}"} -e SEMGREP_SEND_METRICS=off -v "$ROOT":/src -w /src "$IMAGE" \
  semgrep scan "${CONFIGS[@]}" --metrics=off --error \
  --json-output="$OUT/semgrep.json" --gitlab-sast-output="$OUT/gl-sast-report.json" \
  --exclude node_modules --exclude coverage --exclude dist --exclude .next --exclude 'src/generated' \
  apps
