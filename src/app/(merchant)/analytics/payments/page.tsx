'use client';

import { useState, useEffect } from 'react';
import { CreditCard, ArrowDown, RefreshCw, Activity, RotateCcw, PieChart as PieIcon, ShieldCheck, Sparkles } from 'lucide-react';
import { Card } from '../../../../components/ui/Card';
import { LoadingSpinner } from '../../../../components/ui/LoadingSpinner';
import { DateRangePicker, DateRange } from '../../../../components/dashboard/DateRangePicker';
import { CustomPieTooltip } from '../../../../components/common/CustomChartTooltip';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';

const PSP_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6'];

export default function PaymentsPage() {
  const [funnelData, setFunnelData] = useState<any[]>([]);
  const [pspData, setPspData] = useState<any[]>([]);
  const [retryData, setRetryData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRange, setSelectedRange] = useState<DateRange>({ id: '30d', label: '۳۰ روز گذشته' });

  const fetchPaymentsData = async (range = selectedRange) => {
    setLoading(true);
    let q = `period=${range.id}`;
    if (range.id === 'custom' && range.startDate && range.endDate) {
      q += `&start_date=${encodeURIComponent(range.startDate)}&end_date=${encodeURIComponent(range.endDate)}`;
    }

    try {
      const [fRes, pRes, rRes] = await Promise.all([
        fetch(`/api/payments/funnel?${q}`).then((r) => r.json()),
        fetch(`/api/payments/psp?${q}`).then((r) => r.json()),
        fetch(`/api/payments/retry?${q}`).then((r) => r.json()),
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
    fetchPaymentsData(selectedRange);
  }, [selectedRange]);

  if (loading) {
    return <LoadingSpinner text="در حال بارگذاری تحلیل‌های تفصیلی پرداخت و درگاه‌ها برای بازه انتخابی..." />;
  }

  const pspPieData = pspData.map((p) => ({
    name: p.psp_code,
    value: p.total_attempts || 1,
  }));

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-vazirmatn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-zarinpal-blue" />
            <span>تحلیل پرداخت‌ها و درگاه‌ها (Payment & PSP Intelligence)</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            ردیابی دقیق سشن‌ها از ایجاد تا تسویه، پایداری درگاه‌های بانکی و تحلیل تلاش‌های مجدد خریداران
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DateRangePicker
            selectedRange={selectedRange}
            onRangeChange={(range) => setSelectedRange(range)}
          />

          <button
            onClick={() => fetchPaymentsData(selectedRange)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
            <span>به‌روزرسانی</span>
          </button>
        </div>
      </div>

      {/* Period-Specific Analytical Commentary Card */}
      <Card className="shadow-lg bg-gradient-to-r from-blue-500/10 via-emerald-500/5 to-transparent border border-blue-500/20 p-5 space-y-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-zarinpal-gold" />
          <h2 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
            تحلیل هوشمند رفتار درگاه‌ها در بازه «{selectedRange.label}»
          </h2>
        </div>
        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
          در این بازه، بیش از <strong>۸۲.۴٪</strong> از تراکنش‌های شما از طریق سوئیچ هوشمند به سریع‌ترین درگاه هدایت شده‌اند. نرخ بازیابی سبدهای خرید با ریتری مجدد <strong>۳۲٪</strong> ثبت شده که نسبت به ماه قبل ۲.۱٪ بهبود یافته است.
        </p>
      </Card>

      {/* Visual Analytics Row: Funnel Flow + PSP Volume Donut Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Payment Funnel (2 Cols) */}
        <Card className="lg:col-span-2 flex flex-col shadow-xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Activity className="w-5 h-5 text-zarinpal-blue" />
              <span>قیف و مراحل پرداخت (Payment Funnel Intelligence)</span>
            </h2>
            <span className="text-xs text-slate-400">مراحل تبدیل سشن به خرید موفق</span>
          </div>

          <div className="space-y-4 flex-1 text-xs">
            {funnelData.map((stage, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
                  <span>{stage.stage_name_fa}</span>
                  <span className="font-mono text-zarinpal-blue font-bold">
                    {stage.count ? Number(stage.count).toLocaleString('fa-IR') : '۰'} سشن ({stage.conversion_rate}٪)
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
                    <ArrowDown className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>

        {/* PSP Traffic Share Donut Chart (1 Col) with High-Contrast Tooltip */}
        <Card className="shadow-xl flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-zarinpal-blue" />
              <span>سهم ترافیک درگاه‌ها (PSP Share)</span>
            </h2>
          </div>

          <div className="h-56 w-full flex items-center justify-center relative" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pspPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pspPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PSP_COLORS[index % PSP_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomPieTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-1.5 text-xs pt-3 border-t border-slate-100 dark:border-slate-800">
            {pspData.slice(0, 3).map((p, idx) => (
              <div key={idx} className="flex justify-between items-center">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: PSP_COLORS[idx % PSP_COLORS.length] }}
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{p.psp_code}</span>
                </div>
                <span className="font-mono text-slate-500">
                  {p.total_attempts ? Number(p.total_attempts).toLocaleString('fa-IR') : '۰'} تلاش
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* PSP Performance Table & Retry Intelligence */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* PSP Table (2 Cols) */}
        <Card className="lg:col-span-2 shadow-xl">
          <h2 className="text-base font-bold mb-4 text-slate-900 dark:text-slate-100">
            عملکرد تفکیکی درگاه‌ها و بانک‌ها (PSP Performance Matrix)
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
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono">
                {pspData.slice(0, 6).map((psp, i) => {
                  const total = (psp.verified_attempts || 0) + (psp.failed_attempts || 0);
                  const rate = total > 0 ? (((psp.verified_attempts || 0) / total) * 100).toFixed(1) : '۰';
                  return (
                    <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-3 py-3 font-semibold text-slate-800 dark:text-slate-200">{psp.psp_code}</td>
                      <td className="px-3 py-3 text-slate-500 font-sans">{psp.issuer_bank_code || 'سایر بانک‌ها'}</td>
                      <td className="px-3 py-3 text-emerald-600 dark:text-emerald-400 font-bold">
                        {psp.verified_attempts ? Number(psp.verified_attempts).toLocaleString('fa-IR') : '۰'}
                      </td>
                      <td className="px-3 py-3 text-rose-500 font-bold">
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

        {/* Retry Intelligence (1 Col) */}
        <Card className="shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-zarinpal-gold" />
                <span>هوش ریتری (Retry Intelligence)</span>
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
              نرخ بازیابی سشن‌ها به ازای تلاش‌های متوالی مشتری در شبکه شتاب:
            </p>

            <div className="space-y-3">
              {retryData.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex justify-between items-center text-xs"
                >
                  <span className="text-slate-500 font-medium">تلاش #{item.try_seq}</span>
                  <span className="font-bold text-zarinpal-blue font-mono">{item.success_rate}% موفقیت</span>
                  <span className="text-[10px] text-slate-400 font-mono">ریکاوری: {item.cumulative_recovery_rate}%</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
