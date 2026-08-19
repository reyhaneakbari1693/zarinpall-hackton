'use client';

import { useState, useEffect } from 'react';
import { Database, Play, Zap } from 'lucide-react';
import { IngestJobStatus } from '@shared/types';

export default function DataManagerPage() {
  const [jobStatus, setJobStatus] = useState<IngestJobStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentJobId, setCurrentJobId] = useState<string>('sample_test_job');

  const pollStatus = (jobId: string) => {
    fetch(`/api/ingest/status?job_id=${jobId}`)
      .then((res) => res.json())
      .then((data) => {
        setJobStatus(data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    pollStatus(currentJobId);
    const interval = setInterval(() => pollStatus(currentJobId), 2000);
    return () => clearInterval(interval);
  }, [currentJobId]);

  const triggerIngest = async (type: 'sample' | 'full') => {
    setLoading(true);
    try {
      const res = await fetch('/api/ingest/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file_type: type }),
      });
      const data = await res.json();
      if (data.job_id) {
        setCurrentJobId(data.job_id);
      }
    } catch {
      alert('خطا در شروع بارگذاری فایل.');
    } finally {
      setLoading(false);
    }
  };

  const progressPct =
    jobStatus && jobStatus.total_lines > 0
      ? Math.min(100, Math.round((jobStatus.processed_count / jobStatus.total_lines) * 100))
      : 0;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="border-b border-slate-800 pb-5">
        <h1 className="text-2xl font-extrabold text-slate-100 flex items-center gap-3">
          <Database className="w-6 h-6 text-emerald-500" />
          <span>مدیریت بارگذاری داده و خط لوله پایدار (Resumable ETL Engine)</span>
        </h1>
        <p className="text-slate-400 text-xs mt-1">
          بارگذاری ناهمگام فایل‌های سنگین تراکنش‌ها با تکه‌بندی ۱۰,۰۰۰ سطری، ذخیره Checkpoint و پایداری کامل در برابر قطعی
        </p>
      </div>

      {/* 1-Click Fast Seeding Box for Challenge Judges */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 to-blue-950/40 border border-blue-500/30 space-y-4">
        <div className="flex items-center gap-2 text-blue-400 font-bold text-base">
          <Zap className="w-5 h-5" />
          <h2>ویژه داوران چالش: بارگذاری آنی داده نمونه (Quick Demo Seed)</h2>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          جهت بررسی سریع تمام ۵ کارت فرصت، داشبورد، فانل، RFM و دستیار AI در کمتر از ۵ ثانیه بدون انتظار برای فایل ۵۰۰ مگابایتی:
        </p>
        <button
          onClick={() => triggerIngest('sample')}
          disabled={loading}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-lg shadow-blue-600/20 transition disabled:opacity-50"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>بارگذاری سریع فایل sample_transactions.csv (۱,۰۰۰ سطر)</span>
        </button>
      </div>

      {/* Full Dataset Pipeline Control */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-slate-100 text-base">بارگذاری کلان‌داده اصلی (Full Challenge Dataset)</h3>
            <p className="text-xs text-slate-400 mt-1">
              فایل اصلی <code className="bg-slate-800 px-1.5 py-0.5 rounded text-yellow-400">other_challenge_data.csv</code> (۲.۲۱ میلیون سطر | ~۵۰۰ مگابایت)
            </p>
          </div>

          <button
            onClick={() => triggerIngest('full')}
            disabled={loading || jobStatus?.status === 'RUNNING'}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-700 transition disabled:opacity-50"
          >
            <Play className="w-4 h-4 fill-current text-emerald-400" />
            <span>شروع یا ادامه پردازش چانک‌ها (Resumable Ingest)</span>
          </button>
        </div>

        {/* Live Progress Bar */}
        {jobStatus && (
          <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold">
              <div className="flex items-center gap-2">
                <span className="text-slate-300">وضعیت عملیات:</span>
                <span
                  className={`px-2 py-0.5 rounded ${
                    jobStatus.status === 'COMPLETED'
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : jobStatus.status === 'RUNNING'
                      ? 'bg-yellow-500/10 text-yellow-400 animate-pulse'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {jobStatus.status}
                </span>
              </div>
              <span className="text-slate-400 font-mono">{progressPct}٪ تکمیل شده</span>
            </div>

            {/* Bar */}
            <div className="w-full bg-slate-900 h-3 rounded-full overflow-hidden border border-slate-800">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs text-slate-400 pt-2 border-t border-slate-900">
              <div>
                سطور پردازش شده: <strong className="text-slate-100">{jobStatus.processed_count.toLocaleString('fa-IR')}</strong>
              </div>
              <div>
                کل سطور: <strong className="text-slate-100">{jobStatus.total_lines.toLocaleString('fa-IR')}</strong>
              </div>
              <div>
                سرعت: <strong className="text-emerald-400">{jobStatus.speed_rows_per_sec} سطر/ثانیه</strong>
              </div>
              <div>
                زمان باقی‌مانده: <strong className="text-amber-300">{jobStatus.estimated_remaining_sec} ثانیه</strong>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
