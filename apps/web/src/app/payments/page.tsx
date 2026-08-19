'use client';

import { useState, useEffect } from 'react';
import { CreditCard, AlertCircle, RefreshCcw, Layers } from 'lucide-react';
import { FunnelStage, RetryIntelligenceData, formatIRR } from '@shared/types';

export default function PaymentsPage() {
  const [funnel, setFunnel] = useState<FunnelStage[]>([]);
  const [pspPerformance, setPspPerformance] = useState<any[]>([]);
  const [retryJourney, setRetryJourney] = useState<RetryIntelligenceData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/payments/funnel').then((r) => r.json()),
      fetch('/api/payments/psp').then((r) => r.json()),
      fetch('/api/payments/retry').then((r) => r.json()),
    ])
      .then(([funnelRes, pspRes, retryRes]) => {
        setFunnel(funnelRes.funnel || []);
        setPspPerformance(pspRes.psp_performance || []);
        setRetryJourney(retryRes.retry_journey || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-12 text-center text-slate-400 animate-pulse">در حال تحلیل لایه‌های درگاه و شبکه شتاب...</div>;
  }

  return (
    <div className="space-y-10 animate-fadeIn">
      {/* Header */}
      <div className="border-b border-slate-800 pb-5">
        <h1 className="text-2xl font-extrabold text-slate-100 flex items-center gap-3">
          <CreditCard className="w-6 h-6 text-blue-500" />
          <span>تحلیل فانل پرداخت، درگاه‌ها و تلاش‌های مجدد</span>
        </h1>
        <p className="text-slate-400 text-xs mt-1">
          شناسایی گلوگاه‌های انصراف خریدار، سلامت فنی درگاه‌ها و تحلیل ریکاوری تلاش‌های بعدی
        </p>
      </div>

      {/* 1. PAYMENT FUNNEL STAGES */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-6">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-blue-400" />
          <h2 className="font-bold text-slate-100 text-base">فانل چند مرحله‌ای ریزش پرداخت (Payment Funnel)</h2>
        </div>

        <div className="space-y-4">
          {funnel.map((stage, idx) => (
            <div key={stage.stage} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="text-slate-200">
                  مرحله {idx + 1}: <strong>{stage.stage_name_fa}</strong>
                </span>
                <div className="flex items-center gap-4 text-slate-400">
                  <span>تعداد: <strong className="text-slate-100">{stage.count.toLocaleString('fa-IR')}</strong></span>
                  <span>نرخ تبدیل: <strong className="text-emerald-400">{stage.conversion_rate}٪</strong></span>
                  {stage.dropoff_rate > 0 && (
                    <span className="text-rose-400">ریزش: {stage.dropoff_rate}٪</span>
                  )}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden border border-slate-800 flex">
                <div
                  className="bg-gradient-to-r from-blue-600 to-emerald-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(5, stage.conversion_rate)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. PSP PERFORMANCE & BANK FAILURE TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-400" />
            <h2 className="font-bold text-slate-100 text-base">عملکرد فنی درگاه‌های پرداخت (PSP Health & Latency)</h2>
          </div>
          <span className="text-xs text-slate-400">تفکیک بر اساس درگاه و بانک صادرکننده</span>
        </div>

        <div className="border border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950 text-slate-400 font-medium border-b border-slate-800">
              <tr>
                <th className="p-3">درگاه (PSP)</th>
                <th className="p-3">بانک صادرکننده</th>
                <th className="p-3">کل تلاش‌ها</th>
                <th className="p-3">تلاش‌های موفق</th>
                <th className="p-3">نرخ موفقیت (٪)</th>
                <th className="p-3">زمان پاسخ (ms)</th>
                <th className="p-3">مبلغ ناموفق (ریال)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {pspPerformance.map((row, idx) => {
                const totalAtt = row.total_attempts || 1;
                const verifiedAtt = row.verified_attempts || 0;
                const succRate = parseFloat(((verifiedAtt / totalAtt) * 100).toFixed(1));

                return (
                  <tr key={idx} className="hover:bg-slate-800/40 text-slate-300">
                    <td className="p-3 font-semibold text-blue-400">{row.psp_code}</td>
                    <td className="p-3">{row.issuer_bank_code || 'سایر بانک‌ها'}</td>
                    <td className="p-3 font-mono">{row.total_attempts}</td>
                    <td className="p-3 font-mono text-emerald-400">{row.verified_attempts}</td>
                    <td className="p-3 font-bold">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] ${
                          succRate >= 85
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-rose-500/10 text-rose-400'
                        }`}
                      >
                        {succRate}٪
                      </span>
                    </td>
                    <td className="p-3 font-mono text-amber-300">{Math.round(row.avg_init_time_ms || 0)} ms</td>
                    <td className="p-3 font-medium text-rose-400">
                      {row.total_failed_amount_irr ? formatIRR(row.total_failed_amount_irr) : '۰ ریال'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. RETRY JOURNEY INTELLIGENCE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center gap-2">
          <RefreshCcw className="w-5 h-5 text-yellow-500" />
          <h2 className="font-bold text-slate-100 text-base">تحلیل هوشمند زنجیره تلاش‌های مجدد (Smart Retry Journey)</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {retryJourney.map((step) => (
            <div key={step.try_seq} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-yellow-500">تلاش شماره {step.try_seq} (try_seq={step.try_seq})</span>
                <span className="text-slate-400">بهترین درگاه: {step.best_psp}</span>
              </div>
              <div className="text-xl font-extrabold text-slate-100">{step.success_rate}٪ موفقیت</div>
              <div className="text-xs text-slate-400">
                نرخ ریکاوری تجمعی: <strong className="text-emerald-400">{step.cumulative_recovery_rate}٪</strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
