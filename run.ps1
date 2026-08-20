# ==============================================================================
# Zarinpal Merchant Intelligence Platform - 1-Click PowerShell Runner
# ==============================================================================

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "========================================================================" -ForegroundColor Blue
Write-Host "   سامانه هوش تجاری و تصمیم‌گیری هوشمند پذیرندگان زرین‌پال" -ForegroundColor Green
Write-Host "   Zarinpal Merchant Intelligence Platform - PowerShell Launcher" -ForegroundColor Blue
Write-Host "========================================================================" -ForegroundColor Blue
Write-Host ""

# Check Docker
$hasDocker = Get-Command docker -ErrorAction SilentlyContinue

if ($hasDocker) {
    Write-Host "[i] داکر در سیستم شناسایی شد." -ForegroundColor Yellow
    $choice = Read-Host "آیا مایل به اجرای پروژه با Docker Compose هستید؟ (Y/n - پیش‌فرض Y)"
    if ([string]::IsNullOrWhiteSpace($choice) -or $choice.ToLower() -eq "y") {
        Write-Host "🚀 در حال ساخت و اجرای کانتینرها با Docker Compose..." -ForegroundColor Green
        docker compose up --build
        exit 0
    }
}

Write-Host "⚙️  در حال راه‌اندازی بومی پروژه (Native PowerShell)..." -ForegroundColor Cyan

# Check Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "❌ خطا: Node.js یافت نشد. لطفاً Node.js نسخه 18+ را نصب نمایید." -ForegroundColor Red
    exit 1
}

# Check Python
$pythonCmd = if (Get-Command python3 -ErrorAction SilentlyContinue) { "python3" } elseif (Get-Command python -ErrorAction SilentlyContinue) { "python" } else { $null }

if (-not $pythonCmd) {
    Write-Host "❌ خطا: Python یافت نشد. لطفاً Python 3.10+ را نصب نمایید." -ForegroundColor Red
    exit 1
}

# Setup Python Virtual Environment
if (-not (Test-Path "backend\.venv")) {
    Write-Host "📦 در حال ایجاد محیط مجازی پایتون..." -ForegroundColor Cyan
    & $pythonCmd -m venv backend\.venv
}

$pipPath = if (Test-Path "backend\.venv\Scripts\pip.exe") { "backend\.venv\Scripts\pip.exe" } else { "backend/.venv/bin/pip" }
Write-Host "📦 در حال بررسی وابستگی‌های پایتون..." -ForegroundColor Cyan
& $pipPath install -q --upgrade pip
& $pipPath install -q -r backend/requirements.txt

# Setup Node Modules
if (-not (Test-Path "node_modules")) {
    Write-Host "📦 در حال نصب وابستگی‌های Node.js..." -ForegroundColor Cyan
    npm install
}

Write-Host ""
Write-Host "========================================================================" -ForegroundColor Green
Write-Host "✓ سیستم آماده است: در حال اجرای همزمان فرانت‌اند و بکند..." -ForegroundColor Green
Write-Host "  🌐 پنل وب پذیرنده:        http://localhost:3000" -ForegroundColor Blue
Write-Host "  🔒 پنل مدیریت ادمین:      http://localhost:3000/admin/login" -ForegroundColor Blue
Write-Host "  📚 مستندات API (Swagger): http://localhost:4000/docs" -ForegroundColor Blue
Write-Host "========================================================================" -ForegroundColor Green
Write-Host ""

npm run dev
