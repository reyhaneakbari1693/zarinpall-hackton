# پلتفرم هوش تجاری پذیرندگان زرین‌پال

محصول فارسی و RTL برای تبدیل داده خام تراکنش به تحلیل قابل ردیابی، فرصت اجرایی و جست‌وجوی امن تراکنش‌ها. اعداد رابط از SQLite و موتور محاسبات استخراج می‌شوند؛ دستیار زبانی اجازه ساخت یا تخمین متریک تازه ندارد.

## اجرای سریع

پیش‌نیازها: Node.js 20+، npm و Python 3.11+.

### ویندوز

از ریشه پروژه در CMD اجرا کنید:

```bat
run.bat
run.bat status
run.bat logs
stop.bat
```

یا در PowerShell:

```powershell
.\run.ps1
.\run.ps1 status
.\run.ps1 logs
.\stop.ps1
```

اسکریپت‌ها مسیر پروژه را مستقل از پوشه جاری تشخیص می‌دهند، محیط مجازی صحیح Windows را می‌سازند و فقط پردازش‌هایی را متوقف می‌کنند که PID و command line آن‌ها متعلق به همین پروژه باشد.

### Linux / macOS / WSL

```bash
./run.sh
./run.sh status
./run.sh logs
./stop.sh
```

هسته مشترک `scripts/project.mjs` دستورهای `start`، `stop`، `restart`، `status`، `logs` و `setup` را روی همه سیستم‌ها ارائه می‌کند. اجرای عادی background است و لاگ API و وب در `.runtime/logs` نوشته می‌شود. گزینه‌های `--install`، `--production` و `--docker` نیز قابل استفاده‌اند؛ برای نمونه:

```bash
./run.sh restart --install
./run.sh start --production
./run.sh start --docker
./run.sh stop --docker
```

معادل npm دستورهای اصلی نیز `npm run project:start`، `npm run project:stop`، `npm run project:status` و `npm run project:logs` است. اسکریپت هیچ پردازش ناشناسی را بر اساس شماره پورت kill نمی‌کند و در صورت اشغال پورت با پیام روشن متوقف می‌شود.

### اجرای دستی

```bash
npm install
python -m venv backend/.venv
```

در ویندوز:

```powershell
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
npm run dev
```

در Linux/macOS:

```bash
backend/.venv/bin/python -m pip install -r backend/requirements.txt
npm run dev
```

آدرس‌ها:

- وب: [http://localhost:3000](http://localhost:3000)
- API: [http://localhost:4000](http://localhost:4000)
- Swagger: [http://localhost:4000/docs](http://localhost:4000/docs)

## رفتار نصب تازه و ورود داده

پایگاه‌داده در Git نگهداری نمی‌شود. نصب تازه با داشبورد خالی شروع می‌شود و قبل از ورود، تمام مسیرهای پذیرنده و ادمین به صفحه ورود هدایت می‌شوند. برای ورود فایل کامل داده‌شده در کنار پروژه:

```bash
npm run seed:full
```

مسیر پیش‌فرض `../other_challenge_data.csv` است. برای مسیر دیگر:

```powershell
$env:ZARINPAL_DATASET_PATH='C:\data\other_challenge_data.csv'
npm run seed:full
```

یا فایل را از صفحه `/admin/import` بارگذاری کنید. ایمپورت ۱۰٬۰۰۰ ردیفی، checkpointدار، قابل ادامه و idempotent است. اجرای دوباره همان `(session_key, try_seq)` رکورد تکراری نمی‌سازد.

## حساب‌های ارزیابی محلی

| نقش | آدرس | نام کاربری | رمز عبور |
|---|---|---|---|
| پذیرنده | `/login` | `M145` | `merchant123` |
| ادمین | `/admin/login` | `admin` | `admin123` |

این حساب‌ها فقط برای اجرای محلی/داوری هستند و باید در استقرار واقعی با سامانه هویت سازمانی جایگزین شوند. JWT بدون توکن معتبر صادر نمی‌شود و شناسه پذیرنده همیشه از توکن خوانده می‌شود، نه query یا body کاربر.

## ماژول‌ها

- داشبورد و کارت‌های فرصت ۵ مؤلفه‌ای: رخداد، شاهد عددی، اثر مالی، اقدام و ردیابی‌پذیری
- قیف ۵ مرحله‌ای در سطح سشن و عملکرد PSP/Retry در سطح تلاش
- تحلیل زمانی شمسی، RFM مبتنی بر `payer_card_key` و بنچمارک کوهورت امن حداقل ۱۰ پذیرنده
- تراکنش‌های پذیرنده در `/transactions` با جست‌وجوی شماره پیگیری و ماسک شناسه کارت
- تمام تراکنش‌ها در `/admin/transactions` با فیلتر پذیرنده، وضعیت و PSP
- ورود جریانی CSV، کلید استریم هش‌شده و نمایش یک‌باره مقدار خام کلید
- تحلیل‌گر گفت‌وگویی Gemini با پاسخ زمینه‌محور برای فروش، مقایسه دوره‌ای، PSP و قیف، retry، RFM، benchmark، الگوی زمانی، فرصت‌ها و شماره پیگیری

## قرارداد داده و محرمانگی

- واحد ذخیره و محاسبه مبلغ، ریال است؛ تومان فقط در نمایش و با برچسب صریح ارائه می‌شود.
- `adjusted_fee` کارمزد واقعی زرین‌پال نیست و فقط با عنوان «شاخص کارمزد تعدیل‌شده» نمایش داده می‌شود.
- یک سشن (`session_key`) یک قصد خرید است؛ `try_seq` تلاش بانکی است و مبلغ سشن در جمع‌های سشن‌محور فقط یک‌بار حساب می‌شود.
- وضعیت‌های مشاهده‌شده فایل شامل `Verified`، `Failed`، `Paid` و `Reversed` برای سشن و `Verified`، `Failed`، `InBank`، `NoAttempt`، `Paid` و `Reversed` برای تلاش است.
- «ارزش سشن‌های ناموفق» تضمین بازیابی نیست. هر برآورد قابل بازیابی، فرمول و فرض خود را در کارت ردیابی اعلام می‌کند.

## تنظیم هوش مصنوعی

یا `GEMINI_API_KEY` و `AI_MODEL=gemini-3.6-flash` را در `.env`/محیط تنظیم کنید، یا پس از ورود ادمین از `/admin/settings` استفاده کنید. فایل محلی تنظیمات و کلیدها ignore شده و با مجوز محدود ذخیره می‌شود. متغیرهای محیطی بر فایل تنظیمات اولویت دارند. Gemini فقط factهای مرتبط را از یک کاتالوگ فاقد مقدار عددی انتخاب و دو متن کیفی «رخداد» و «اقدام» را با قرارداد JSON بدون رقم تولید می‌کند؛ شناسه پذیرنده، مقدار متریک و داده خام به prompt افزوده نمی‌شود. شواهد عددی، اثر مالی و ردیابی‌پذیری پس از پاسخ مدل و عیناً از موتور محاسبات وارد پاسخ می‌شوند.

موضوع سؤال در backend تشخیص داده می‌شود و ادامه مکالمه می‌تواند موضوع آخرین سؤال کاربر را حفظ کند. جست‌وجوی شماره پیگیری نیز فقط با `merchant_key` استخراج‌شده از JWT انجام می‌شود و اصلاً به LLM ارسال نمی‌شود. شناسه‌های عددی از متن مسیریابی بیرونی حذف می‌شوند. در صورت قطع Gemini همین پاسخ زمینه‌محور از facts دیتابیس ساخته می‌شود و دیگر کارت ثابتِ اولین فرصت برای همه سؤال‌ها نمایش داده نمی‌شود.

برای تست اتصال و قرارداد بدون ارسال داده پذیرنده:

```bash
GEMINI_API_KEY='...' AI_MODEL='gemini-3.6-flash' backend/.venv/bin/python scripts/test_gemini.py
GEMINI_API_KEY='...' AI_MODEL='gemini-3.6-flash' backend/.venv/bin/python scripts/smoke_ai_contract.py
backend/.venv/bin/python scripts/smoke_ai.py
backend/.venv/bin/python scripts/smoke_chat_questions.py M145
backend/.venv/bin/python scripts/smoke_chat_api.py
```

## تست و کنترل کیفیت

```bash
npm run build
npm test
backend/.venv/bin/python -m unittest -v tests/test_backend.py
backend/.venv/bin/python scripts/smoke_api.py
```

Smoke test باید فقط در حالی اجرا شود که API روی پورت ۴۰۰۰ فعال است. گزارش کامل بازبینی، یافته‌های حذف‌شده و شواهد آزمون در [docs/verification_report.md](docs/verification_report.md) ثبت شده است.

## Docker

```bash
docker compose up --build
```

داده در volume محلی نگهداری می‌شود. برای ایمپورت فایل میزبان، آن را از پنل ادمین بارگذاری کنید یا مسیر/volume مناسب را صریح mount کنید.
