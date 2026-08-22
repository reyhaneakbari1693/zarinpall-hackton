# سیستم طراحی رابط کاربری

## مبنا

رابط فعال در `src/` با Next.js App Router، Tailwind CSS، primitiveهای shadcn/ui و Lucide ساخته شده و جهت پایه سند `rtl` است. فایل `components.json` قرارداد registry و aliasهای shadcn را مشخص می‌کند؛ primitiveهای موجود در `src/components/ui` باید از همین قرارداد پیروی کنند.

## نگاشت به Google Material Design

| اصل Material | قرارداد پروژه |
|---|---|
| Surface و elevation | Cardها سطح مستقل، border قابل تشخیص و elevation با `shadow` دارند؛ dark mode کنتراست متن و سطح را حفظ می‌کند. |
| Visual hierarchy | عنوان صفحه، KPI اصلی، تحلیل و اقدام به‌ترتیب وزن و اندازه نزولی دارند. رنگ فقط همراه متن/آیکون معنی می‌دهد. |
| Interaction states | کنترل‌ها hover، focus ring، disabled و loading state دارند. اقدام اصلی با رنگ زرین‌پال و اقدام خطرناک با rose نمایش داده می‌شود. |
| Touch target | دکمه‌های اصلی، pagination و ورودی‌ها حداقل ارتفاع ۴۴ پیکسل (`h-11`) دارند. |
| Responsive behavior | موبایل تک‌ستونه و card-based، تبلت ۲ ستونه/جدول scrollable و دسکتاپ ۴ ستونه با سایدبار ثابت است. |
| Accessibility | label قابل دسترس، عنوان فارسی، وضعیت متنی کنار رنگ، focus keyboard و جدول semantic الزامی است. |

## RTL و اعداد

- متن فارسی راست‌چین است؛ شناسه‌ها، کد PSP و timestamp با `dir="ltr"` نمایش داده می‌شوند.
- عدد نمایشی با locale `fa-IR` و مبلغ با برچسب «ریال» یا «تومان» ارائه می‌شود.
- شکست خطوط در موبایل نباید باعث overflow سراسری شود؛ جدول فقط داخل container با `overflow-x-auto` مجاز است.

## حالت‌های داده

هر صفحه دقیقاً سه حالت دارد: loading، empty/error و data. empty state اجازه تولید نمونه یا fallback عددی ندارد. کارت فرصت باید پنج جزء عنوان، شاهد، اثر مالی، اقدام و ردیابی‌پذیری را از پاسخ API دریافت کند.
