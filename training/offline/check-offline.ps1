<#
.SYNOPSIS
  Offline classroom kit - is this machine ready for the course WITHOUT internet?

.DESCRIPTION
  Makes NO network calls: it only inspects local Docker images/volumes, folders, files and local tool
  versions. Turn Wi-Fi off and run it from any folder:

    powershell -ExecutionPolicy Bypass -File training\offline\check-offline.ps1

  Status: OK = ready, FAIL = a lab will break offline, WARN = optional / degraded (read the detail).
  Exit code 1 when at least one FAIL.
  (This file is ASCII on purpose so Windows PowerShell 5.1 reads it correctly; icons are built at runtime.)
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Continue'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }

$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$ImagesFile = Join-Path $Root 'training\offline\images.txt'
$JuiceCompose = Join-Path $Root 'training\module-06\docker-compose.juice-shop.yml'
$GitlabCiLocalVersion = '4.76.1'
$MinFreeGB = 5; $WarnFreeGB = 10

# Make sure no tool we call tries to phone home.
$env:NPM_CONFIG_UPDATE_NOTIFIER = 'false'; $env:NPM_CONFIG_OFFLINE = 'true'
$env:DOTNET_CLI_TELEMETRY_OPTOUT = '1'; $env:DOTNET_NOLOGO = '1'; $env:DOTNET_SKIP_FIRST_TIME_EXPERIENCE = '1'
$env:TRIVY_SKIP_VERSION_CHECK = 'true'; $env:SEMGREP_ENABLE_VERSION_CHECK = '0'; $env:K6_NO_USAGE_REPORT = 'true'

$IconOk = [char]::ConvertFromUtf32(0x2705)
$IconFail = [char]::ConvertFromUtf32(0x274C)
$IconWarn = [char]::ConvertFromUtf32(0x26A0) + [char]::ConvertFromUtf32(0xFE0F)

$IsWin = ($env:OS -eq 'Windows_NT')
$LocalAppData = if ($env:LOCALAPPDATA) { $env:LOCALAPPDATA } else { Join-Path $HOME 'AppData\Local' }

$Results = New-Object System.Collections.Generic.List[object]
function Add-Result([string]$Area, [string]$Check, [string]$Status, [string]$Detail = '') {
  $Results.Add([pscustomobject]@{ Area = $Area; Check = $Check; Status = $Status; Detail = $Detail })
}
function Test-Command([string]$Name) { [bool](Get-Command $Name -ErrorAction SilentlyContinue) }
function Get-RelPath([string]$Path) { $Path.Substring($Root.Length).TrimStart('\', '/') -replace '\\', '/' }

$PruneDirs = @('node_modules', '.next', '.dart_tool', 'build', 'dist', 'bin', 'obj', 'coverage', 'Pods', '.symlinks', '.gradle', '.git')
function Find-SrcFiles([string]$Pattern, [string[]]$Start = @((Join-Path $Root 'apps'), (Join-Path $Root 'training')), [string[]]$Prune = $PruneDirs) {
  $out = New-Object System.Collections.Generic.List[string]
  $stack = New-Object System.Collections.Generic.Stack[string]
  foreach ($s in $Start) { if (Test-Path -LiteralPath $s) { $stack.Push($s) } }
  while ($stack.Count -gt 0) {
    $dir = $stack.Pop()
    foreach ($item in (Get-ChildItem -LiteralPath $dir -Force -ErrorAction SilentlyContinue)) {
      if ($item.PSIsContainer) { if ($Prune -notcontains $item.Name) { $stack.Push($item.FullName) } }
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
        if (-not ($list | Where-Object { $_.Ref -eq $ref })) {
          $list.Add([pscustomobject]@{ Ref = $ref; Comment = 'M6 (training/module-06/docker-compose.juice-shop.yml)' })
        }
      }
    }
  }
  $list
}
function Format-Bytes([double]$b) { if ($b -ge 1e9) { '{0:N2} GB' -f ($b / 1e9) } else { '{0:N0} MB' -f ($b / 1e6) } }
function Test-Image([string]$Ref) { docker image inspect --format '{{.Size}}' $Ref 2>$null | Out-Null; return ($LASTEXITCODE -eq 0) }

# ---- Docker ---------------------------------------------------------------------------------------
$DockerOk = $false
if (-not (Test-Command docker)) { Add-Result 'Docker' 'docker CLI' 'FAIL' 'docker not found' }
else {
  $sv = docker info --format '{{.ServerVersion}}' 2>$null
  if ($LASTEXITCODE -eq 0 -and $sv) {
    $DockerOk = $true
    Add-Result 'Docker' 'daemon running' 'OK' "Docker Engine $sv"
    $res = (docker info --format '{{.NCPU}} {{.MemTotal}}' 2>$null) -split ' '
    $ncpu = [int]$res[0]; $memGB = [math]::Round([double]$res[1] / 1GB, 1)
    if ($ncpu -ge 4 -and $memGB -ge 5.5) { Add-Result 'Docker' 'resources (M8: >=4 CPU / 6 GB)' 'OK' "$ncpu CPU, $memGB GB" }
    else { Add-Result 'Docker' 'resources (M8: >=4 CPU / 6 GB)' 'WARN' "$ncpu CPU, $memGB GB - Module 8 numbers will differ" }
  }
  else { Add-Result 'Docker' 'daemon running' 'FAIL' 'start Docker Desktop' }
}

if ($DockerOk) {
  foreach ($img in (Read-Images)) {
    $size = docker image inspect --format '{{.Size}}' $img.Ref 2>$null
    if ($LASTEXITCODE -eq 0 -and $size) { Add-Result 'Image' $img.Ref 'OK' (Format-Bytes ([double]$size)) }
    elseif ($img.Comment -like '*`[best-effort`]*') { Add-Result 'Image' $img.Ref 'WARN' 'missing (best-effort)' }
    elseif ($img.Comment -like '*`[build`]*') { Add-Result 'Image' $img.Ref 'FAIL' 'missing - build online: docker compose build api web api-tools' }
    else { Add-Result 'Image' $img.Ref 'FAIL' "missing - docker pull $($img.Ref) (online) or load-images.ps1" }
  }

  # Built images older than the runtime code they were built from?
  foreach ($pair in @(@('rms-api:local', 'apps\api'), @('rms-web:local', 'apps\web'))) {
    $created = docker image inspect --format '{{.Created}}' $pair[0] 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $created) { continue }
    $createdUtc = [datetime]::Parse(($created -replace '\.\d+', ''), [Globalization.CultureInfo]::InvariantCulture, [Globalization.DateTimeStyles]::AdjustToUniversal)
    $prune = @('node_modules', '.next', 'dist', 'coverage', 'reports', 'test-results', 'playwright-report', 'generated', 'test', 'e2e')
    $newer = Find-SrcFiles '*' @((Join-Path $Root $pair[1])) $prune |
      Where-Object { $_ -notmatch '\.(test|spec)\.' -and $_ -notmatch '\.md$' -and (Get-Item -LiteralPath $_).LastWriteTimeUtc -gt $createdUtc } |
      Select-Object -First 3 | ForEach-Object { Get-RelPath $_ }
    if ($newer) { Add-Result 'Image' "$($pair[0]) up to date" 'WARN' ("code changed after build: " + ($newer -join ' ') + ' - rebuild online') }
    else { Add-Result 'Image' "$($pair[0]) up to date" 'OK' ("built " + $createdUtc.ToString('yyyy-MM-dd HH:mm') + ' UTC') }
  }

  foreach ($vol in @('rms-offline-npm-cache', 'rms-offline-prisma-cache')) {
    docker volume inspect $vol 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { Add-Result 'Docker' "volume $vol" 'OK' 'M7 container npm ci offline' }
    else { Add-Result 'Docker' "volume $vol" 'WARN' 'missing - M7 run-local-pipeline / security-regression need internet for npm ci' }
  }
}

if (Test-Path -LiteralPath (Join-Path $Root '.env')) { Add-Result 'Repo' '.env present' 'OK' '(contents not read)' }
else { Add-Result 'Repo' '.env present' 'FAIL' 'copy .env.example .env' }

# ---- Node / npm / Playwright ----------------------------------------------------------------------
$HasNode = Test-Command node
if ($HasNode) {
  $nv = (node -v 2>$null) -replace '^v', ''
  if ([version]($nv -replace '-.*$', '') -ge [version]'24.0.0') { Add-Result 'Node' 'node >= 24' 'OK' "v$nv" } else { Add-Result 'Node' 'node >= 24' 'FAIL' "v$nv" }
}
else { Add-Result 'Node' 'node >= 24' 'FAIL' 'node not found' }
if (Test-Command npm) { Add-Result 'Node' 'npm' 'OK' ((npm -v 2>$null) | Select-Object -First 1) } else { Add-Result 'Node' 'npm' 'FAIL' 'npm not found' }

$PwDir = if ($env:PLAYWRIGHT_BROWSERS_PATH) { $env:PLAYWRIGHT_BROWSERS_PATH }
         elseif ($IsWin) { Join-Path $LocalAppData 'ms-playwright' }
         elseif ($IsMacOS) { Join-Path $HOME 'Library/Caches/ms-playwright' }
         else { Join-Path $HOME '.cache/ms-playwright' }

foreach ($pkg in (Find-SrcFiles 'package.json')) {
  $dir = Split-Path -Parent $pkg; $rel = Get-RelPath $dir
  if ((Get-Content -LiteralPath $pkg -Raw) -notmatch '"(dev)?[dD]ependencies"\s*:') { continue }
  $nm = Join-Path $dir 'node_modules'
  if (-not (Test-Path -LiteralPath $nm)) { Add-Result 'npm' "$rel/node_modules" 'FAIL' 'missing - npm ci (online)'; continue }
  $lock = Join-Path $dir 'package-lock.json'; $hidden = Join-Path $nm '.package-lock.json'
  if ((Test-Path $lock) -and (Test-Path $hidden) -and ((Get-Item $lock).LastWriteTimeUtc -gt (Get-Item $hidden).LastWriteTimeUtc)) {
    Add-Result 'npm' "$rel/node_modules" 'WARN' 'package-lock.json is newer - run npm ci again online'
  }
  else { Add-Result 'npm' "$rel/node_modules" 'OK' }

  $bj = Join-Path $nm 'playwright-core\browsers.json'
  if ((Test-Path (Join-Path $nm '@playwright\test')) -and (Test-Path $bj)) {
    $browsers = (Get-Content -LiteralPath $bj -Raw | ConvertFrom-Json).browsers
    foreach ($name in @('chromium', 'chromium-headless-shell')) {
      $b = $browsers | Where-Object { $_.name -eq $name } | Select-Object -First 1
      if (-not $b) { continue }
      $bdir = Join-Path $PwDir (($name -replace '-', '_') + '-' + $b.revision)
      if (Test-Path -LiteralPath (Join-Path $bdir 'INSTALLATION_COMPLETE')) { Add-Result 'Playwright' "$name r$($b.revision) ($rel)" 'OK' $bdir }
      else { Add-Result 'Playwright' "$name r$($b.revision) ($rel)" 'FAIL' 'missing - npx playwright install chromium (online)' }
    }
  }
}

$NpmCache = if ($env:npm_config_cache) { $env:npm_config_cache } elseif ($IsWin) { Join-Path $LocalAppData 'npm-cache' } else { Join-Path $HOME '.npm' }
$gclFound = $false
$npxDir = Join-Path $NpmCache '_npx'
if (Test-Path -LiteralPath $npxDir) {
  foreach ($d in (Get-ChildItem -LiteralPath $npxDir -Directory -ErrorAction SilentlyContinue)) {
    $pj = Join-Path $d.FullName 'node_modules\gitlab-ci-local\package.json'
    if ((Test-Path -LiteralPath $pj) -and ((Get-Content -LiteralPath $pj -Raw | ConvertFrom-Json).version -eq $GitlabCiLocalVersion)) { $gclFound = $true }
  }
}
if ($gclFound) { Add-Result 'Tools' "gitlab-ci-local $GitlabCiLocalVersion (npx cache)" 'OK' }
else { Add-Result 'Tools' "gitlab-ci-local $GitlabCiLocalVersion (npx cache)" 'WARN' 'not cached - M7 Case 5: use run-local-pipeline.sh' }

# ---- Flutter --------------------------------------------------------------------------------------
$fl = Get-Command flutter -ErrorAction SilentlyContinue | Select-Object -First 1
if ($fl) {
  $froot = Split-Path -Parent (Split-Path -Parent $fl.Source)
  $fjson = Join-Path $froot 'bin\cache\flutter.version.json'
  if (Test-Path -LiteralPath $fjson) {
    $fv = Get-Content -LiteralPath $fjson -Raw | ConvertFrom-Json
    if ($fv.frameworkVersion -like '3.50.*') { Add-Result 'Flutter' 'flutter 3.50.x' 'OK' $fv.frameworkVersion }
    else { Add-Result 'Flutter' 'flutter 3.50.x' 'FAIL' "$($fv.frameworkVersion) installed - course needs 3.50.2" }
    $dv = ($fv.dartSdkVersion -split '[ -]')[0]
    if ([version]$dv -ge [version]'3.14.0') { Add-Result 'Flutter' 'dart >= 3.14' 'OK' $fv.dartSdkVersion }
    else { Add-Result 'Flutter' 'dart >= 3.14' 'FAIL' "$($fv.dartSdkVersion) (pubspec: sdk ^3.14.0)" }
  }
  else { Add-Result 'Flutter' 'flutter version' 'FAIL' "cannot read $fjson (run flutter once online)" }
  $engine = Join-Path $froot 'bin\cache\artifacts\engine'
  if (Get-ChildItem -LiteralPath $engine -Recurse -Depth 1 -Filter 'flutter_tester*' -ErrorAction SilentlyContinue | Select-Object -First 1) {
    Add-Result 'Flutter' 'precache (flutter_tester)' 'OK'
  }
  else { Add-Result 'Flutter' 'precache (flutter_tester)' 'FAIL' 'run flutter precache online' }
}
else { Add-Result 'Flutter' 'flutter' 'FAIL' 'flutter not found (needs 3.50.2)' }
foreach ($spec in (Find-SrcFiles 'pubspec.yaml')) {
  $dir = Split-Path -Parent $spec; $rel = Get-RelPath $dir
  if (Test-Path -LiteralPath (Join-Path $dir '.dart_tool\package_config.json')) { Add-Result 'Flutter' "pub get $rel" 'OK' }
  else { Add-Result 'Flutter' "pub get $rel" 'FAIL' 'missing .dart_tool - flutter pub get (online)' }
}

# ---- .NET -----------------------------------------------------------------------------------------
if (Test-Command dotnet) {
  $sdks = @(dotnet --list-sdks 2>$null | ForEach-Object { ($_ -split ' ')[0] })
  if ($sdks | Where-Object { $_ -match '^10\.0\.[1-9]\d{2}' }) { Add-Result '.NET' 'SDK 10.0.1xx+ (global.json)' 'OK' ($sdks -join ' ') }
  else { Add-Result '.NET' 'SDK 10.0.1xx+ (global.json)' 'FAIL' ('installed: ' + ($sdks -join ' ')) }
}
else { Add-Result '.NET' 'dotnet SDK' 'FAIL' 'dotnet not found' }
foreach ($proj in (Find-SrcFiles '*.csproj')) {
  $rel = Get-RelPath $proj
  if (Test-Path -LiteralPath (Join-Path (Split-Path -Parent $proj) 'obj\project.assets.json')) { Add-Result '.NET' "restored $rel" 'OK' }
  else { Add-Result '.NET' "restored $rel" 'FAIL' 'dotnet restore (online)' }
}
$props = Join-Path $Root 'training\dotnet\Directory.Packages.props'
if (Test-Path -LiteralPath $props) {
  $nuget = if ($env:NUGET_PACKAGES) { $env:NUGET_PACKAGES } else { Join-Path $HOME '.nuget\packages' }
  $missing = @()
  foreach ($m in [regex]::Matches((Get-Content -LiteralPath $props -Raw), 'PackageVersion Include="([^"]+)" Version="([^"]+)"')) {
    $p = Join-Path (Join-Path $nuget $m.Groups[1].Value.ToLowerInvariant()) $m.Groups[2].Value
    if (-not (Test-Path -LiteralPath $p)) { $missing += "$($m.Groups[1].Value)/$($m.Groups[2].Value)" }
  }
  if ($missing.Count -eq 0) { Add-Result '.NET' 'NuGet cache (Directory.Packages.props)' 'OK' $nuget }
  else { Add-Result '.NET' 'NuGet cache (Directory.Packages.props)' 'FAIL' ('missing: ' + ($missing -join ' ')) }
}
# local .NET tools (dotnet-tools.json)
foreach ($manifest in (Find-SrcFiles 'dotnet-tools.json')) {
  $rel = Get-RelPath $manifest
  $nuget = if ($env:NUGET_PACKAGES) { $env:NUGET_PACKAGES } else { Join-Path $HOME '.nuget\packages' }
  $missing = @(); $tools = @()
  try {
    $json = Get-Content -LiteralPath $manifest -Raw | ConvertFrom-Json
    foreach ($t in $json.tools.PSObject.Properties) {
      $tools += "$($t.Name)@$($t.Value.version)"
      if (-not (Test-Path -LiteralPath (Join-Path (Join-Path $nuget $t.Name.ToLowerInvariant()) $t.Value.version))) { $missing += "$($t.Name)/$($t.Value.version)" }
    }
    if ($missing.Count -eq 0) { Add-Result '.NET' "dotnet tools ($rel)" 'OK' ($tools -join ' ') }
    else { Add-Result '.NET' "dotnet tools ($rel)" 'FAIL' ('missing: ' + ($missing -join ' ') + ' - dotnet tool restore (online)') }
  }
  catch { Add-Result '.NET' "dotnet tools ($rel)" 'WARN' 'could not parse' }
}

# ---- Tools ----------------------------------------------------------------------------------------
if (Test-Command k6) { Add-Result 'Tools' 'k6' 'OK' ((k6 version 2>$null) | Select-Object -First 1) }
elseif ($DockerOk -and (Test-Image 'grafana/k6:2.4.0')) { Add-Result 'Tools' 'k6' 'OK' 'via Docker grafana/k6:2.4.0 (alias in training/module-08/setup_install.md)' }
else { Add-Result 'Tools' 'k6' 'FAIL' 'install k6 or load grafana/k6:2.4.0' }

$HasTrivy = Test-Command trivy
if ($HasTrivy) { Add-Result 'Tools' 'trivy (native)' 'OK' (((trivy --version 2>$null) | Select-Object -First 1) + ' - pinned version is 0.77.0 (Docker)') }
elseif ($DockerOk -and (Test-Image 'aquasec/trivy:0.77.0')) { Add-Result 'Tools' 'trivy' 'OK' 'via Docker aquasec/trivy:0.77.0' }
else { Add-Result 'Tools' 'trivy' 'FAIL' 'install trivy or load aquasec/trivy:0.77.0' }
$TrivyDockerCache = if ($env:TRIVY_CACHE) { $env:TRIVY_CACHE } else { Join-Path $HOME '.cache\trivy' }
$TrivyNative = if ($IsWin) { Join-Path $LocalAppData 'trivy' } elseif ($IsMacOS) { Join-Path $HOME 'Library/Caches/trivy' } else { Join-Path $HOME '.cache/trivy' }
function Get-TrivyDbInfo([string]$Dir) {
  if (-not (Test-Path -LiteralPath (Join-Path $Dir 'db\trivy.db'))) { return $null }
  $at = '?'
  try { $at = ([string](Get-Content -LiteralPath (Join-Path $Dir 'db\metadata.json') -Raw | ConvertFrom-Json).DownloadedAt).Substring(0, 10) } catch { }
  "$Dir, downloaded $at - offline add TRIVY_SKIP_DB_UPDATE=true"
}
$dockerDb = Get-TrivyDbInfo $TrivyDockerCache
$nativeDb = if ($HasTrivy -and $TrivyNative -ne $TrivyDockerCache) { Get-TrivyDbInfo $TrivyNative } else { $null }
if ($dockerDb) { Add-Result 'Tools' 'trivy DB (Docker cache)' 'OK' $dockerDb }
if ($nativeDb) { Add-Result 'Tools' 'trivy DB (native cache)' 'OK' $nativeDb }
if (-not $dockerDb) {
  if ($nativeDb) { Add-Result 'Tools' 'trivy DB (Docker cache)' 'WARN' "missing at $TrivyDockerCache - Docker trivy cannot scan offline" }
  else { Add-Result 'Tools' 'trivy DB' 'FAIL' 'missing - run prefetch online' }
}

if (Test-Command semgrep) { Add-Result 'Tools' 'semgrep (native)' 'OK' ((semgrep --version 2>$null) | Select-Object -First 1) }
elseif ($DockerOk -and (Test-Image 'semgrep/semgrep:1.187.0')) { Add-Result 'Tools' 'semgrep' 'OK' 'via Docker semgrep/semgrep:1.187.0' }
else { Add-Result 'Tools' 'semgrep' 'FAIL' 'install semgrep or load semgrep/semgrep:1.187.0' }
$rules = Join-Path $Root 'training\offline\cache\semgrep\p-default.yml'
if ((Test-Path -LiteralPath $rules) -and (Get-Item -LiteralPath $rules).Length -gt 0) { Add-Result 'Tools' 'semgrep p/default (offline copy)' 'OK' 'training/offline/cache/semgrep/p-default.yml' }
else { Add-Result 'Tools' 'semgrep p/default (offline copy)' 'WARN' 'missing - offline use OFFLINE=1 (RMS rules only)' }

$clients = @()
if (Test-Command bru) { $clients += ('Bruno CLI ' + ((bru --version 2>$null) | Select-Object -First 1)) }
foreach ($app in @((Join-Path $LocalAppData 'Programs\bruno\Bruno.exe'), (Join-Path $LocalAppData 'Postman\Postman.exe'), '/Applications/Bruno.app', '/Applications/Postman.app')) {
  if (Test-Path -LiteralPath $app) { $clients += (Split-Path -Leaf $app) }
}
if ($clients.Count -gt 0) { Add-Result 'Tools' 'API client (Bruno/Postman, optional)' 'OK' ($clients -join ', ') }
else { Add-Result 'Tools' 'API client (Bruno/Postman, optional)' 'WARN' 'not found - curl / Swagger UI :4000/api/docs also work' }

# ---- Disk -----------------------------------------------------------------------------------------
try {
  $drive = New-Object System.IO.DriveInfo -ArgumentList ([System.IO.Path]::GetPathRoot($Root))
  $freeGB = [math]::Round($drive.AvailableFreeSpace / 1GB, 1)
  if ($freeGB -lt $MinFreeGB) { Add-Result 'Disk' "free space ($($drive.Name))" 'FAIL' "$freeGB GB (< $MinFreeGB GB)" }
  elseif ($freeGB -lt $WarnFreeGB) { Add-Result 'Disk' "free space ($($drive.Name))" 'WARN' "$freeGB GB (< $WarnFreeGB GB: SonarQube + perf seed + reports)" }
  else { Add-Result 'Disk' "free space ($($drive.Name))" 'OK' "$freeGB GB" }
}
catch { Add-Result 'Disk' 'free space' 'WARN' 'could not read' }

# ---- Report ---------------------------------------------------------------------------------------
Write-Output ''
Write-Output ("Offline readiness - {0} - {1}  (no network calls were made)" -f $env:COMPUTERNAME, (Get-Date -Format 'yyyy-MM-dd HH:mm'))
Write-Output ('{0,-3} {1,-11} {2,-52} {3}' -f '', 'AREA', 'CHECK', 'DETAIL')
$n = @{ OK = 0; FAIL = 0; WARN = 0 }
foreach ($r in $Results) {
  $icon = switch ($r.Status) { 'OK' { $IconOk } 'FAIL' { $IconFail } default { $IconWarn } }
  $n[$r.Status]++
  Write-Output ('{0,-3} {1,-11} {2,-52} {3}' -f $icon, $r.Area, $r.Check, $r.Detail)
}
Write-Output ''
Write-Output ("$IconOk {0} ok   $IconFail {1} fail   $IconWarn {2} warn" -f $n.OK, $n.FAIL, $n.WARN)
if ($n.FAIL -eq 0) { Write-Output '==> READY for offline class (review the warnings).' }
else { Write-Output "==> NOT READY: fix every $IconFail while you still have internet (training\offline\prefetch.ps1)." }
if ($n.FAIL -gt 0) { exit 1 } else { exit 0 }
