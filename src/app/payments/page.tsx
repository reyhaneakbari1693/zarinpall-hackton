'use client';

import { useState, useEffect } from 'react';
import { CreditCard, ArrowDown, RefreshCw, Activity, RotateCcw } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

export default function PaymentsPage() {
  const [funnelData, setFunnelData] = useState<any[]>([]);
  const [pspData, setPspData] = useState<any[]>([]);
  const [retryData, setRetryData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPaymentsData = async () => {
    setLoading(true);
    try {
      const [fRes, pRes, rRes] = await Promise.all([
        fetch('/api/payments/funnel').then((r) => r.json()),
        fetch('/api/payments/psp').then((r) => r.json()),
        fetch('/api/payments/retry').then((r) => r.json()),
      ]);

      setFunnelData(fRes.funnel || []);
      setPspData(pRes.psp_performance || []);
      setRetryData(rRes.retry_journey || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPaymentsData();
  }, []);

  if (loading) {
    return <LoadingSpinner text="در حال بارگذاری تحلیل‌های تفصیلی پرداخت و درگاه‌ها..." />;
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-zarinpal-blue" />
            <span>تحلیل فانل پرداخت، سلامت درگاه‌ها و ریتری</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            ردیابی دقیق سشن‌ها از ایجاد تا تسویه، پایداری درگاه‌های PSP و رفتار تلاش‌های مجدد خریداران
          </p>
        </div>

        <button
          onClick={fetchPaymentsData}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
          <span>به‌روزرسانی</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Payment Funnel */}
        <Card className="flex flex-col shadow-xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Activity className="w-5 h-5 text-zarinpal-blue" />
              <span>قیف و مراحل پرداخت (Funnel Intelligence)</span>
            </h2>
            <span className="text-xs text-slate-400">مراحل تبدیل سشن</span>
          </div>

          <div className="space-y-5 flex-1 text-xs">
            {funnelData.map((stage, idx) => (
              <div key={idx} className="space-y-2">
                <div className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
                  <span>{stage.stage_name_fa}</span>
                  <span className="font-mono text-zarinpal-blue font-bold">
                    {stage.count ? Number(stage.count).toLocaleString('fa-IR') : '۰'} ({stage.conversion_rate}٪)
                  </span>
                </div>

                <div className="w-full h-7 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden p-1 flex">
                  <div
                    className="h-full bg-gradient-to-l from-zarinpal-blue to-blue-500 rounded-lg transition-all duration-500 flex items-center justify-end px-2 text-[10px] text-white font-bold"
                    style={{ width: `${Math.max(8, stage.conversion_rate)}%` }}
                  >
                    {stage.conversion_rate}٪
                  </div>
                </div>

                {idx < funnelData.length - 1 && (
                  <div className="flex justify-center text-slate-400 py-0.5">
                    <ArrowDown className="w-4 h-4 text-slate-400" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>

        {/* PSP & Retry Intelligence */}
        <div className="space-y-8">
          {/* PSP Performance */}
          <Card className="shadow-xl">
            <h2 className="text-base font-bold mb-4 text-slate-900 dark:text-slate-100">
              عملکرد تفکیکی درگاه‌ها و بانک‌ها (PSP Performance)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead className="text-[11px] text-slate-500 uppercase bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                  <tr>
                    <th className="px-3 py-2.5 rounded-r-xl">درگاه</th>
                    <th className="px-3 py-2.5">بانک صادرکننده</th>
                    <th className="px-3 py-2.5">موفق</th>
                    <th className="px-3 py-2.5">ناموفق</th>
                    <th className="px-3 py-2.5 rounded-l-xl">نرخ موفقیت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {pspData.slice(0, 5).map((psp, i) => {
                    const total = (psp.verified_attempts || 0) + (psp.failed_attempts || 0);
                    const rate = total > 0 ? (((psp.verified_attempts || 0) / total) * 100).toFixed(1) : '۰';
                    return (
                      <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-3 py-3 font-semibold text-slate-800 dark:text-slate-200">{psp.psp_code}</td>
                        <td className="px-3 py-3 text-slate-500">{psp.issuer_bank_code || 'سایر'}</td>
                        <td className="px-3 py-3 font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                          {psp.verified_attempts ? Number(psp.verified_attempts).toLocaleString('fa-IR') : '۰'}
                        </td>
                        <td className="px-3 py-3 font-mono text-rose-500 font-bold">
                          {psp.failed_attempts ? Number(psp.failed_attempts).toLocaleString('fa-IR') : '۰'}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              parseFloat(rate) >= 80
                                ? 'bg-emerald-500/10 text-emerald-500'
                                : 'bg-rose-500/10 text-rose-500'
                            }`}
                          >
                            {rate}٪
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Retry Intelligence */}
          <Card className="shadow-xl">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-zarinpal-gold" />
                <span>هوشمندی تلاش‌های مجدد (Retry Intelligence)</span>
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
              نرخ بازیابی سشن‌ها به ازای تلاش‌های متوالی مشتری در شبکه پرداخت:
            </p>

            <div className="grid grid-cols-3 gap-3">
              {retryData.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-center space-y-1"
                >
                  <span className="text-[11px] text-slate-500 font-medium">تلاش شماره {item.try_seq}</span>
                  <div className="text-base font-extrabold text-zarinpal-blue font-mono">
                    {item.success_rate}%
                  </div>
                  <div className="text-[10px] text-slate-400">
                    ریکاوری تجمیعی: {item.cumulative_recovery_rate}%
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
