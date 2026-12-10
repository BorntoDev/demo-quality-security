#!/usr/bin/env bash
# Local fallback for the Module 7 lab pipeline (training/module-07/pipelines/gitlab-ci.yml), for
# when there is no GitLab or no Runner: runs the same 2 jobs (semgrep, trivy) in Docker, one after
# the other, and prints a short summary.
#
#   training/module-07/scripts/run-local-pipeline.sh
#
# This is NOT a GitLab pipeline: there is no merge request page and no merge check. Report the
# result as "local run", never as "pipeline passed".
# Needs: Docker. Exit code 1 when a job failed.
set -uo pipefail
SCRIPTS=$(cd "$(dirname "$0")" && pwd)

NAMES=(); RESULTS=(); EXIT=0
job() { # name command...
  local name=$1; shift
  echo; echo "================ [security] $name"
  NAMES+=("$name")
  if "$@"; then RESULTS+=(passed); else RESULTS+=(FAILED); EXIT=1; fi
}

job semgrep "$SCRIPTS/run-sast.sh"
job trivy   "$SCRIPTS/run-sca.sh"

echo; echo "================ LOCAL RUN SUMMARY (not a GitLab pipeline)"
for i in "${!NAMES[@]}"; do printf '%-10s %s\n' "${NAMES[$i]}" "${RESULTS[$i]}"; done
[ $EXIT -eq 0 ] && echo "==> all jobs passed" || echo "==> at least one job FAILED (a real pipeline would fail)"
exit $EXIT
