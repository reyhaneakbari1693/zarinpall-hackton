'use client';

import { useState, useEffect, useRef } from 'react';
import { UploadCloud, FileSpreadsheet, Activity, Database, CheckCircle2, ShieldAlert, Loader2, AlertCircle, Play, Key, Plus, Copy, Check } from 'lucide-react';
import { Card } from '../../../components/ui/Card';

export default function AdminImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [statusData, setStatusData] = useState<any>(null);

  // Ingestion Keys State
  const [keys, setKeys] = useState<any[]>([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeIngestionKey, setActiveIngestionKey] = useState('zp_stream_live_99a8182b8120');

  // Streaming JSON State matching real database schema
  const [streamJson, setStreamJson] = useState(`[
  {
    "session_key": "sess_88192a01",
    "try_seq": 1,
    "terminal_key": "T318",
    "merchant_key": "M145",
    "category_id": "48160002",
    "category_title": "ارائه دهنده خدمات اینترنت",
    "amount": 2500000,
    "adjusted_fee": 5000,
    "session_status": "Verified",
    "try_status": "Verified",
    "psp_code": "PSP-01",
    "issuer_bank_code": "بانک ملت",
    "created_at": "2026-08-20 12:30:00"
  }
]`);
  const [streamResult, setStreamResult] = useState<any>(null);
  const [streamLoading, setStreamLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch Ingestion Keys
  const fetchKeys = async () => {
    try {
      const res = await fetch('/api/admin/import/keys');
      if (res.ok) {
        const data = await res.json();
        setKeys(data);
        if (data.length > 0 && !activeIngestionKey) {
          setActiveIngestionKey(data[0].key);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Poll Ingestion Status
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
    fetchKeys();
    fetchStatus();
    const interval = setInterval(fetchStatus, 1500);
    return () => clearInterval(interval);
  }, []);

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    try {
      const res = await fetch('/api/admin/import/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newKeyName.trim() }),
      });
      if (res.ok) {
        setNewKeyName('');
        fetchKeys();
      }
    } catch (e) {
      alert('خطا در ساخت کلید');
    }
  };

  const handleCopyKey = (keyStr: string) => {
    navigator.clipboard.writeText(keyStr);
    setCopiedKey(keyStr);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setUploadError(null);
      setUploadProgress(0);
    }
  };

  // Upload using XMLHttpRequest with accurate upload progress events
  const handleUploadSubmit = () => {
    if (!file) return;
    setIsUploading(true);
    setUploadError(null);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/import/upload', true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        setUploadProgress(percent);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        setUploadProgress(100);
        fetchStatus();
      } else {
        try {
          const errData = JSON.parse(xhr.responseText);
          setUploadError(errData.detail || 'خطا در بارگذاری فایل');
        } catch {
          setUploadError(`خطای سرور (${xhr.status})`);
        }
        setIsUploading(false);
      }
    };

    xhr.onerror = () => {
      setUploadError('عدم برقراری ارتباط با سرور آپلود. لطفاً از اتصال اینترنت یا سرور بکند اطمینان حاصل نمایید.');
      setIsUploading(false);
    };

    xhr.send(formData);
  };

  // Streaming Submission
  const handleStreamSubmit = async () => {
    setStreamLoading(true);
    setStreamResult(null);
    try {
      const records = JSON.parse(streamJson);
      const res = await fetch('/api/admin/import/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Ingestion-Key': activeIngestionKey,
        },
        body: JSON.stringify({ records, source: 'admin_console' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStreamResult({ error: data.detail || 'خطا در ثبت استریم' });
      } else {
        setStreamResult(data);
      }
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
          موتور پروداکشن تزریق بچ‌های تراکنش و سشن‌های پرداخت به پایگاه داده. مجهز به اعتبارسنجی ساختار داده‌ها، آپلود دسته‌ای (Chunking)، ثبت ناهمگام در پس‌زمینه و کلیدهای امنیتی استریم.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Real File Upload Area with Real Upload Progress Bar */}
        <Card className="shadow-xl space-y-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <FileSpreadsheet className="w-5 h-5 text-zarinpal-gold" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">بارگذاری فایل کلان‌داده (CSV Chunk Upload)</h2>
            </div>
            
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              فایل CSV حاوی ستون‌های استاندارد <code className="font-mono text-zarinpal-blue">session_key, terminal_key, merchant_key, category_id, category_title, amount, session_status, created_at</code> را انتخاب نمایید:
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
                  {file ? `${(file.size / 1024 / 1024).toFixed(2)} مگابایت` : 'پشتیبانی از فایل‌های سنگین تا حجم ۵۰۰ مگابایت'}
                </p>
              </div>
            </div>

            {uploadError && (
              <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}
          </div>

          {/* Progress / Status Area */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            {/* Real Upload Transfer Progress */}
            {uploadProgress > 0 && (
              <div className="p-3.5 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/30 space-y-1.5 text-xs">
                <div className="flex justify-between font-bold text-slate-700 dark:text-slate-300">
                  <span>پیشرفت آپلود فایل به سرور:</span>
                  <span className="font-mono text-zarinpal-blue">{uploadProgress}%</span>
                </div>
                <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-zarinpal-blue transition-all duration-200 rounded-full"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Backend Ingestion & Checkpoint Progress */}
            {statusData && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                <div className="flex justify-between font-bold text-slate-700 dark:text-slate-300">
                  <span>وضعیت موتور پردازش: {statusData.status === 'processing' ? 'در حال تزریق دسته‌ها به دیتابیس' : statusData.status === 'completed' ? 'تکمیل شد' : 'آماده'}</span>
                  <span className="font-mono text-emerald-500">{statusData.progress_pct}%</span>
                </div>

                <div className="h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-zarinpal-blue to-emerald-500 transition-all duration-300 rounded-full"
                    style={{ width: `${statusData.progress_pct}%` }}
                  />
                </div>

                <div className="flex justify-between text-[11px] text-slate-400 font-mono pt-1">
                  <span>سطرهای تزریق‌شده: {statusData.processed_rows ? Number(statusData.processed_rows).toLocaleString('fa-IR') : '۰'} / {statusData.total_rows ? Number(statusData.total_rows).toLocaleString('fa-IR') : '۰'}</span>
                  <span>زمان پردازش: {statusData.elapsed_seconds || 0} ثانیه</span>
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
                  <span>در حال پردازش و استریم به دیتابیس...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>شروع فرآیند آپلود و تزریق داده‌ها</span>
                </>
              )}
            </button>
          </div>
        </Card>

        {/* Real API Ingestion Streaming Area with Token Security */}
        <div className="space-y-6">
          <Card className="shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">تزریق زنده استریم (Streaming API)</h2>
              </div>
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 rounded-full bg-emerald-500/10">
                امنیت با کلید اختصاصی
              </span>
            </div>
            
            <p className="text-xs text-slate-500 leading-relaxed">
              ارسال مستقیم رکوردهای JSON از درگاه‌های پرداخت با ارسال هدر <code className="font-mono text-emerald-500">X-Ingestion-Key</code> به اندپوینت <code className="font-mono text-zarinpal-blue">POST /api/admin/import/stream</code>:
            </p>

            {/* Active Ingestion Key Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">کلید دسترسی فعال جهت تست:</label>
              <select
                value={activeIngestionKey}
                onChange={(e) => setActiveIngestionKey(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono outline-none"
              >
                {keys.map((k) => (
                  <option key={k.key} value={k.key}>{k.name} ({k.key})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">بدنه درخواست (JSON Schema مطابق دیتابیس):</label>
              <textarea
                value={streamJson}
                onChange={(e) => setStreamJson(e.target.value)}
                rows={8}
                className="w-full p-3 rounded-2xl bg-slate-900 text-emerald-400 font-mono text-xs outline-none focus:ring-2 focus:ring-emerald-500 text-left"
                dir="ltr"
              />
            </div>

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
                <span>ارسال بچ استریم و ثبت آنی در پایگاه داده</span>
              )}
            </button>
          </Card>

          {/* Ingestion Key Management Section */}
          <Card className="shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Key className="w-4 h-4 text-zarinpal-gold" />
                <span>مدیریت کلیدهای امنیتی استریمینگ (Ingestion API Keys)</span>
              </h3>
            </div>

            {/* Create Key Form */}
            <form onSubmit={handleCreateKey} className="flex gap-2">
              <input
                type="text"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="عنوان سرویس متصل (مثلاً سرور تسویه شاپرک)..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none"
              />
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zarinpal-blue text-white text-xs font-bold hover:bg-blue-600 transition"
              >
                <Plus className="w-4 h-4" />
                <span>ساخت کلید</span>
              </button>
            </form>

            {/* Keys List */}
            <div className="space-y-2 text-xs">
              {keys.map((k) => (
                <div key={k.key} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-200 block">{k.name}</span>
                    <span className="font-mono text-slate-400 text-[11px]">{k.key}</span>
                  </div>
                  <button
                    onClick={() => handleCopyKey(k.key)}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 transition"
                    title="کپی کلید"
                  >
                    {copiedKey === k.key ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>

      </div>
    </div>
  );
}
