<#
.SYNOPSIS
  Offline classroom kit - save every image in images.txt to a folder (e.g. a USB drive) for machines without internet.

.DESCRIPTION
  One .tar (or .tar.gz with -Compress) per image + manifest.tsv + SHA256SUMS.txt (sha256sum-compatible).
  load-images.ps1 and images.txt are copied next to them, so the USB drive is self-contained.
  Idempotent: an image whose file already exists with the same image ID is skipped.

    powershell -ExecutionPolicy Bypass -File training\offline\save-images.ps1 -Destination E:\rms-images
    ... -Compress                 gzip each tar (about half the size, slower; docker load reads .tar.gz directly)
    ... -Platform linux/amd64     only if `docker save` fails with "content digest ... not found" (containerd image store)
    ... -Force                    save again even if the file exists

  Use an exFAT or NTFS drive: FAT32 cannot hold files > 4 GB.
  (ASCII-only on purpose so Windows PowerShell 5.1 reads it correctly.)
#>
[CmdletBinding()]
param(
  [string]$Destination = (Join-Path $PSScriptRoot 'usb\images'),
  [string]$ImagesFile = (Join-Path $PSScriptRoot 'images.txt'),
  [switch]$Compress,
  [string]$Platform = '',
  [switch]$Force
)

$ErrorActionPreference = 'Continue'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$JuiceCompose = Join-Path $Root 'training\module-06\docker-compose.juice-shop.yml'

function Read-Images {
  $list = New-Object System.Collections.Generic.List[string]
  foreach ($line in (Get-Content -LiteralPath $ImagesFile)) {
    $t = $line.Trim()
    if ($t -eq '' -or $t.StartsWith('#')) { continue }
    $ref = ($t -split '#', 2)[0].Trim()
    if ($ref) { $list.Add($ref) }
  }
  if (Test-Path -LiteralPath $JuiceCompose) {
    foreach ($line in (Get-Content -LiteralPath $JuiceCompose)) {
      if ($line -match '^\s*image:\s*["'']?([^"''\s#]+)' -and -not $list.Contains($Matches[1])) { $list.Add($Matches[1]) }
    }
  }
  $list
}
function Get-ImageFileName([string]$Ref) { ($Ref -replace '[/:@]', '_') + $(if ($Compress) { '.tar.gz' } else { '.tar' }) }

docker info --format '{{.ServerVersion}}' 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) { Write-Host 'Docker is not running.' -ForegroundColor Red; exit 1 }

New-Item -ItemType Directory -Force -Path $Destination | Out-Null
$Destination = (Resolve-Path $Destination).Path
$manifestPath = Join-Path $Destination 'manifest.tsv'
$old = @{}
if (Test-Path -LiteralPath $manifestPath) {
  foreach ($l in (Get-Content -LiteralPath $manifestPath | Select-Object -Skip 1)) {
    $c = $l -split "`t"; if ($c.Count -ge 5) { $old[$c[0]] = [pscustomobject]@{ Ref = $c[0]; Id = $c[1]; File = $c[2]; Bytes = $c[3]; Sha256 = $c[4] } }
  }
}

$images = Read-Images
$need = 0
foreach ($ref in $images) { $s = docker image inspect --format '{{.Size}}' $ref 2>$null; if ($LASTEXITCODE -eq 0) { $need += [double]$s } }
$drive = New-Object System.IO.DriveInfo -ArgumentList ([System.IO.Path]::GetPathRoot($Destination))
Write-Host ("Destination: {0}  free {1:N1} GB, images need up to {2:N1} GB uncompressed" -f $Destination, ($drive.AvailableFreeSpace / 1GB), ($need / 1GB))
if ($drive.AvailableFreeSpace -lt $need) { Write-Host 'WARNING: probably not enough free space - consider -Compress or a bigger drive.' -ForegroundColor Yellow }

$rows = New-Object System.Collections.Generic.List[object]
$summary = New-Object System.Collections.Generic.List[object]
foreach ($ref in $images) {
  $id = docker image inspect --format '{{.Id}}' $ref 2>$null
  if ($LASTEXITCODE -ne 0 -or -not $id) {
    $prev = $old[$ref]
    if ($prev -and (Test-Path -LiteralPath (Join-Path $Destination $prev.File))) {
      $rows.Add($prev); $summary.Add([pscustomobject]@{ Result = 'SKIP'; Image = $ref; Detail = 'not on this machine, kept the file saved earlier' }); continue
    }
    $summary.Add([pscustomobject]@{ Result = 'MISSING'; Image = $ref; Detail = 'not on this machine - run prefetch first' }); continue }
  $file = Get-ImageFileName $ref
  $path = Join-Path $Destination $file
  $prev = $old[$ref]
  if (-not $Force -and $prev -and $prev.Id -eq $id -and $prev.File -eq $file -and (Test-Path -LiteralPath $path)) {
    $rows.Add($prev); $summary.Add([pscustomobject]@{ Result = 'SKIP'; Image = $ref; Detail = 'already saved (same image ID)' }); continue
  }
  Write-Host "--- saving $ref -> $file"
  $tar = Join-Path $Destination (($ref -replace '[/:@]', '_') + '.tar.part')
  if ($Platform) { docker save --platform $Platform -o $tar $ref } else { docker save -o $tar $ref }
  if ($LASTEXITCODE -ne 0) {
    Remove-Item -Force -LiteralPath $tar -ErrorAction SilentlyContinue
    $summary.Add([pscustomobject]@{ Result = 'FAIL'; Image = $ref; Detail = 'docker save failed (try -Platform linux/amd64)' }); continue
  }
  try {
    if ($Compress) {
      $in = [System.IO.File]::OpenRead($tar)
      $out = [System.IO.File]::Create($path)
      $gz = New-Object System.IO.Compression.GZipStream($out, [System.IO.Compression.CompressionMode]::Compress)
      try { $in.CopyTo($gz) } finally { $gz.Dispose(); $out.Dispose(); $in.Dispose() }
      Remove-Item -Force -LiteralPath $tar
    }
    else { Move-Item -Force -LiteralPath $tar -Destination $path }
    $hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $path).Hash.ToLowerInvariant()
    $bytes = (Get-Item -LiteralPath $path).Length
    $rows.Add([pscustomobject]@{ Ref = $ref; Id = $id; File = $file; Bytes = $bytes; Sha256 = $hash })
    $summary.Add([pscustomobject]@{ Result = 'OK'; Image = $ref; Detail = ('{0:N0} MB' -f ($bytes / 1MB)) })
  }
  catch {
    Remove-Item -Force -LiteralPath $tar, $path -ErrorAction SilentlyContinue
    $summary.Add([pscustomobject]@{ Result = 'FAIL'; Image = $ref; Detail = $_.Exception.Message })
  }
}

# manifest + checksums (LF line endings so `sha256sum -c SHA256SUMS.txt` works on Linux/macOS too)
$utf8 = New-Object System.Text.UTF8Encoding($false)
$manifest = @("image`tid`tfile`tbytes`tsha256") + ($rows | ForEach-Object { "$($_.Ref)`t$($_.Id)`t$($_.File)`t$($_.Bytes)`t$($_.Sha256)" })
[System.IO.File]::WriteAllText($manifestPath, ($manifest -join "`n") + "`n", $utf8)
[System.IO.File]::WriteAllText((Join-Path $Destination 'SHA256SUMS.txt'), (($rows | ForEach-Object { "$($_.Sha256)  $($_.File)" }) -join "`n") + "`n", $utf8)
Copy-Item -Force -LiteralPath (Join-Path $PSScriptRoot 'load-images.ps1'), $ImagesFile -Destination $Destination

$summary | Format-Table -AutoSize Result, Image, Detail | Out-String -Width 200 | Write-Host
$total = ($rows | Measure-Object -Property Bytes -Sum).Sum
Write-Host ("Saved {0} image file(s), {1:N2} GB in {2}" -f $rows.Count, ($total / 1GB), $Destination)
Write-Host 'On the target machine: powershell -ExecutionPolicy Bypass -File <drive>\load-images.ps1   (Linux/macOS: see README)'
if (@($summary | Where-Object { $_.Result -in @('FAIL', 'MISSING') }).Count -gt 0) { exit 1 } else { exit 0 }
