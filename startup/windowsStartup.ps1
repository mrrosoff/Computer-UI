# Run at logon by the "Computer-UI" Task Scheduler task:
#   powershell.exe -WindowStyle Hidden -ExecutionPolicy Bypass -File <repo>\startup\windowsStartup.ps1
# Output is written to %LOCALAPPDATA%\Computer-UI\computer-ui.log

Set-Location (Split-Path -Parent $PSScriptRoot)

$logFile = Join-Path $env:LOCALAPPDATA "Computer-UI\computer-ui.log"
New-Item -ItemType Directory -Force -Path (Split-Path $logFile) | Out-Null

# If the build fails the app still starts with the previous build.
npm run build *> $logFile
npm start *>> $logFile
