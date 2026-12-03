#!/usr/bin/env bash
# Local fallback for the `dast:zap-baseline` CI job (Module 7.2 / 7.5).
# ZAP *baseline* = spider + passive rules only (no attack payloads).
# ONLY for the RMS local training stack: the target must be localhost / 127.0.0.1 /
# host.docker.internal. Never scan a system you are not authorised to test.
#
#   training/module-07/scripts/run-dast.sh                          # http://localhost:3000 (web)
#   training/module-07/scripts/run-dast.sh http://localhost:4000/api/docs
set -euo pipefail
# Behind a proxy: EXTRA_DOCKER_ARGS="-e HTTPS_PROXY=http://proxy:3128 -v /path/ca:/ca:ro -e SSL_CERT_FILE=/ca/ca.crt"
read -r -a EXTRA <<< "${EXTRA_DOCKER_ARGS:-}"
DOCKER=${DOCKER:-docker}
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
IMAGE=${ZAP_IMAGE:-zaproxy/zap-stable:2.17.1}
TARGET=${1:-http://localhost:3000}

case "$TARGET" in
  http://localhost:*|http://127.0.0.1:*|http://host.docker.internal:*) ;;
  *) echo "Refusing to scan '$TARGET': only the local training stack is allowed." >&2; exit 2 ;;
esac

OUT="$ROOT/${OUT_DIR:-training/module-07/security-reports/local}"
mkdir -p "$OUT" && chmod 777 "$OUT"
cp "$ROOT/training/module-07/security/zap/baseline-rules.tsv" "$OUT/"

NET=(--network host)
if [ "$(uname -s)" != "Linux" ]; then
  # Docker Desktop (macOS / Windows): reach the host's ports through host.docker.internal
  NET=()
  TARGET=${TARGET/localhost/host.docker.internal}
  TARGET=${TARGET/127.0.0.1/host.docker.internal}
fi

set +e
$DOCKER run --rm ${EXTRA[@]+"${EXTRA[@]}"} ${NET[@]+"${NET[@]}"} -v "$OUT":/zap/wrk:rw "$IMAGE" \
  zap-baseline.py -t "$TARGET" -c baseline-rules.tsv -I -m 1 -T 5 \
  -J zap-baseline.json -r zap-baseline.html
STATUS=$?
set -e
rm -f "$OUT/baseline-rules.tsv"
echo "==> ZAP exit code $STATUS (0 = no FAIL rule hit, 1 = a FAIL rule hit, 2 = warnings only (without -I), 3 = error)"
echo "==> report: $OUT/zap-baseline.html"
exit $STATUS
