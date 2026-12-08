# Type-checks and runs the unit/component tests. Add -E2e to also run the real-browser tests (downloads Chromium on first use).
param([switch]$E2e)
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot
& npm.cmd run typecheck
if ($LASTEXITCODE -ne 0) { throw "Type-check failed (exit code $LASTEXITCODE)." }
& npm.cmd test
if ($LASTEXITCODE -ne 0) { throw "Tests failed (exit code $LASTEXITCODE)." }
Write-Host "Type-check and unit/component tests passed."
if ($E2e) {
  & npx.cmd playwright install chromium
  if ($LASTEXITCODE -ne 0) { throw "Could not install the Playwright browser (exit code $LASTEXITCODE)." }
  & npm.cmd run e2e
  if ($LASTEXITCODE -ne 0) { throw "End-to-end tests failed (exit code $LASTEXITCODE)." }
  Write-Host "End-to-end tests passed."
}
exit 0
