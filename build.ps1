# Production build of the web app (output: apps\web\dist). Add -Mobile to also verify the Android JavaScript bundle compiles.
param([switch]$Mobile)
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot
& npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw "Build failed (exit code $LASTEXITCODE)." }
Write-Host "Web build OK: apps\web\dist"
if ($Mobile) {
  Push-Location (Join-Path $PSScriptRoot "apps\mobile")
  try {
    & npx.cmd expo export --platform android --output-dir dist-export
    if ($LASTEXITCODE -ne 0) { throw "Android bundle export failed (exit code $LASTEXITCODE)." }
    Remove-Item -LiteralPath "dist-export" -Recurse -Force
    Write-Host "Android bundle compiled successfully (this does not build an APK; see docs/ANDROID.md)."
  } finally { Pop-Location }
}
exit 0
