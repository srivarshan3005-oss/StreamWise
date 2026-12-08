# Stops everything started by run.ps1 (including child processes). Safe to run when nothing is running.
$pidFile = Join-Path $PSScriptRoot ".streamwise.pids"
if (-not (Test-Path -LiteralPath $pidFile)) { Write-Host "Nothing recorded to stop."; exit 0 }
foreach ($id in (Get-Content -LiteralPath $pidFile)) {
  if ($id -match '^\d+$') { & taskkill.exe /PID $id /T /F 2>$null | Out-Null }
}
Remove-Item -LiteralPath $pidFile -Force
Write-Host "Stopped."
exit 0
