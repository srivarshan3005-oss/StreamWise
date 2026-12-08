# Checks that the tools StreamWise needs are installed. Safe to run any time; it changes nothing.
# Works in Windows PowerShell 5.1 and PowerShell 7+.
$ErrorActionPreference = "Stop"
function Test-Tool([string]$Name) { return [bool](Get-Command $Name -ErrorAction SilentlyContinue) }
function Need([string]$Name, [string]$Hint) { if (-not (Test-Tool $Name)) { throw "$Name was not found. $Hint" } }

Need "node" "Install Node.js 20 or newer (LTS) from https://nodejs.org and reopen PowerShell."
Need "npm.cmd" "npm ships with Node.js. Reinstall Node.js if it is missing."
$nodeVersion = (& node -v).Trim()
$major = [int]($nodeVersion.TrimStart("v").Split(".")[0])
if ($major -lt 20) { throw "Node.js 20 or newer is required, but found $nodeVersion. Install the current LTS from https://nodejs.org" }
Write-Host ("Node {0}, npm {1} - OK" -f $nodeVersion, (& npm.cmd -v).Trim())

if (Test-Tool "git") { Write-Host ("{0} - OK" -f (& git --version)) } else { Write-Host "Git not found (optional: only needed to clone or push the repository). https://git-scm.com" -ForegroundColor Yellow }

# Optional pieces, reported but never required.
if (Test-Tool "java") { Write-Host "Java found (only needed for local Android builds)." } else { Write-Host "Java not found (optional: only needed for local Android builds; see docs/ANDROID.md)." }
foreach ($port in 5173, 8787, 8081) {
  $busy = $false
  try { $busy = [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) } catch { $busy = $false }
  if ($busy) { Write-Host "Port $port is already in use. Stop the other program or run .\stop.ps1 if StreamWise started it." -ForegroundColor Yellow }
}
Write-Host "Environment check finished."
