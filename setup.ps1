# Installs dependencies and creates local configuration. Run from the repository root:  .\setup.ps1
# Works in Windows PowerShell 5.1 and PowerShell 7+. Nothing is deleted; .env/.dev.vars files are never overwritten.
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot
& "$PSScriptRoot\check-environment.ps1"

Write-Host "Installing dependencies (npm ci)..."
& npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw "npm ci failed (exit code $LASTEXITCODE). See docs/TROUBLESHOOTING.md." }

$vars = Join-Path $PSScriptRoot "services\api\.dev.vars"
$example = Join-Path $PSScriptRoot "services\api\.dev.vars.example"
if (-not (Test-Path -LiteralPath $vars)) {
  Copy-Item -LiteralPath $example -Destination $vars
  Write-Host "Created services\api\.dev.vars. Add an optional TMDB_API_KEY there to enable live catalogue data. Never commit this file."
}
Write-Host ""
Write-Host "Setup complete. Next:  .\run.ps1        (web app, works with no API keys)"
Write-Host "                       .\run.ps1 -Api   (also starts the optional local API)"
Write-Host "                       .\test.ps1       (type-check and tests)"
