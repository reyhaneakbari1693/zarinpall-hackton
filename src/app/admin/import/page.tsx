'use client';

import { useState, useEffect, useRef } from 'react';
import { UploadCloud, FileSpreadsheet, Activity, Database, CheckCircle2, ShieldAlert, Loader2, AlertCircle, Play } from 'lucide-react';
import { Card } from '../../../components/ui/Card';

export default function AdminImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [statusData, setStatusData] = useState<any>(null);
  const [streamJson, setStreamJson] = useState(`[
  {
    "merchant_key": "M145",
    "terminal_key": "T318",
    "amount": 2500000,
    "session_status": "Verified",
    "psp_code": "PSP-01"
  }
]`);
  const [streamResult, setStreamResult] = useState<any>(null);
  const [streamLoading, setStreamLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Poll status from real backend
  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/admin/import/status');
      if (res.ok) {
        const data = await res.json();
        setStatusData(data);
        if (data.status === 'processing') {
          setIsUploading(true);
        } else if (data.status === 'completed' || data.status === 'failed') {
          setIsUploading(false);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 1500);
    return () => clearInterval(interval);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUploadSubmit = async () => {
    if (!file) return;
    setIsUploading(true);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/admin/import/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.detail || 'خطا در بارگذاری فایل');
        setIsUploading(false);
      } else {
        fetchStatus();
      }
    } catch (e) {
      alert('خطا در برقراری ارتباط با سرور');
      setIsUploading(false);
    }
  };

  const handleStreamSubmit = async () => {
    setStreamLoading(true);
    setStreamResult(null);
    try {
      const records = JSON.parse(streamJson);
      const res = await fetch('/api/admin/import/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records, source: 'admin_console' }),
      });
      const data = await res.json();
      setStreamResult(data);
    } catch (e: any) {
      setStreamResult({ error: e.message || 'ساختار JSON ارسالی معتبر نیست.' });
    } finally {
      setStreamLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-vazirmatn">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Database className="w-6 h-6 text-zarinpal-blue" />
          <span>مدیریت و بارگذاری کلان‌داده‌ها (Data Ingestion & Import Engine)</span>
        </h1>
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 max-w-3xl">
          موتور پروداکشن تزریق بچ‌های تراکنش و سشن‌های پرداخت به پایگاه داده. مجهز به پردازش دسته‌ای (Chunking)، ثبت ناهمگام در پس‌زمینه و چک‌پوینت‌های مقیاس‌پذیر.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Real File Upload Area */}
        <Card className="shadow-xl space-y-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <FileSpreadsheet className="w-5 h-5 text-zarinpal-gold" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">بارگذاری فایل کلان‌داده (CSV Upload)</h2>
            </div>
            
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              فایل حاوی ستون‌های <code className="font-mono text-zarinpal-blue">session_key, try_seq, amount, psp_code, try_status</code> را انتخاب کنید تا به صورت دسته‌های ۵۰۰ تایی به دیتابیس تزریق شوند.
            </p>

            {/* Upload Box */}
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-zarinpal-blue rounded-3xl p-8 text-center cursor-pointer bg-slate-50/50 dark:bg-slate-800/30 transition-all flex flex-col items-center justify-center space-y-3"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-zarinpal-blue shadow-md">
                <UploadCloud className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {file ? file.name : 'انتخاب فایل CSV از سیستم'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {file ? `${(file.size / 1024 / 1024).toFixed(2)} مگابایت` : 'فرمت پشتیبانی‌شده: CSV با انکودینگ UTF-8'}
                </p>
              </div>
            </div>
          </div>

          {/* Progress / Status Area */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            {statusData && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                <div className="flex justify-between font-bold text-slate-700 dark:text-slate-300">
                  <span>وضعیت موتور: {statusData.status === 'processing' ? 'در حال پردازش دسته‌ای' : statusData.status === 'completed' ? 'تکمیل شد' : 'آماده'}</span>
                  <span className="font-mono text-zarinpal-blue">{statusData.progress_pct}%</span>
                </div>

                <div className="h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-zarinpal-blue to-emerald-500 transition-all duration-300 rounded-full"
                    style={{ width: `${statusData.progress_pct}%` }}
                  />
                </div>

                <div className="flex justify-between text-[11px] text-slate-400 font-mono pt-1">
                  <span>سطرهای پردازش‌شده: {statusData.processed_rows ? Number(statusData.processed_rows).toLocaleString('fa-IR') : '۰'} / {statusData.total_rows ? Number(statusData.total_rows).toLocaleString('fa-IR') : '۰'}</span>
                  <span>زمان سپری‌شده: {statusData.elapsed_seconds || 0} ثانیه</span>
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium pt-1">
                  {statusData.message}
                </p>
              </div>
            )}

            <button
              onClick={handleUploadSubmit}
              disabled={!file || isUploading}
              className="w-full py-3 rounded-2xl bg-zarinpal-blue hover:bg-blue-600 text-white text-xs font-bold shadow-lg shadow-blue-500/25 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>در حال تزریق دسته‌ها به دیتابیس...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>شروع فرآیند تزریق کلان‌داده</span>
                </>
              )}
            </button>
          </div>
        </Card>

        {/* Real API Ingestion Streaming Area */}
        <Card className="shadow-xl space-y-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Activity className="w-5 h-5 text-emerald-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">تزریق زنده استریم (Streaming API Ingestion)</h2>
            </div>
            
            <p className="text-xs text-slate-500 leading-relaxed mb-4">
              ارسال مستقیم رکوردهای JSON از درگاه‌ها یا سرویس‌های بالادستی به اندپوینت <code className="font-mono text-emerald-500">POST /api/admin/import/stream</code>:
            </p>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">بدنه درخواست (JSON Records):</label>
              <textarea
                value={streamJson}
                onChange={(e) => setStreamJson(e.target.value)}
                rows={7}
                className="w-full p-3 rounded-2xl bg-slate-900 text-emerald-400 font-mono text-xs outline-none focus:ring-2 focus:ring-emerald-500 text-left"
                dir="ltr"
              />
            </div>
          </div>

          <div className="space-y-3">
            {streamResult && (
              <div className={`p-3.5 rounded-2xl text-xs font-mono text-left ${
                streamResult.error ? 'bg-rose-500/10 border border-rose-500/20 text-rose-500' : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
              }`} dir="ltr">
                {JSON.stringify(streamResult, null, 2)}
              </div>
            )}

            <button
              onClick={handleStreamSubmit}
              disabled={streamLoading}
              className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-emerald-500/30 text-xs font-bold transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {streamLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
              ) : (
                <span>ارسال بچ تستی و ثبت آنی</span>
              )}
            </button>

            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-2 text-[11px] text-amber-700 dark:text-amber-400 font-semibold">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>تمام تراکنش‌های ورودی بلافاصله در ماتریس سلامت و نمودارهای داشبورد محاسبه می‌شوند.</span>
            </div>
          </div>
        </Card>

      </div>
    </div>
  );
}
