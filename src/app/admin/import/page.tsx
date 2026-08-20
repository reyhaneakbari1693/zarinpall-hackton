'use client';

import { useState } from 'react';
import { UploadCloud, FileSpreadsheet, Activity, Database, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Card } from '../../../components/ui/Card';

export default function AdminImportPage() {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const simulateUpload = () => {
    setIsUploading(true);
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => setIsUploading(false), 500);
          return 100;
        }
        return prev + 10;
      });
    }, 400);
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Database className="w-6 h-6 text-zarinpal-blue" />
          <span>مدیریت و بارگذاری کلان‌داده‌ها (Data Import)</span>
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          وارد کردن داده‌های خام تراکنش‌ها، پذیرندگان و کاتالوگ درگاه‌ها به موتور پردازش. داده‌ها پیش از تزریق به دیتابیس توسط مدل‌های اعتبارسنجی بررسی می‌شوند.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* File Upload Area */}
        <Card className="shadow-xl space-y-6 border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex flex-col items-center justify-center p-12 text-center">
          <div className="w-20 h-20 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-zarinpal-blue mb-2">
            <UploadCloud className="w-10 h-10" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">بارگذاری فایل اکسل / CSV</h3>
            <p className="text-sm text-slate-500 mb-6">حداکثر حجم مجاز: ۵۰۰ مگابایت</p>
          </div>

          {!isUploading && progress === 0 ? (
            <button
              onClick={simulateUpload}
              className="px-6 py-3 rounded-xl bg-zarinpal-blue text-white font-bold text-sm shadow-lg shadow-blue-500/20 hover:scale-105 transition-transform"
            >
              انتخاب و آپلود فایل
            </button>
          ) : (
            <div className="w-full max-w-xs space-y-2">
              <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                <span>{progress === 100 ? 'تکمیل شد' : 'در حال بارگذاری و تزریق...'}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-zarinpal-blue transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </Card>

        {/* API Settings Area */}
        <div className="space-y-6">
          <Card className="shadow-xl space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <Activity className="w-6 h-6 text-emerald-500" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">اتصال زنده (API Ingestion)</h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
              شما می‌توانید با استفاده از API زیر داده‌های جدید را به صورت استریمینگ وارد موتور پردازشی کنید.
            </p>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto" dir="ltr">
              <code className="text-sm text-emerald-400 font-mono">
                POST /api/ingest/stream<br/>
                Authorization: Bearer ADMIN_TOKEN<br/>
                Content-Type: application/json
              </code>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-amber-500 bg-amber-500/10 px-3 py-2 rounded-lg">
              <ShieldAlert className="w-4 h-4" />
              <span>فقط توکن‌های سطح SuperAdmin مجاز هستند.</span>
            </div>
          </Card>

          <Card className="shadow-xl bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <h4 className="font-bold text-emerald-800 dark:text-emerald-300 text-sm mb-1">مکانیزم Resumable ETL</h4>
                <p className="text-xs text-emerald-700 dark:text-emerald-400/80 leading-relaxed">
                  سیستم ورود داده مجهز به چک‌پوینت (Checkpoint) است. در صورت قطعی اینترنت هنگام آپلود فایل‌های حجیم، فرآیند تزریق از آخرین سطر متوقف‌شده ادامه می‌یابد (Idempotent).
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
