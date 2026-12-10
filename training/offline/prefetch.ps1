<#
.SYNOPSIS
  Offline classroom kit - download EVERYTHING the 8 modules' labs need, while you still have internet.

.DESCRIPTION
  Run on 13 Dec 2026 (the day before the course). Safe to run again (idempotent).

    powershell -ExecutionPolicy Bypass -File training\offline\prefetch.ps1
    ... -Force          re-pull images that already exist, re-run npm ci
    ... -SkipBuild      do not run `docker compose build`
    ... -SkipDocker -SkipNpm -SkipDotnet -SkipFlutter -SkipScanners   skip a whole group
    ... -Platform linux/arm64   pull a specific platform

  One failed step never stops the others. Prints a summary; exit code 1 when any step FAILED.
  Then turn Wi-Fi OFF and run training\offline\check-offline.ps1.
  (ASCII-only on purpose so Windows PowerShell 5.1 reads it correctly.)
#>
[CmdletBinding()]
param(
  [switch]$Force,
  [switch]$SkipBuild,
  [switch]$SkipDocker,
  [switch]$SkipNpm,
  [switch]$SkipDotnet,
  [switch]$SkipFlutter,
  [switch]$SkipScanners,
  [string]$Platform = ''
)

$ErrorActionPreference = 'Continue'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$OfflineDir = Join-Path $Root 'training\offline'
$ImagesFile = Join-Path $OfflineDir 'images.txt'
$JuiceCompose = Join-Path $Root 'training\module-06\docker-compose.juice-shop.yml'
$GitlabCiLocalVersion = '4.76.1'   # training/module-07/security-reports/README.md:16
$NpmCacheVolume = 'rms-offline-npm-cache'
$PrismaCacheVolume = 'rms-offline-prisma-cache'
$TrivyImage = 'aquasec/trivy:0.77.0'
$NodeImage = 'node:24-alpine'
$TrivyCache = if ($env:TRIVY_CACHE) { $env:TRIVY_CACHE } else { Join-Path $HOME '.cache\trivy' }
$IsWin = ($env:OS -eq 'Windows_NT')
$Npm = if ($IsWin) { 'npm.cmd' } else { 'npm' }
$Npx = if ($IsWin) { 'npx.cmd' } else { 'npx' }

$Steps = New-Object System.Collections.Generic.List[object]
function Add-Step([string]$Step, [string]$Result, [string]$Detail = '') {
  $Steps.Add([pscustomobject]@{ Result = $Result; Step = $Step; Detail = $Detail })
  if ($Detail) { Write-Host "    -> $Result ($Detail)" } else { Write-Host "    -> $Result" }
}
function Write-Section([string]$Text) { Write-Host ''; Write-Host "================ $Text" -ForegroundColor Cyan }
function Test-Command([string]$Name) { [bool](Get-Command $Name -ErrorAction SilentlyContinue) }
function Get-RelPath([string]$Path) { $Path.Substring($Root.Length).TrimStart('\', '/') -replace '\\', '/' }

$PruneDirs = @('node_modules', '.next', '.dart_tool', 'build', 'dist', 'bin', 'obj', 'coverage', 'Pods', '.symlinks', '.gradle', '.git')
function Find-SrcFiles([string]$Pattern) {
  $out = New-Object System.Collections.Generic.List[string]
  $stack = New-Object System.Collections.Generic.Stack[string]
  foreach ($s in @((Join-Path $Root 'apps'), (Join-Path $Root 'training'))) { if (Test-Path -LiteralPath $s) { $stack.Push($s) } }
  while ($stack.Count -gt 0) {
    $dir = $stack.Pop()
    foreach ($item in (Get-ChildItem -LiteralPath $dir -Force -ErrorAction SilentlyContinue)) {
      if ($item.PSIsContainer) { if ($PruneDirs -notcontains $item.Name) { $stack.Push($item.FullName) } }
      elseif ($item.Name -like $Pattern) { $out.Add($item.FullName) }
    }
  }
  $out | Sort-Object
}
function Read-Images {
  $list = New-Object System.Collections.Generic.List[object]
  foreach ($line in (Get-Content -LiteralPath $ImagesFile)) {
    $t = $line.Trim()
    if ($t -eq '' -or $t.StartsWith('#')) { continue }
    $ref = ($t -split '#', 2)[0].Trim()
    $comment = if ($t.Contains('#')) { ($t -split '#', 2)[1] } else { '' }
    if ($ref) { $list.Add([pscustomobject]@{ Ref = $ref; Comment = $comment }) }
  }
  if (Test-Path -LiteralPath $JuiceCompose) {
    foreach ($line in (Get-Content -LiteralPath $JuiceCompose)) {
      if ($line -match '^\s*image:\s*["'']?([^"''\s#]+)') {
        $ref = $Matches[1]
        if (-not ($list | Where-Object { $_.Ref -eq $ref })) { $list.Add([pscustomobject]@{ Ref = $ref; Comment = 'M6 (module-06 compose)' }) }
      }
    }
  }
  $list
}

# ------------------------------------------------------------------------------------------------
Write-Section 'Preflight'
Write-Host "repo: $Root"
try {
  $drive = New-Object System.IO.DriveInfo -ArgumentList ([System.IO.Path]::GetPathRoot($Root))
  $freeGB = [math]::Round($drive.AvailableFreeSpace / 1GB, 1)
  if ($freeGB -lt 25) { Add-Step "free disk ($($drive.Name))" 'WARN' "$freeGB GB free; the full kit needs ~20-25 GB (see README)" }
  else { Add-Step "free disk ($($drive.Name))" 'OK' "$freeGB GB free" }
}
catch { Add-Step 'free disk' 'WARN' 'could not read' }

$DockerOk = $false
if (Test-Command docker) {
  $sv = docker info --format '{{.ServerVersion}}' 2>$null
  if ($LASTEXITCODE -eq 0 -and $sv) { $DockerOk = $true; Add-Step 'docker daemon' 'OK' $sv }
}
if (-not $DockerOk) { Add-Step 'docker daemon' 'FAIL' 'Docker is not running - every image step is skipped' }

# ------------------------------------------------------------------------------------------------
if (-not $SkipDocker -and $DockerOk) {
  Write-Section 'Docker images (pull)'
  foreach ($img in (Read-Images)) {
    if ($img.Comment -like '*`[build`]*') { continue }
    Write-Host "--- $($img.Ref)"
    docker image inspect $img.Ref 2>$null | Out-Null
    $present = ($LASTEXITCODE -eq 0)
    if ($present -and -not $Force -and -not $Platform) { Add-Step "pull $($img.Ref)" 'SKIP' 'already present'; continue }
    if ($Platform) { docker pull --platform $Platform $img.Ref } else { docker pull $img.Ref }
    if ($LASTEXITCODE -eq 0) { Add-Step "pull $($img.Ref)" 'OK' }
    elseif ($img.Comment -like '*`[best-effort`]*') { Add-Step "pull $($img.Ref)" 'WARN' 'pull failed (best-effort image)' }
    else { Add-Step "pull $($img.Ref)" 'FAIL' 'docker pull failed' }
  }

  if (-not $SkipBuild) {
    Write-Section 'Docker images (build RMS: api, web, api-tools)'
    # docker-compose.yml requires these for interpolation even for `build`. Placeholders, set ONLY in this
    # process and only when there is no .env - nothing is written to disk, no container is started.
    $placeholders = @('POSTGRES_USER', 'POSTGRES_PASSWORD', 'JWT_SECRET', 'SEED_DEMO_PASSWORD')
    $setVars = @()
    if (-not (Test-Path -LiteralPath (Join-Path $Root '.env'))) {
      foreach ($v in $placeholders) {
        if (-not [Environment]::GetEnvironmentVariable($v, 'Process')) { [Environment]::SetEnvironmentVariable($v, 'offline-build-only', 'Process'); $setVars += $v }
      }
    }
    docker compose --project-directory $Root -f (Join-Path $Root 'docker-compose.yml') --profile tools build api web api-tools
    if ($LASTEXITCODE -eq 0) { Add-Step 'compose build api web api-tools' 'OK' 'rms-api:local rms-web:local rms-api-tools:local' }
    else { Add-Step 'compose build api web api-tools' 'FAIL' 'see the build log above' }
    foreach ($v in $setVars) { [Environment]::SetEnvironmentVariable($v, $null, 'Process') }
  }
}

# ------------------------------------------------------------------------------------------------
if (-not $SkipNpm) {
  Write-Section 'npm packages (host)'
  if (-not (Test-Command $Npm)) { Add-Step 'npm' 'FAIL' 'npm not found - install Node.js 24' }
  else {
    $pkgDirs = @()
    foreach ($pkg in (Find-SrcFiles 'package.json')) {
      $dir = Split-Path -Parent $pkg; $rel = Get-RelPath $dir
      if ((Get-Content -LiteralPath $pkg -Raw) -notmatch '"(dev)?[dD]ependencies"\s*:') { continue }
      Write-Host "--- $rel"; $pkgDirs += $dir
      $lock = Join-Path $dir 'package-lock.json'; $hidden = Join-Path $dir 'node_modules\.package-lock.json'
      Push-Location $dir
      try {
        if (Test-Path $lock) {
          if (-not $Force -and (Test-Path $hidden) -and ((Get-Item $hidden).LastWriteTimeUtc -gt (Get-Item $lock).LastWriteTimeUtc)) {
            Add-Step "npm ci $rel" 'SKIP' 'node_modules newer than package-lock.json'
          }
          else {
            & $Npm ci --no-audit --no-fund
            if ($LASTEXITCODE -eq 0) { Add-Step "npm ci $rel" 'OK' } else { Add-Step "npm ci $rel" 'FAIL' 'npm ci failed' }
          }
        }
        else {
          & $Npm install --no-audit --no-fund
          if ($LASTEXITCODE -eq 0) { Add-Step "npm install $rel" 'WARN' 'no package-lock.json - versions not pinned' } else { Add-Step "npm install $rel" 'FAIL' 'npm install failed' }
        }
      }
      finally { Pop-Location }
    }

    Write-Section 'Playwright browsers (chromium)'
    foreach ($dir in $pkgDirs) {
      if (-not (Test-Path (Join-Path $dir 'node_modules\@playwright\test'))) { continue }
      $rel = Get-RelPath $dir
      Push-Location $dir
      try {
        & $Npx --no -- playwright install chromium
        if ($LASTEXITCODE -eq 0) { Add-Step "playwright chromium ($rel)" 'OK' } else { Add-Step "playwright chromium ($rel)" 'FAIL' 'npx playwright install chromium failed' }
      }
      finally { Pop-Location }
    }

    Write-Section "gitlab-ci-local $GitlabCiLocalVersion (Module 7 local fallback, npx cache)"
    & $Npx -y "gitlab-ci-local@$GitlabCiLocalVersion" --version
    if ($LASTEXITCODE -eq 0) { Add-Step "npx gitlab-ci-local@$GitlabCiLocalVersion" 'OK' 'cached for npx' }
    else { Add-Step "npx gitlab-ci-local@$GitlabCiLocalVersion" 'WARN' 'not cached - Case 5 can still use run-local-pipeline.sh' }
  }

  if ($DockerOk -and -not $SkipDocker) {
    Write-Section "npm cache for Module 7 container jobs (Docker volumes $NpmCacheVolume, $PrismaCacheVolume)"
    # run-local-pipeline.sh / run-security-regression.sh run `npm ci` INSIDE node:24-alpine. Fill a cache volume
    # now; offline they reuse it via EXTRA_DOCKER_ARGS (see README). Only package files are copied into the
    # container, so nothing in the working tree is touched.
    docker volume create $NpmCacheVolume | Out-Null
    docker volume create $PrismaCacheVolume | Out-Null
    foreach ($app in @('api', 'web')) {
      $copy = if ($app -eq 'api') { 'cp /src/package.json /src/package-lock.json /src/prisma7.config.ts . && cp -r /src/prisma .' } else { 'cp /src/package.json /src/package-lock.json .' }
      docker run --rm -e NPM_CONFIG_FUND=false -e NPM_CONFIG_UPDATE_NOTIFIER=false -e PRISMA_HIDE_UPDATE_MESSAGE=true `
        -v "${NpmCacheVolume}:/root/.npm" -v "${PrismaCacheVolume}:/root/.cache/prisma" `
        -v "$(Join-Path $Root "apps\$app"):/src:ro" $NodeImage sh -ec "mkdir -p /w && cd /w && $copy && npm ci --no-audit --prefer-offline >/dev/null && echo cached"
      if ($LASTEXITCODE -eq 0) { Add-Step "container npm cache ($app)" 'OK' "volume $NpmCacheVolume" }
      else { Add-Step "container npm cache ($app)" 'FAIL' "npm ci in $NodeImage failed" }
    }
  }
}

# ------------------------------------------------------------------------------------------------
if (-not $SkipScanners) {
  Write-Section 'Trivy vulnerability DB (Module 7 Case 3)'
  if ($DockerOk) {
    New-Item -ItemType Directory -Force -Path $TrivyCache | Out-Null
    docker run --rm -v "${TrivyCache}:/root/.cache/trivy" $TrivyImage image --download-db-only
    if ($LASTEXITCODE -eq 0) { Add-Step "trivy DB (docker cache $TrivyCache)" 'OK' } else { Add-Step "trivy DB (docker cache $TrivyCache)" 'FAIL' 'download failed' }
  }
  if (Test-Command trivy) {
    trivy image --download-db-only
    if ($LASTEXITCODE -eq 0) { Add-Step 'trivy DB (native trivy cache)' 'OK' } else { Add-Step 'trivy DB (native trivy cache)' 'FAIL' 'download failed' }
  }

  Write-Section 'Semgrep registry ruleset p/default (Module 7 Case 1)'
  $semDir = Join-Path $OfflineDir 'cache\semgrep'
  New-Item -ItemType Directory -Force -Path $semDir | Out-Null
  $part = Join-Path $semDir 'p-default.yml.part'
  try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -UseBasicParsing -Uri 'https://semgrep.dev/c/p/default' -OutFile $part -ErrorAction Stop
    if ((Get-Content -LiteralPath $part -Raw) -match 'rules') {
      Move-Item -Force -LiteralPath $part -Destination (Join-Path $semDir 'p-default.yml')
      Add-Step 'semgrep p/default ruleset' 'OK' 'training/offline/cache/semgrep/p-default.yml'
    }
    else { throw 'unexpected content' }
  }
  catch {
    Remove-Item -Force -LiteralPath $part -ErrorAction SilentlyContinue
    Add-Step 'semgrep p/default ruleset' 'WARN' 'not downloaded - offline use OFFLINE=1 (RMS rules only)'
  }
}

# ------------------------------------------------------------------------------------------------
if (-not $SkipDotnet) {
  Write-Section '.NET (NuGet restore)'
  if (-not (Test-Command dotnet)) { Add-Step 'dotnet' 'FAIL' 'dotnet SDK not found (training/dotnet/global.json wants 10.0.100+)' }
  else {
    $env:DOTNET_CLI_TELEMETRY_OPTOUT = '1'; $env:DOTNET_NOLOGO = '1'
    $projects = @(Find-SrcFiles '*.csproj')
    if ($projects.Count -eq 0) { Add-Step 'dotnet restore' 'SKIP' 'no *.csproj under training/' }
    foreach ($proj in $projects) {
      $rel = Get-RelPath $proj
      dotnet restore $proj
      if ($LASTEXITCODE -eq 0) { Add-Step "dotnet restore $rel" 'OK' } else { Add-Step "dotnet restore $rel" 'FAIL' }
    }
    # local .NET tools (reportgenerator, dotnet-sonarscanner) pinned in dotnet-tools.json
    foreach ($manifest in (Find-SrcFiles 'dotnet-tools.json')) {
      $dir = Split-Path -Parent $manifest
      if ((Split-Path -Leaf $dir) -eq '.config') { $dir = Split-Path -Parent $dir }
      $rel = Get-RelPath $dir
      Push-Location $dir
      try {
        dotnet tool restore
        if ($LASTEXITCODE -eq 0) { Add-Step "dotnet tool restore $rel" 'OK' } else { Add-Step "dotnet tool restore $rel" 'FAIL' }
      }
      finally { Pop-Location }
    }
  }
}

# ------------------------------------------------------------------------------------------------
if (-not $SkipFlutter) {
  Write-Section 'Flutter (precache + pub get)'
  if (-not (Test-Command flutter)) { Add-Step 'flutter' 'FAIL' 'flutter not found (course needs Flutter 3.50.2 / Dart >= 3.14)' }
  else {
    $fv = (flutter --version 2>$null | Select-Object -First 1)
    if ($fv -like '*Flutter 3.50.*') { Add-Step 'flutter version' 'OK' $fv } else { Add-Step 'flutter version' 'WARN' "$fv - course needs Flutter 3.50.2 / Dart >= 3.14" }
    flutter precache
    if ($LASTEXITCODE -eq 0) { Add-Step 'flutter precache' 'OK' } else { Add-Step 'flutter precache' 'FAIL' }
    foreach ($spec in (Find-SrcFiles 'pubspec.yaml')) {
      $dir = Split-Path -Parent $spec; $rel = Get-RelPath $dir
      Push-Location $dir
      try {
        flutter pub get
        if ($LASTEXITCODE -eq 0) { Add-Step "flutter pub get $rel" 'OK' } else { Add-Step "flutter pub get $rel" 'FAIL' 'check the Flutter/Dart version' }
      }
      finally { Pop-Location }
    }
  }
}

# ------------------------------------------------------------------------------------------------
Write-Section 'SUMMARY'
$Steps | Format-Table -AutoSize -Wrap Result, Step, Detail | Out-String -Width 200 | Write-Host
$fails = @($Steps | Where-Object { $_.Result -eq 'FAIL' }).Count
if ($fails -eq 0) { Write-Host '==> prefetch finished without failures. Next: turn Wi-Fi OFF and run training\offline\check-offline.ps1' -ForegroundColor Green; exit 0 }
Write-Host "==> $fails step(s) FAILED - fix them while you are still online, then run this script again." -ForegroundColor Red
exit 1
