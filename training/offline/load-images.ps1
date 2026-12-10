<#
.SYNOPSIS
  Offline classroom kit - load the images saved by save-images.ps1 (from a USB drive) into Docker. No network needed.

.DESCRIPTION
  Reads manifest.tsv in the source folder, verifies each file against its SHA-256 and runs `docker load`.
  Idempotent: images that already exist locally are skipped (use -Force to load anyway).

    powershell -ExecutionPolicy Bypass -File E:\rms-images\load-images.ps1          # run from the USB drive
    powershell -ExecutionPolicy Bypass -File training\offline\load-images.ps1 -Source E:\rms-images
    ... -Only semgrep,trivy      load only images whose reference contains one of these words
    ... -SkipVerify              skip the SHA-256 check (faster, not recommended)

  Afterwards run training\offline\check-offline.ps1.
  (ASCII-only on purpose so Windows PowerShell 5.1 reads it correctly.)
#>
[CmdletBinding()]
param(
  [string]$Source = '',
  [string[]]$Only = @(),
  [switch]$SkipVerify,
  [switch]$Force
)

$ErrorActionPreference = 'Continue'
if (-not $Source) {
  $Source = if (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'manifest.tsv')) { $PSScriptRoot } else { Join-Path $PSScriptRoot 'usb\images' }
}
$manifestPath = Join-Path $Source 'manifest.tsv'
if (-not (Test-Path -LiteralPath $manifestPath)) { Write-Host "manifest.tsv not found in $Source (use -Source <folder>)" -ForegroundColor Red; exit 1 }

docker info --format '{{.ServerVersion}}' 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) { Write-Host 'Docker is not running.' -ForegroundColor Red; exit 1 }

$summary = New-Object System.Collections.Generic.List[object]
foreach ($l in (Get-Content -LiteralPath $manifestPath | Select-Object -Skip 1)) {
  $c = $l -split "`t"
  if ($c.Count -lt 5) { continue }
  $ref = $c[0]; $file = $c[2]; $sha = $c[4]
  if ($Only.Count -gt 0 -and -not ($Only | Where-Object { $ref -like "*$_*" })) { continue }

  docker image inspect $ref 2>$null | Out-Null
  if ($LASTEXITCODE -eq 0 -and -not $Force) { $summary.Add([pscustomobject]@{ Result = 'SKIP'; Image = $ref; Detail = 'already present' }); continue }

  $path = Join-Path $Source $file
  if (-not (Test-Path -LiteralPath $path)) { $summary.Add([pscustomobject]@{ Result = 'FAIL'; Image = $ref; Detail = "file missing: $file" }); continue }
  if (-not $SkipVerify) {
    Write-Host "--- verifying $file"
    $actual = (Get-FileHash -Algorithm SHA256 -LiteralPath $path).Hash.ToLowerInvariant()
    if ($actual -ne $sha) { $summary.Add([pscustomobject]@{ Result = 'FAIL'; Image = $ref; Detail = 'SHA-256 mismatch - copy the file again' }); continue }
  }
  Write-Host "--- loading $ref"
  docker load -i $path
  docker image inspect $ref 2>$null | Out-Null
  if ($LASTEXITCODE -eq 0) { $summary.Add([pscustomobject]@{ Result = 'OK'; Image = $ref; Detail = $file }) }
  else { $summary.Add([pscustomobject]@{ Result = 'FAIL'; Image = $ref; Detail = 'docker load failed or tag not found after load' }) }
}

$summary | Format-Table -AutoSize Result, Image, Detail | Out-String -Width 200 | Write-Host
if (@($summary | Where-Object { $_.Result -eq 'FAIL' }).Count -gt 0) { Write-Host '==> some images FAILED to load.' -ForegroundColor Red; exit 1 }
Write-Host '==> done. Next: training\offline\check-offline.ps1' -ForegroundColor Green
exit 0
