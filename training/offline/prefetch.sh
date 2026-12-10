#!/usr/bin/env bash
# Offline classroom kit - download EVERYTHING the 8 modules' labs need, while you still have internet.
# Run on 13 Dec 2026 (the day before the course) from any folder; safe to run again (idempotent).
#
#   training/offline/prefetch.sh
#   FORCE=1        training/offline/prefetch.sh   # re-pull images that already exist, re-run npm ci
#   SKIP_BUILD=1   training/offline/prefetch.sh   # do not run `docker compose build`
#   SKIP_DOCKER=1 SKIP_NPM=1 SKIP_DOTNET=1 SKIP_FLUTTER=1 SKIP_SCANNERS=1   # skip a whole group
#   PLATFORM=linux/arm64 training/offline/prefetch.sh   # pull a specific platform (e.g. images for Apple Silicon)
#   TRIVY_CACHE=/path  training/offline/prefetch.sh   # same variable as training/module-07/scripts/run-sca.sh
#
# One failed step never stops the others. Prints a summary; exit code 1 when any step FAILED.
# Then run training/offline/check-offline.sh with Wi-Fi OFF.
set -uo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
OFFLINE_DIR="$ROOT/training/offline"
IMAGES_FILE="$OFFLINE_DIR/images.txt"
JUICE_COMPOSE="$ROOT/training/module-06/docker-compose.juice-shop.yml"
GITLAB_CI_LOCAL_VERSION=4.76.1   # training/module-07/security-reports/README.md:16
NPM_CACHE_VOLUME=rms-offline-npm-cache
PRISMA_CACHE_VOLUME=rms-offline-prisma-cache
TRIVY_IMAGE=aquasec/trivy:0.77.0
NODE_IMAGE=node:24-alpine
TRIVY_CACHE=${TRIVY_CACHE:-$HOME/.cache/trivy}
FORCE=${FORCE:-0}

# Git Bash on Windows: stop MSYS from rewriting container paths such as /root/.npm, and give Docker C:/... paths.
if [ -n "${MSYSTEM:-}" ]; then
  export MSYS_NO_PATHCONV=1
  ROOT_HOST=$(cd "$ROOT" && pwd -W)
  TRIVY_CACHE_HOST=$(mkdir -p "$TRIVY_CACHE" && cd "$TRIVY_CACHE" && pwd -W)
else
  ROOT_HOST=$ROOT
  TRIVY_CACHE_HOST=$TRIVY_CACHE
fi

STEPS=(); RESULTS=(); DETAILS=()
record() { STEPS+=("$1"); RESULTS+=("$2"); DETAILS+=("${3:-}"); echo "    -> $2${3:+ ($3)}"; }
section() { echo; echo "================ $*"; }
have() { command -v "$1" >/dev/null 2>&1; }
# find files under apps/ and training/ without descending into dependency / build folders
find_src() { # name-pattern
  find "$ROOT/apps" "$ROOT/training" \( -name node_modules -o -name .next -o -name .dart_tool -o -name build -o -name dist \
    -o -name bin -o -name obj -o -name coverage -o -name Pods -o -name .symlinks -o -name .gradle \) -prune -o -name "$1" -type f -print 2>/dev/null | sort
}

# Image list: images.txt (+ image: lines of the Module 6 Juice Shop compose file, if another agent created it)
read_images() { # prints "<image>\t<flags>" per line
  local line ref comment
  while IFS= read -r line || [ -n "$line" ]; do
    line=${line%$'\r'}
    case "$line" in ''|\#*) continue ;; esac
    ref=$(printf '%s' "${line%%#*}" | tr -d '[:space:]')
    comment=""; [[ "$line" == *#* ]] && comment=${line#*#}
    [ -n "$ref" ] || continue
    printf '%s\t%s\n' "$ref" "$comment"
  done < "$IMAGES_FILE"
  if [ -f "$JUICE_COMPOSE" ]; then
    grep -E '^[[:space:]]*image:' "$JUICE_COMPOSE" | sed -E 's/^[[:space:]]*image:[[:space:]]*//; s/[[:space:]]*(#.*)?$//; s/^["'\'']//; s/["'\'']$//' |
      while IFS= read -r ref; do
        [ -n "$ref" ] && ! grep -qF -- "$ref" "$IMAGES_FILE" && printf '%s\t%s\n' "$ref" "M6 (from training/module-06/docker-compose.juice-shop.yml)"
      done
  fi
}

compose() {
  local args=(compose --project-directory "$ROOT" -f "$ROOT/docker-compose.yml" --profile tools)
  if [ -f "$ROOT/.env" ]; then
    docker "${args[@]}" "$@"
  else
    # docker-compose.yml requires these for interpolation even for `build`. Placeholders, used ONLY for
    # this build command in this process - nothing is written to .env, no container is started.
    POSTGRES_USER=offline-build-only POSTGRES_PASSWORD=offline-build-only JWT_SECRET=offline-build-only \
      SEED_DEMO_PASSWORD=offline-build-only docker "${args[@]}" "$@"
  fi
}

# ------------------------------------------------------------------------------------------------
section "Preflight"
echo "repo: $ROOT"
FREE_GB=$(df -Pk "$ROOT" 2>/dev/null | awk 'NR==2 {printf "%d", $4/1048576}')
if [ -n "$FREE_GB" ] && [ "$FREE_GB" -lt 25 ]; then
  record "free disk (repo drive)" WARN "${FREE_GB} GB free; the full kit needs ~20-25 GB (see README)"
else
  record "free disk (repo drive)" OK "${FREE_GB:-?} GB free"
fi
DOCKER_OK=0
if have docker && docker info >/dev/null 2>&1; then DOCKER_OK=1; record "docker daemon" OK "$(docker version --format '{{.Server.Version}}' 2>/dev/null)"
else record "docker daemon" FAIL "Docker is not running - every image step is skipped"; fi

# ------------------------------------------------------------------------------------------------
if [ "${SKIP_DOCKER:-0}" != "1" ] && [ $DOCKER_OK = 1 ]; then
  section "Docker images (pull)"
  PULL_ARGS=(); [ -n "${PLATFORM:-}" ] && PULL_ARGS=(--platform "$PLATFORM")
  while IFS=$'\t' read -r ref comment; do
    [[ "$comment" == *"[build]"* ]] && continue
    echo "--- $ref"
    if [ "$FORCE" != "1" ] && [ -z "${PLATFORM:-}" ] && docker image inspect "$ref" >/dev/null 2>&1; then
      record "pull $ref" SKIP "already present"
    elif docker pull ${PULL_ARGS[@]+"${PULL_ARGS[@]}"} "$ref"; then
      record "pull $ref" OK
    elif [[ "$comment" == *"[best-effort]"* ]]; then
      record "pull $ref" WARN "pull failed (best-effort image)"
    else
      record "pull $ref" FAIL "docker pull failed"
    fi
  done < <(read_images)

  if [ "${SKIP_BUILD:-0}" != "1" ]; then
    section "Docker images (build RMS: api, web, api-tools)"
    # Always build while online: cached layers make it quick, and it picks up the latest apps/ code.
    if compose build api web api-tools; then record "compose build api web api-tools" OK "rms-api:local rms-web:local rms-api-tools:local"
    else record "compose build api web api-tools" FAIL "see the build log above"; fi
  fi
fi

# ------------------------------------------------------------------------------------------------
if [ "${SKIP_NPM:-0}" != "1" ]; then
  section "npm packages (host)"
  if ! have npm; then
    record "npm" FAIL "npm not found - install Node.js 24"
  else
    PKG_DIRS=()
    while IFS= read -r pkg; do
      dir=$(dirname "$pkg"); rel=${dir#"$ROOT"/}
      if ! grep -qE '"(dev)?[dD]ependencies"[[:space:]]*:' "$pkg"; then continue; fi
      echo "--- $rel"; PKG_DIRS+=("$dir")
      if [ -f "$dir/package-lock.json" ]; then
        if [ "$FORCE" != "1" ] && [ -f "$dir/node_modules/.package-lock.json" ] && [ "$dir/node_modules/.package-lock.json" -nt "$dir/package-lock.json" ]; then
          record "npm ci $rel" SKIP "node_modules newer than package-lock.json"
        elif (cd "$dir" && npm ci --no-audit --no-fund); then record "npm ci $rel" OK
        else record "npm ci $rel" FAIL "npm ci failed"; fi
      else
        if (cd "$dir" && npm install --no-audit --no-fund); then record "npm install $rel" WARN "no package-lock.json - versions not pinned"
        else record "npm install $rel" FAIL "npm install failed"; fi
      fi
    done < <(find_src package.json)

    section "Playwright browsers (chromium)"
    for dir in ${PKG_DIRS[@]+"${PKG_DIRS[@]}"}; do
      [ -d "$dir/node_modules/@playwright/test" ] || continue
      rel=${dir#"$ROOT"/}
      if (cd "$dir" && npx --no -- playwright install chromium); then record "playwright chromium ($rel)" OK
      else record "playwright chromium ($rel)" FAIL "npx playwright install chromium failed"; fi
    done

    section "gitlab-ci-local $GITLAB_CI_LOCAL_VERSION (Module 7 local fallback, npx cache)"
    if npx -y "gitlab-ci-local@$GITLAB_CI_LOCAL_VERSION" --version; then record "npx gitlab-ci-local@$GITLAB_CI_LOCAL_VERSION" OK "cached for npx"
    else record "npx gitlab-ci-local@$GITLAB_CI_LOCAL_VERSION" WARN "not cached - Case 5 can still use run-local-pipeline.sh"; fi
  fi

  if [ $DOCKER_OK = 1 ] && [ "${SKIP_DOCKER:-0}" != "1" ]; then
    section "npm cache for Module 7 container jobs (Docker volumes $NPM_CACHE_VOLUME, $PRISMA_CACHE_VOLUME)"
    # run-local-pipeline.sh / run-security-regression.sh run `npm ci` INSIDE node:24-alpine. Fill a cache
    # volume once now; offline they reuse it via EXTRA_DOCKER_ARGS (see README). Only package files are
    # copied into the container, so nothing in the working tree is touched.
    docker volume create "$NPM_CACHE_VOLUME" >/dev/null && docker volume create "$PRISMA_CACHE_VOLUME" >/dev/null
    for app in api web; do
      if [ "$app" = api ]; then COPY='cp /src/package.json /src/package-lock.json /src/prisma7.config.ts . && cp -r /src/prisma .'
      else COPY='cp /src/package.json /src/package-lock.json .'; fi
      if docker run --rm -e NPM_CONFIG_FUND=false -e NPM_CONFIG_UPDATE_NOTIFIER=false -e PRISMA_HIDE_UPDATE_MESSAGE=true \
           -v "$NPM_CACHE_VOLUME":/root/.npm -v "$PRISMA_CACHE_VOLUME":/root/.cache/prisma \
           -v "$ROOT_HOST/apps/$app":/src:ro "$NODE_IMAGE" sh -ec "mkdir -p /w && cd /w && $COPY && npm ci --no-audit --prefer-offline >/dev/null && echo cached"; then
        record "container npm cache ($app)" OK "volume $NPM_CACHE_VOLUME"
      else record "container npm cache ($app)" FAIL "npm ci in $NODE_IMAGE failed"; fi
    done
  fi
fi

# ------------------------------------------------------------------------------------------------
if [ "${SKIP_SCANNERS:-0}" != "1" ]; then
  section "Trivy vulnerability DB (Module 7 Case 3)"
  if [ $DOCKER_OK = 1 ]; then
    mkdir -p "$TRIVY_CACHE"
    if docker run --rm -v "$TRIVY_CACHE_HOST":/root/.cache/trivy "$TRIVY_IMAGE" image --download-db-only; then
      record "trivy DB (docker cache $TRIVY_CACHE)" OK
    else record "trivy DB (docker cache $TRIVY_CACHE)" FAIL "download failed"; fi
  fi
  if have trivy; then
    if trivy image --download-db-only; then record "trivy DB (native trivy cache)" OK "$(trivy --version 2>/dev/null | head -1)"
    else record "trivy DB (native trivy cache)" FAIL "download failed"; fi
  fi

  section "Semgrep registry ruleset p/default (Module 7 Case 1)"
  mkdir -p "$OFFLINE_DIR/cache/semgrep"
  TMP="$OFFLINE_DIR/cache/semgrep/p-default.yml.part"
  if have curl && curl -fsSL --retry 2 -o "$TMP" "https://semgrep.dev/c/p/default" && grep -q 'rules' "$TMP"; then
    mv -f "$TMP" "$OFFLINE_DIR/cache/semgrep/p-default.yml"
    record "semgrep p/default ruleset" OK "training/offline/cache/semgrep/p-default.yml"
  else
    rm -f "$TMP"
    record "semgrep p/default ruleset" WARN "not downloaded - offline use OFFLINE=1 (RMS rules only)"
  fi
fi

# ------------------------------------------------------------------------------------------------
if [ "${SKIP_DOTNET:-0}" != "1" ]; then
  section ".NET (NuGet restore)"
  if ! have dotnet; then
    record "dotnet" FAIL "dotnet SDK not found (training/dotnet/global.json wants 10.0.100+)"
  else
    export DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1
    found=0
    while IFS= read -r proj; do
      found=1; rel=${proj#"$ROOT"/}
      if dotnet restore "$proj"; then record "dotnet restore $rel" OK; else record "dotnet restore $rel" FAIL; fi
    done < <(find_src '*.csproj')
    [ $found = 1 ] || record "dotnet restore" SKIP "no *.csproj under training/"
    # local .NET tools (reportgenerator, dotnet-sonarscanner) pinned in dotnet-tools.json
    while IFS= read -r manifest; do
      dir=$(dirname "$manifest"); [ "$(basename "$dir")" = .config ] && dir=$(dirname "$dir"); rel=${dir#"$ROOT"/}
      if (cd "$dir" && dotnet tool restore); then record "dotnet tool restore $rel" OK; else record "dotnet tool restore $rel" FAIL; fi
    done < <(find_src dotnet-tools.json)
  fi
fi

# ------------------------------------------------------------------------------------------------
if [ "${SKIP_FLUTTER:-0}" != "1" ]; then
  section "Flutter (precache + pub get)"
  if ! have flutter; then
    record "flutter" FAIL "flutter not found (course needs Flutter 3.50.2 / Dart >= 3.14)"
  else
    FV=$(flutter --version 2>/dev/null | head -1)
    case "$FV" in *"Flutter 3.50."*) record "flutter version" OK "$FV" ;;
                  *) record "flutter version" WARN "$FV - course needs Flutter 3.50.2 / Dart >= 3.14" ;; esac
    if flutter precache; then record "flutter precache" OK; else record "flutter precache" FAIL; fi
    while IFS= read -r spec; do
      dir=$(dirname "$spec"); rel=${dir#"$ROOT"/}
      if (cd "$dir" && flutter pub get); then record "flutter pub get $rel" OK
      else record "flutter pub get $rel" FAIL "check the Flutter/Dart version"; fi
    done < <(find_src pubspec.yaml)
  fi
fi

# ------------------------------------------------------------------------------------------------
section "SUMMARY"
printf '%-6s %-62s %s\n' RESULT STEP DETAIL
FAILS=0
for i in "${!STEPS[@]}"; do
  printf '%-6s %-62s %s\n' "${RESULTS[$i]}" "${STEPS[$i]}" "${DETAILS[$i]}"
  [ "${RESULTS[$i]}" = FAIL ] && FAILS=$((FAILS + 1))
done
echo
if [ $FAILS -eq 0 ]; then echo "==> prefetch finished without failures. Next: turn Wi-Fi OFF and run training/offline/check-offline.sh"
else echo "==> $FAILS step(s) FAILED - fix them while you are still online, then run this script again."; fi
[ $FAILS -eq 0 ]
