#!/usr/bin/env bash
# ==============================================================================
# Zarinpal Merchant Intelligence Platform - 1-Click Universal Launcher
# Supported OS: Linux, macOS, WSL
# ==============================================================================

set -e

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================================================${NC}"
echo -e "${GREEN}   سامانه هوش تجاری و تصمیم‌گیری هوشمند پذیرندگان زرین‌پال${NC}"
echo -e "${BLUE}   Zarinpal Merchant Intelligence Platform - Quick Runner${NC}"
echo -e "${BLUE}========================================================================${NC}"
echo ""

# Check if Docker and Docker Compose are available
if command -v docker >/dev/null 2>&1 && (docker compose version >/dev/null 2>&1 || command -v docker-compose >/dev/null 2>&1); then
    echo -e "${YELLOW}🐳 داکر در سیستم شما شناسایی شد.${NC}"
    echo -e "آیا مایل به اجرای پروژه از طریق داکر (Docker Compose) هستید؟ [Y/n]: "
    read -r -t 8 USE_DOCKER || USE_DOCKER="Y"
    USE_DOCKER=${USE_DOCKER:-Y}

    if [[ "$USE_DOCKER" =~ ^[Yy]$ ]]; then
        echo -e "${GREEN}🚀 در حال بیلد و اجرای کانتینرهای زرین‌پال با Docker Compose...${NC}"
        if docker compose version >/dev/null 2>&1; then
            docker compose up --build
        else
            docker-compose up --build
        fi
        exit 0
    fi
fi

echo -e "${BLUE}⚙️  در حال راه‌اندازی بومی (Native Execution)...${NC}"

# Check Node.js
if ! command -v node >/dev/null 2>&1; then
    echo -e "${RED}❌ خطا: Node.js در سیستم یافت نشد. لطفاً Node.js نسخه 18+ را نصب نمایید.${NC}"
    exit 1
fi

# Check Python
PYTHON_BIN=""
if command -v python3 >/dev/null 2>&1; then
    PYTHON_BIN="python3"
elif command -v python >/dev/null 2>&1; then
    PYTHON_BIN="python"
else
    echo -e "${RED}❌ خطا: Python در سیستم یافت نشد. لطفاً Python 3.10+ را نصب نمایید.${NC}"
    exit 1
fi

echo -e "${GREEN}✓ بررسی محیط: Node.js ($(node -v)) و Python ($($PYTHON_BIN --version))${NC}"

# Setup Python Virtual Environment
if [ ! -d "backend/.venv" ]; then
    echo -e "${BLUE}📦 در حال ایجاد محیط مجازی پایتون (Virtual Environment)...${NC}"
    $PYTHON_BIN -m venv backend/.venv
fi

echo -e "${BLUE}📦 در حال نصب و به‌روزرسانی پکیج‌های پایتون...${NC}"
backend/.venv/bin/pip install -q --upgrade pip
backend/.venv/bin/pip install -q -r backend/requirements.txt

# Setup Node Modules
if [ ! -d "node_modules" ]; then
    echo -e "${BLUE}📦 در حال نصب پکیج‌های Node.js...${NC}"
    npm install
fi

# Release busy ports if any
if command -v fuser >/dev/null 2>&1; then
    fuser -k 3000/tcp 4000/tcp 2>/dev/null || true
fi

echo ""
echo -e "${GREEN}========================================================================${NC}"
echo -e "${GREEN}✓ تمامی نیازمندی‌ها آماده است. در حال اجرای همزمان فرانت‌اند و بکند...${NC}"
echo -e "${BLUE}  🌐 پنل وب پذیرنده:        http://localhost:3000${NC}"
echo -e "${BLUE}  🔒 پنل مدیریت ادمین:      http://localhost:3000/admin/login${NC}"
echo -e "${BLUE}  📚 مستندات API (Swagger): http://localhost:4000/docs${NC}"
echo -e "${GREEN}========================================================================${NC}"
echo ""

npm run dev
