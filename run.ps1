# Starts StreamWise for development. Examples:
#   .\run.ps1                 web app only   -> http://localhost:5173/StreamWise/   (fully works offline-first, no keys needed)
#   .\run.ps1 -Api            web app + optional local API (http://localhost:8787) for live search / details / calendar
#   .\run.ps1 -Mobile         Expo dev server for the Android app (scan the QR code with Expo Go)
# Stop everything started here with  .\stop.ps1
param([switch]$Api, [switch]$Mobile)
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot
if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot "node_modules"))) { throw "Dependencies are not installed. Run .\setup.ps1 first." }

$pidFile = Join-Path $PSScriptRoot ".streamwise.pids"
if (Test-Path -LiteralPath $pidFile) { throw "StreamWise already appears to be running (found .streamwise.pids). Run .\stop.ps1 first." }

function Test-PortBusy([int]$Port) { try { return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) } catch { return $false } }
$ports = @(5173); if ($Api) { $ports += 8787 }; if ($Mobile) { $ports += 8081 }
foreach ($p in $ports) { if (Test-PortBusy $p) { throw "Port $p is already in use. Close the program using it, then try again." } }

$procs = @()
try {
  if ($Api) {
    $env:VITE_API_BASE_URL = "http://localhost:8787"   # inherited by the web dev server so it talks to the local API
    $procs += Start-Process -FilePath "npm.cmd" -ArgumentList "run", "dev:api" -WorkingDirectory $PSScriptRoot -PassThru
  }
  $procs += Start-Process -FilePath "npm.cmd" -ArgumentList "run", "dev:web" -WorkingDirectory $PSScriptRoot -PassThru
  if ($Mobile) {
    if ($Api) { $env:STREAMWISE_API_URL = "http://10.0.2.2:8787" }   # Android emulator -> host machine
    $procs += Start-Process -FilePath "npm.cmd" -ArgumentList "run", "dev:mobile" -WorkingDirectory $PSScriptRoot -PassThru
  }
} catch {
  foreach ($p in $procs) { try { & taskkill.exe /PID $p.Id /T /F | Out-Null } catch { } }
  throw
}
$procs | ForEach-Object { $_.Id } | Set-Content -LiteralPath $pidFile
Write-Host "Started. Web: http://localhost:5173/StreamWise/"
if ($Api) { Write-Host "API:  http://localhost:8787/api/health" }
if ($Mobile) { Write-Host "Mobile: follow the Expo instructions in the new window." }
Write-Host "Stop with .\stop.ps1"
