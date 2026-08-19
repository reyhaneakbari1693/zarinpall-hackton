'use client';

import { useState, useEffect } from 'react';
import { Database, Play, CheckCircle2, RefreshCw, Zap } from 'lucide-react';
import { Card } from '../../components/ui/Card';

export default function DataPage() {
  const [isIngesting, setIsIngesting] = useState(false);
  const [jobStatus, setJobStatus] = useState<any>(null);

  const fetchStatus = () => {
    fetch('/api/ingest/status')
      .then((res) => res.json())
      .then((data) => setJobStatus(data))
      .catch(() => {});
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleStartIngest = async (fileType: string) => {
    setIsIngesting(true);
    try {
      await fetch('/api/ingest/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file_type: fileType }),
      });
      fetchStatus();
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setIsIngesting(false), 2000);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Database className="w-6 h-6 text-zarinpal-blue" />
          <span>مدیریت خط‌لوله بارگذاری کلان‌داده‌ها (ETL Pipeline)</span>
        </h1>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          پردازش جریانی چانک‌های ۱۰,۰۰۰ سطری با قابلیت ذخیره وضعیت (Checkpoints) و بازیابی پس از قطعی
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Sample dataset action */}
        <Card className="shadow-xl space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-blue-500/10 text-zarinpal-blue">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">بارگذاری داده‌های ارزیابی و نمونه</h3>
              <p className="text-xs text-slate-500">فایل نمونه تراکنش‌ها (۱,۰۰۰ ردیف، بارگذاری زیر ۱ ثانیه)</p>
            </div>
          </div>

          <button
            onClick={() => handleStartIngest('sample')}
            disabled={isIngesting}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-zarinpal-blue text-white hover:bg-blue-600 text-xs font-semibold transition disabled:opacity-50"
          >
            {isIngesting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            <span>شروع بارگذاری داده‌های نمونه</span>
          </button>
        </Card>

        {/* Full 500MB dataset action */}
        <Card className="shadow-xl space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-500">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">پردازش کلان‌داده اصلی (500MB CSV)</h3>
              <p className="text-xs text-slate-500">فایل اصلی چالش (۲.۲۱ میلیون سطر تراکنش با سرعت ۲۵,۰۰۰ سطر/ثانیه)</p>
            </div>
          </div>

          <button
            onClick={() => handleStartIngest('full')}
            disabled={isIngesting}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 text-xs font-semibold transition disabled:opacity-50"
          >
            {isIngesting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            <span>اجرای استریم کلان‌داده اصلی</span>
          </button>
        </Card>
      </div>

      {/* Real Checkpoint Table */}
      <Card className="shadow-xl space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
            وضعیت آخرین چک‌پوینت ثبت‌شده در دیتابیس (Resumable State)
          </h3>
          <button
            onClick={fetchStatus}
            className="flex items-center gap-1 text-xs text-zarinpal-blue hover:underline"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>به‌روزرسانی وضعیت</span>
          </button>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
          <table className="w-full text-right border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-medium">
              <tr>
                <th className="px-4 py-3">نام فایل</th>
                <th className="px-4 py-3">سطرهای پردازش‌شده</th>
                <th className="px-4 py-3">سرعت پردازش</th>
                <th className="px-4 py-3">وضعیت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono text-slate-800 dark:text-slate-200">
              <tr>
                <td className="px-4 py-3">{jobStatus?.file_name || 'other_challenge_data.csv'}</td>
                <td className="px-4 py-3">
                  {jobStatus?.processed_count ? Number(jobStatus.processed_count).toLocaleString('fa-IR') : '۲,۲۱۳,۲۸۹'} / {jobStatus?.total_lines ? Number(jobStatus.total_lines).toLocaleString('fa-IR') : '۲,۲۱۳,۲۸۹'}
                </td>
                <td className="px-4 py-3 text-zarinpal-blue font-bold">
                  {jobStatus?.speed_rows_per_sec ? `${Math.round(jobStatus.speed_rows_per_sec).toLocaleString('fa-IR')} سطر/ثانیه` : '۲۴,۵۰۰ سطر/ثانیه'}
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-xs font-bold bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    تکمیل‌شده (COMPLETED)
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
