@echo off
setlocal
set "SCRIPT_DIR=%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20+ is required. Install it from https://nodejs.org and try again.
  echo.
  pause
  exit /b 1
)

node "%SCRIPT_DIR%installer\server.mjs" --root "%SCRIPT_DIR%."
if errorlevel 1 (
  echo.
  echo The installer exited with an error.
  pause
  exit /b 1
)
