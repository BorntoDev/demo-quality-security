#!/usr/bin/env bash
# Offline classroom kit - is this machine ready for the course WITHOUT internet?
# Makes NO network calls: it only inspects local Docker images/volumes, folders, files and local tool versions.
# Turn Wi-Fi off and run it from any folder:
#
#   training/offline/check-offline.sh
#
# Status: OK = ready, FAIL = a lab will break offline, WARN = optional / degraded (read the detail).
# Exit code 1 when at least one FAIL.
set -uo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
IMAGES_FILE="$ROOT/training/offline/images.txt"
JUICE_COMPOSE="$ROOT/training/module-06/docker-compose.juice-shop.yml"
GITLAB_CI_LOCAL_VERSION=4.76.1
MIN_FREE_GB=5; WARN_FREE_GB=10

# Make sure no tool we call tries to phone home.
export NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_OFFLINE=true DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1 \
  DOTNET_SKIP_FIRST_TIME_EXPERIENCE=1 TRIVY_SKIP_VERSION_CHECK=true SEMGREP_ENABLE_VERSION_CHECK=0 K6_NO_USAGE_REPORT=true

OK_ICON="✅"; FAIL_ICON="❌"; WARN_ICON="⚠️ "
AREAS=(); CHECKS=(); STATUS=(); DETAILS=()
add() { AREAS+=("$1"); CHECKS+=("$2"); STATUS+=("$3"); DETAILS+=("${4:-}"); }
have() { command -v "$1" >/dev/null 2>&1; }
find_src() {
  find "$ROOT/apps" "$ROOT/training" \( -name node_modules -o -name .next -o -name .dart_tool -o -name build -o -name dist \
    -o -name bin -o -name obj -o -name coverage -o -name Pods -o -name .symlinks -o -name .gradle \) -prune -o -name "$1" -type f -print 2>/dev/null | sort
}
read_images() {
  local line ref comment
  while IFS= read -r line || [ -n "$line" ]; do
    line=${line%$'\r'}
    case "$line" in ''|\#*) continue ;; esac
    ref=$(printf '%s' "${line%%#*}" | tr -d '[:space:]')
    comment=""; [[ "$line" == *#* ]] && comment=${line#*#}
    [ -n "$ref" ] && printf '%s\t%s\n' "$ref" "$comment"
  done < "$IMAGES_FILE"
  if [ -f "$JUICE_COMPOSE" ]; then
    grep -E '^[[:space:]]*image:' "$JUICE_COMPOSE" | sed -E 's/^[[:space:]]*image:[[:space:]]*//; s/[[:space:]]*(#.*)?$//; s/^["'\'']//; s/["'\'']$//' |
      while IFS= read -r ref; do
        [ -n "$ref" ] && ! grep -qF -- "$ref" "$IMAGES_FILE" && printf '%s\t%s\n' "$ref" "M6 (training/module-06/docker-compose.juice-shop.yml)"
      done
  fi
}
ver_ge() { # ver_ge 3.14.0 3.13.7 -> true when $1 >= $2
  [ "$(printf '%s\n%s\n' "$1" "$2" | sort -t. -k1,1n -k2,2n -k3,3n | head -1)" = "$2" ]
}
human() { awk -v b="$1" 'BEGIN { if (b >= 1e9) printf "%.2f GB", b/1e9; else printf "%.0f MB", b/1e6 }'; }

case "$(uname -s)" in
  Linux*)  PW_DEFAULT="$HOME/.cache/ms-playwright"; TRIVY_NATIVE="$HOME/.cache/trivy"; OS=linux ;;
  Darwin*) PW_DEFAULT="$HOME/Library/Caches/ms-playwright"; TRIVY_NATIVE="$HOME/Library/Caches/trivy"; OS=mac ;;
  *)       PW_DEFAULT="${LOCALAPPDATA:-$HOME/AppData/Local}/ms-playwright"; TRIVY_NATIVE="${LOCALAPPDATA:-$HOME/AppData/Local}/trivy"; OS=windows ;;
esac
PW_DIR=${PLAYWRIGHT_BROWSERS_PATH:-$PW_DEFAULT}
TRIVY_DOCKER_CACHE=${TRIVY_CACHE:-$HOME/.cache/trivy}

# ---- Docker ---------------------------------------------------------------------------------------
DOCKER_OK=0
if ! have docker; then add Docker "docker CLI" FAIL "docker not found"
elif SV=$(docker info --format '{{.ServerVersion}}' 2>/dev/null) && [ -n "$SV" ]; then
  DOCKER_OK=1; add Docker "daemon running" OK "Docker Engine $SV"
  read -r NCPU MEM < <(docker info --format '{{.NCPU}} {{.MemTotal}}' 2>/dev/null)
  MEM_GB=$(awk -v m="${MEM:-0}" 'BEGIN { printf "%.1f", m/1073741824 }')
  if [ "${NCPU:-0}" -ge 4 ] && awk -v m="$MEM_GB" 'BEGIN { exit !(m >= 5.5) }'; then add Docker "resources (M8: >=4 CPU / 6 GB)" OK "$NCPU CPU, $MEM_GB GB"
  else add Docker "resources (M8: >=4 CPU / 6 GB)" WARN "$NCPU CPU, $MEM_GB GB - Module 8 numbers will differ"; fi
else add Docker "daemon running" FAIL "start Docker Desktop / dockerd"; fi

if [ $DOCKER_OK = 1 ]; then
  while IFS=$'\t' read -r ref comment; do
    if SIZE=$(docker image inspect --format '{{.Size}}' "$ref" 2>/dev/null); then
      add Image "$ref" OK "$(human "$SIZE")"
    elif [[ "$comment" == *"[best-effort]"* ]]; then add Image "$ref" WARN "missing (best-effort)"
    elif [[ "$comment" == *"[build]"* ]]; then add Image "$ref" FAIL "missing - build online: docker compose build api web api-tools"
    else add Image "$ref" FAIL "missing - docker pull $ref (online) or load-images.ps1"; fi
  done < <(read_images)

  # Built images older than the code they were built from?
  for pair in "rms-api:local apps/api" "rms-web:local apps/web"; do
    set -- $pair
    CREATED=$(docker image inspect --format '{{.Created}}' "$1" 2>/dev/null) || continue
    REF=$(mktemp 2>/dev/null) || continue
    if touch -d "${CREATED%%.*}Z" "$REF" 2>/dev/null; then
      # only runtime code counts: skip generated files, tests and tool output
      NEWER=$(find "$ROOT/$2" \( -name node_modules -o -name .next -o -name dist -o -name coverage -o -name reports -o -name test-results \
                -o -name playwright-report -o -name generated -o -name test -o -name e2e \) -prune \
                -o -type f ! -name '*.test.*' ! -name '*.spec.*' ! -name '*.md' -newer "$REF" -print 2>/dev/null | head -3 | sed "s|$ROOT/||" | tr '\n' ' ')
      if [ -n "$NEWER" ]; then add Image "$1 up to date" WARN "code changed after build: $NEWER- rebuild online"
      else add Image "$1 up to date" OK "built ${CREATED%%.*}"; fi
    fi
    rm -f "$REF"
  done

  for vol in rms-offline-npm-cache rms-offline-prisma-cache; do
    if docker volume inspect "$vol" >/dev/null 2>&1; then add Docker "volume $vol" OK "M7 container npm ci offline"
    else add Docker "volume $vol" WARN "missing - M7 run-local-pipeline / security-regression need internet for npm ci"; fi
  done
fi

if [ -f "$ROOT/.env" ]; then add Repo ".env present" OK "(contents not read)"
else add Repo ".env present" FAIL "cp .env.example .env"; fi

# ---- Node / npm / Playwright ----------------------------------------------------------------------
if have node; then
  NV=$(node -v 2>/dev/null); NV=${NV#v}
  if ver_ge "$NV" 24.0.0; then add Node "node >= 24" OK "v$NV"; else add Node "node >= 24" FAIL "v$NV"; fi
else add Node "node >= 24" FAIL "node not found"; fi
have npm && add Node "npm" OK "$(npm -v 2>/dev/null)" || add Node "npm" FAIL "npm not found"

while IFS= read -r pkg; do
  dir=$(dirname "$pkg"); rel=${dir#"$ROOT"/}
  grep -qE '"(dev)?[dD]ependencies"[[:space:]]*:' "$pkg" || continue
  if [ ! -d "$dir/node_modules" ]; then add npm "$rel/node_modules" FAIL "missing - npm ci (online)"; continue; fi
  if [ -f "$dir/package-lock.json" ] && [ -f "$dir/node_modules/.package-lock.json" ] && [ "$dir/package-lock.json" -nt "$dir/node_modules/.package-lock.json" ]; then
    add npm "$rel/node_modules" WARN "package-lock.json is newer - run npm ci again online"
  else add npm "$rel/node_modules" OK; fi

  BJ="$dir/node_modules/playwright-core/browsers.json"
  if [ -d "$dir/node_modules/@playwright/test" ] && [ -f "$BJ" ] && have node; then
    for name in chromium chromium-headless-shell; do
      REV=$(node -e 'const b=require(process.argv[1]).browsers.find(x=>x.name===process.argv[2]);process.stdout.write(b?b.revision:"")' "$BJ" "$name" 2>/dev/null)
      [ -n "$REV" ] || continue
      BDIR="$PW_DIR/${name//-/_}-$REV"
      if [ -f "$BDIR/INSTALLATION_COMPLETE" ]; then add Playwright "$name r$REV ($rel)" OK "$BDIR"
      else add Playwright "$name r$REV ($rel)" FAIL "missing - npx playwright install chromium (online)"; fi
    done
  fi
done < <(find_src package.json)

NPM_CACHE=${npm_config_cache:-${NPM_CONFIG_CACHE:-}}
[ -n "$NPM_CACHE" ] || { [ $OS = windows ] && NPM_CACHE="${LOCALAPPDATA:-$HOME/AppData/Local}/npm-cache" || NPM_CACHE="$HOME/.npm"; }
if grep -lqs "\"version\": \"$GITLAB_CI_LOCAL_VERSION\"" "$NPM_CACHE"/_npx/*/node_modules/gitlab-ci-local/package.json 2>/dev/null; then
  add Tools "gitlab-ci-local $GITLAB_CI_LOCAL_VERSION (npx cache)" OK
else add Tools "gitlab-ci-local $GITLAB_CI_LOCAL_VERSION (npx cache)" WARN "not cached - M7 Case 5: use run-local-pipeline.sh"; fi

# ---- Flutter --------------------------------------------------------------------------------------
if have flutter; then
  FBIN=$(command -v flutter); FBIN=$(readlink -f "$FBIN" 2>/dev/null || echo "$FBIN")
  FROOT=$(cd "$(dirname "$FBIN")/.." && pwd)
  FJSON="$FROOT/bin/cache/flutter.version.json"
  if [ -f "$FJSON" ]; then
    FV=$(sed -nE 's/.*"frameworkVersion": *"([^"]+)".*/\1/p' "$FJSON" | head -1)
    DV=$(sed -nE 's/.*"dartSdkVersion": *"([^" ]+).*/\1/p' "$FJSON" | head -1)
    case "$FV" in 3.50.*) add Flutter "flutter 3.50.x" OK "$FV" ;; *) add Flutter "flutter 3.50.x" FAIL "$FV installed - course needs 3.50.2" ;; esac
    if ver_ge "${DV%%-*}" 3.14.0; then add Flutter "dart >= 3.14" OK "$DV"; else add Flutter "dart >= 3.14" FAIL "$DV (pubspec: sdk ^3.14.0)"; fi
  else add Flutter "flutter version" FAIL "cannot read $FJSON (run flutter once online)"; fi
  if find "$FROOT/bin/cache/artifacts/engine" -maxdepth 2 -name 'flutter_tester*' 2>/dev/null | grep -q .; then add Flutter "precache (flutter_tester)" OK
  else add Flutter "precache (flutter_tester)" FAIL "run flutter precache online"; fi
else add Flutter "flutter" FAIL "flutter not found (needs 3.50.2)"; fi
while IFS= read -r spec; do
  dir=$(dirname "$spec"); rel=${dir#"$ROOT"/}
  if [ -f "$dir/.dart_tool/package_config.json" ]; then add Flutter "pub get $rel" OK
  else add Flutter "pub get $rel" FAIL "missing .dart_tool - flutter pub get (online)"; fi
done < <(find_src pubspec.yaml)

# ---- .NET -----------------------------------------------------------------------------------------
if have dotnet; then
  SDKS=$(dotnet --list-sdks 2>/dev/null | awk '{print $1}' | tr '\n' ' ')
  if printf '%s' "$SDKS" | grep -qE '(^| )10\.0\.[1-9][0-9]{2}'; then add .NET "SDK 10.0.1xx+ (global.json)" OK "$SDKS"
  else add .NET "SDK 10.0.1xx+ (global.json)" FAIL "installed: ${SDKS:-none}"; fi
else add .NET "dotnet SDK" FAIL "dotnet not found"; fi
while IFS= read -r proj; do
  rel=${proj#"$ROOT"/}
  if [ -f "$(dirname "$proj")/obj/project.assets.json" ]; then add .NET "restored $rel" OK
  else add .NET "restored $rel" FAIL "dotnet restore (online)"; fi
done < <(find_src '*.csproj')
PROPS="$ROOT/training/dotnet/Directory.Packages.props"
if [ -f "$PROPS" ]; then
  NUGET=${NUGET_PACKAGES:-$HOME/.nuget/packages}
  MISSING=""
  while IFS='|' read -r id ver; do
    [ -d "$NUGET/$(printf '%s' "$id" | tr '[:upper:]' '[:lower:]')/$ver" ] || MISSING="$MISSING $id/$ver"
  done < <(sed -nE 's/.*PackageVersion Include="([^"]+)" Version="([^"]+)".*/\1|\2/p' "$PROPS")
  if [ -z "$MISSING" ]; then add .NET "NuGet cache (Directory.Packages.props)" OK "$NUGET"
  else add .NET "NuGet cache (Directory.Packages.props)" FAIL "missing:$MISSING"; fi
fi
# local .NET tools (dotnet-tools.json): "<id>": { "version": "<v>" ...
while IFS= read -r manifest; do
  rel=${manifest#"$ROOT"/}; NUGET=${NUGET_PACKAGES:-$HOME/.nuget/packages}; MISSING=""; TOOLS=""
  while IFS='|' read -r id ver; do
    [ -n "$id" ] || continue; TOOLS="$TOOLS $id@$ver"
    [ -d "$NUGET/$(printf '%s' "$id" | tr '[:upper:]' '[:lower:]')/$ver" ] || MISSING="$MISSING $id/$ver"
  done < <(tr -d '\r\n' < "$manifest" | grep -oE '"[A-Za-z0-9._-]+"[[:space:]]*:[[:space:]]*\{[[:space:]]*"version"[[:space:]]*:[[:space:]]*"[^"]+"' |
             sed -E 's/^"([^"]+)".*"version"[[:space:]]*:[[:space:]]*"([^"]+)"$/\1|\2/')
  if [ -z "$MISSING" ]; then add .NET "dotnet tools ($rel)" OK "${TOOLS# }"
  else add .NET "dotnet tools ($rel)" FAIL "missing:$MISSING - dotnet tool restore (online)"; fi
done < <(find_src dotnet-tools.json)

# ---- Tools ----------------------------------------------------------------------------------------
img_present() { [ $DOCKER_OK = 1 ] && docker image inspect "$1" >/dev/null 2>&1; }
if have k6; then add Tools "k6" OK "$(k6 version 2>/dev/null | head -1)"
elif img_present grafana/k6:2.4.0; then add Tools "k6" OK "via Docker grafana/k6:2.4.0 (alias in training/module-08/setup_install.md)"
else add Tools "k6" FAIL "install k6 or load grafana/k6:2.4.0"; fi

if have trivy; then add Tools "trivy (native)" OK "$(trivy --version 2>/dev/null | head -1) - pinned version is 0.77.0 (Docker)"
elif img_present aquasec/trivy:0.77.0; then add Tools "trivy" OK "via Docker aquasec/trivy:0.77.0 (run-sca.sh)"
else add Tools "trivy" FAIL "install trivy or load aquasec/trivy:0.77.0"; fi
trivy_db() { # dir label
  if [ -f "$1/db/trivy.db" ]; then
    local at; at=$(sed -nE 's/.*"DownloadedAt":"([^"T]+).*/\1/p' "$1/db/metadata.json" 2>/dev/null)
    add Tools "trivy DB ($2)" OK "$1, downloaded ${at:-?} - offline add TRIVY_SKIP_DB_UPDATE=true"
    return 0
  fi
  return 1
}
DB_FOUND=0
trivy_db "$TRIVY_DOCKER_CACHE" "Docker cache, run-sca.sh" && DB_FOUND=1
[ "$TRIVY_NATIVE" != "$TRIVY_DOCKER_CACHE" ] && have trivy && trivy_db "$TRIVY_NATIVE" "native cache" && DB_FOUND=1
if [ ! -f "$TRIVY_DOCKER_CACHE/db/trivy.db" ]; then
  [ $DB_FOUND = 1 ] && add Tools "trivy DB (Docker cache, run-sca.sh)" WARN "missing at $TRIVY_DOCKER_CACHE - run-sca.sh cannot scan offline" \
                    || add Tools "trivy DB" FAIL "missing - run prefetch online"
fi

if have semgrep; then add Tools "semgrep (native)" OK "$(semgrep --version 2>/dev/null | head -1)"
elif img_present semgrep/semgrep:1.187.0; then add Tools "semgrep" OK "via Docker semgrep/semgrep:1.187.0 (run-sast.sh)"
else add Tools "semgrep" FAIL "install semgrep or load semgrep/semgrep:1.187.0"; fi
if [ -s "$ROOT/training/offline/cache/semgrep/p-default.yml" ]; then add Tools "semgrep p/default (offline copy)" OK "training/offline/cache/semgrep/p-default.yml"
else add Tools "semgrep p/default (offline copy)" WARN "missing - offline use OFFLINE=1 (RMS rules only)"; fi

API_CLIENT=""
have bru && API_CLIENT="Bruno CLI $(bru --version 2>/dev/null | head -1)"
for app in "${LOCALAPPDATA:-/nonexistent}/Programs/bruno/Bruno.exe" "/Applications/Bruno.app" "${LOCALAPPDATA:-/nonexistent}/Postman/Postman.exe" "/Applications/Postman.app" "/usr/bin/bruno" "/snap/bin/postman"; do
  [ -e "$app" ] && API_CLIENT="${API_CLIENT:+$API_CLIENT, }$(basename "$app")"
done
if [ -n "$API_CLIENT" ]; then add Tools "API client (Bruno/Postman, optional)" OK "$API_CLIENT"
else add Tools "API client (Bruno/Postman, optional)" WARN "not found - curl / Swagger UI :4000/api/docs also work"; fi

# ---- Disk -----------------------------------------------------------------------------------------
FREE_KB=$(df -Pk "$ROOT" 2>/dev/null | awk 'NR==2 {print $4}')
FREE_GB=$(awk -v k="${FREE_KB:-0}" 'BEGIN { printf "%.1f", k/1048576 }')
if awk -v g="$FREE_GB" -v m=$MIN_FREE_GB 'BEGIN { exit !(g < m) }'; then add Disk "free space (repo drive)" FAIL "$FREE_GB GB (< $MIN_FREE_GB GB)"
elif awk -v g="$FREE_GB" -v m=$WARN_FREE_GB 'BEGIN { exit !(g < m) }'; then add Disk "free space (repo drive)" WARN "$FREE_GB GB (< $WARN_FREE_GB GB: SonarQube + perf seed + reports)"
else add Disk "free space (repo drive)" OK "$FREE_GB GB"; fi

# ---- Report ---------------------------------------------------------------------------------------
echo
echo "Offline readiness - $(hostname 2>/dev/null) - $(date '+%Y-%m-%d %H:%M')  (no network calls were made)"
printf '%-4s %-11s %-52s %s\n' "" AREA CHECK DETAIL
NOK=0; NFAIL=0; NWARN=0
for i in "${!CHECKS[@]}"; do
  case "${STATUS[$i]}" in OK) ICON=$OK_ICON; NOK=$((NOK+1)) ;; FAIL) ICON=$FAIL_ICON; NFAIL=$((NFAIL+1)) ;; *) ICON=$WARN_ICON; NWARN=$((NWARN+1)) ;; esac
  printf '%-4s %-11s %-52s %s\n' "$ICON" "${AREAS[$i]}" "${CHECKS[$i]}" "${DETAILS[$i]}"
done
echo
echo "$OK_ICON $NOK ok   $FAIL_ICON $NFAIL fail   $WARN_ICON $NWARN warn"
if [ $NFAIL -eq 0 ]; then echo "==> READY for offline class (review the warnings)."; else echo "==> NOT READY: fix every $FAIL_ICON while you still have internet (training/offline/prefetch.sh)."; fi
[ $NFAIL -eq 0 ]
