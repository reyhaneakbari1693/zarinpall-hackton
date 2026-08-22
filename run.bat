@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul

where node >nul 2>nul
if errorlevel 1 (
  echo خطا: Node.js نسخه 18 یا جدیدتر نصب نیست.
  exit /b 1
)

set "PROJECT_COMMAND=%~1"
if "%PROJECT_COMMAND%"=="" set "PROJECT_COMMAND=start"
node scripts\project.mjs %PROJECT_COMMAND% %2 %3 %4 %5 %6 %7 %8 %9
exit /b %ERRORLEVEL%
