@echo off
REM ==============================================================================
REM Zarinpal Merchant Intelligence Platform - 1-Click Windows Launcher
REM ==============================================================================

chcp 65001 >nul
title Zarinpal Merchant Intelligence Platform

echo ========================================================================
echo    سامانه هوش تجاری و تصمیم‌گیری هوشمند پذیرندگان زرین‌پال
echo    Zarinpal Merchant Intelligence Platform - Windows Quick Runner
echo ========================================================================
echo.

REM Check if Docker is available
where docker >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [i] Docker در سیستم شناسایی شد.
    set /p USE_DOCKER="ایا مایل به اجرای پروژه با Docker Compose هستید؟ (Y/N, پیش فرض Y): "
    if /I "%USE_DOCKER%"=="Y" goto run_docker
    if "%USE_DOCKER%"=="" goto run_docker
)

:run_native
echo.
echo [*] در حال راه اندازی بومی پروژه (Native Windows)...

REM Check Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [!] خطا: Node.js در سیستم یافت نشد. لطفا Node.js نسخه 18+ را نصب نمایید.
    pause
    exit /b 1
)

REM Check Python
where python >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [!] خطا: Python در سیستم یافت نشد. لطفا Python 3.10+ را نصب نمایید.
    pause
    exit /b 1
)

REM Setup Python Virtual Environment
if not exist "backend\.venv" (
    echo [*] در حال ساخت محیط مجازی پایتون (Virtualenv)...
    python -m venv backend\.venv
)

echo [*] در حال بررسی و نصب وابستگی های پایتون...
backend\.venv\Scripts\pip install -q --upgrade pip
backend\.venv\Scripts\pip install -q -r backend\requirements.txt

REM Setup Node Modules
if not exist "node_modules" (
    echo [*] در حال نصب پکیج های Node.js...
    call npm install
)

echo.
echo ========================================================================
echo [OK] سیستم آماده اجرا است:
echo   - پنل وب پذیرندگان:    http://localhost:3000
echo   - پرتال مدیریت ادمین:  http://localhost:3000/admin/login
echo   - مستندات API:         http://localhost:4000/docs
echo ========================================================================
echo.

call npm run dev
pause
exit /b 0

:run_docker
echo.
echo [*] در حال ساخت ایمیج ها و اجرای کانتینرها با Docker Compose...
docker compose up --build
if %ERRORLEVEL% NEQ 0 (
    docker-compose up --build
)
pause
exit /b 0
