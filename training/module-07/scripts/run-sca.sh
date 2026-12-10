#!/usr/bin/env bash
# Local fallback for the `sca:trivy` CI job (Module 7.2 / 7.4) — same image, same gate.
#   training/module-07/scripts/run-sca.sh
#   IGNOREFILE=training/module-07/security/trivy/trivyignore.example.yaml training/module-07/scripts/run-sca.sh
# Full JSON report -> training/module-07/security-reports/local/trivy-sca.json
# Exit code 1 = HIGH/CRITICAL vulnerability found (the job would fail).
set -euo pipefail
# Behind a proxy: EXTRA_DOCKER_ARGS="-e HTTPS_PROXY=http://proxy:3128 -v /path/ca:/ca:ro -e SSL_CERT_FILE=/ca/ca.crt"
read -r -a EXTRA <<< "${EXTRA_DOCKER_ARGS:-}"
DOCKER=${DOCKER:-docker}
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
IMAGE=${TRIVY_IMAGE:-aquasec/trivy:0.77.0}
OUT=${OUT_DIR:-training/module-07/security-reports/local}
CACHE=${TRIVY_CACHE:-$HOME/.cache/trivy}
mkdir -p "$ROOT/$OUT" "$CACHE"
IGNORE=()
[ -n "${IGNOREFILE:-}" ] && IGNORE=(--ignorefile "$IGNOREFILE")
TRIVY=($DOCKER run --rm ${EXTRA[@]+"${EXTRA[@]}"} -v "$CACHE":/root/.cache/trivy -v "$ROOT":/src -w /src "$IMAGE")
"${TRIVY[@]}" fs --scanners vuln --skip-dirs '**/node_modules' ${IGNORE[@]+"${IGNORE[@]}"} \
  --format json --output "$OUT/trivy-sca.json" .
"${TRIVY[@]}" convert --format table --severity HIGH,CRITICAL --exit-code 1 "$OUT/trivy-sca.json"
