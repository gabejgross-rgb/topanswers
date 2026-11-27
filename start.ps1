# Starts the Top Answers dev server at http://localhost:5173
# Uses the portable Node install if Node isn't on PATH.
$portable = "$env:LOCALAPPDATA\Programs\node-v26.13.1-win-x64"
if (-not (Get-Command node -ErrorAction SilentlyContinue) -and (Test-Path $portable)) {
  $env:Path = "$portable;$env:Path"
}
Set-Location $PSScriptRoot
if (-not (Test-Path node_modules)) { npm install }
npm run dev -- --open
