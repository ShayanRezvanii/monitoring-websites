# Run on your PC (with internet), AFTER: npm install && npm run build
# Creates a zip ready to copy to an offline Windows server.

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not (Test-Path ".next")) {
  Write-Error "Missing .next folder. Run: npm run build"
}

$out = Join-Path $root "offline-deploy.zip"
if (Test-Path $out) { Remove-Item $out -Force }

$items = @(
  ".next",
  "node_modules",
  "prisma",
  "public",
  "src",
  "package.json",
  "package-lock.json",
  ".env.example",
  "next.config.ts",
  "tsconfig.json",
  "postcss.config.mjs",
  "eslint.config.mjs"
)

if (Test-Path ".env") {
  $items += ".env"
}

Compress-Archive -Path $items -DestinationPath $out -CompressionLevel Optimal
Write-Host ""
Write-Host "Created: $out"
Write-Host "Copy this zip to server, extract to C:\inetpub\wwwroot\MonitoringWebsites"
Write-Host "On server run: npm run start"
