'use client';

import { useState, useEffect } from 'react';
import { CreditCard, ArrowDown, RefreshCw, Activity, RotateCcw, PieChart as PieIcon, ShieldCheck, Sparkles } from 'lucide-react';
import { Card } from '../../../../components/ui/Card';
import { LoadingSpinner } from '../../../../components/ui/LoadingSpinner';
import { DateRangePicker, DateRange } from '../../../../components/dashboard/DateRangePicker';
import { EmptyStateAlert } from '../../../../components/common/EmptyStateAlert';
import { apiJson } from '../../../../lib/api';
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
        apiJson(`/api/payments/funnel?${q}`),
        apiJson(`/api/payments/psp?${q}`),
        apiJson(`/api/payments/retry?${q}`),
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
    return <LoadingSpinner text="در حال محاسبه و تجمیع داده‌های قیف تبدیل، عملکرد درگاه‌ها و سفر ریتری مشتریان..." />;
  }

  const hasData = funnelData.length > 0 && pspData.length > 0;

  const pspPieData = pspData.map((p) => ({
    name: p.psp_code,
    value: Number(p.total_attempts || 0),
  })).filter((p) => p.value > 0);

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-vazirmatn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-zarinpal-blue" />
            <span>تحلیل پرداخت‌ها و درگاه‌ها (Payment Funnel & PSPs)</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            بررسی قیف ۵ مرحله‌ای سشن‌ها، سهم و کیفیت درگاه‌های پرداخت، و رفتار مشتریان در تلاش‌های مجدد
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

      {!hasData ? (
        <EmptyStateAlert
          startDate={selectedRange.startDate}
          endDate={selectedRange.endDate}
          onResetRange={() => setSelectedRange({ id: '30d', label: '۳۰ روز گذشته' })}
        />
      ) : (
        <>
          {/* 1. Payment Conversion Funnel */}
          <Card className="shadow-xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-zarinpal-blue" />
                  <span>قیف تبدیل قصد خرید به پرداخت موفق (Session Conversion Funnel)</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  تفکیک سشن‌های ایجادشده از تراکنش‌های ارسال‌شده به شاپرک و نهایی‌شده
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
                نرخ تبدیل کلی: {funnelData[2]?.percentage_of_total || 0}٪
              </span>
            </div>

            <div className="space-y-4">
              {funnelData.map((step, idx) => (
                <div key={idx} className="relative">
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-xl bg-zarinpal-blue text-white font-black text-xs flex items-center justify-center font-mono">
                          {step.step_order}
                        </span>
                        <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                          {step.step_name}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-xs">
                        <span className="text-slate-500">
                          تعداد: <strong className="text-slate-900 dark:text-slate-100 font-mono">{Number(step.session_count).toLocaleString('fa-IR')}</strong>
                        </span>
                        <span className="text-slate-500">
                          مبلغ: <strong className="text-emerald-600 dark:text-emerald-400 font-mono">{step.total_amount_formatted}</strong>
                        </span>
                        <span className="font-mono font-bold text-zarinpal-blue bg-blue-50 dark:bg-blue-900/30 px-2.5 py-1 rounded-lg">
                          {step.percentage_of_total}٪
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-zarinpal-blue to-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(5, step.percentage_of_total)}%` }}
                      />
                    </div>

                    {step.drop_count > 0 && (
                      <div className="flex items-center justify-between text-[11px] text-rose-500 pt-1 border-t border-slate-200 dark:border-slate-700">
                        <span>ریزش در این مرحله: {Number(step.drop_count).toLocaleString('fa-IR')} سشن ({step.drop_percentage}٪)</span>
                        <span className="font-mono font-bold">ارزش از دست رفته: {step.drop_amount_formatted}</span>
                      </div>
                    )}
                  </div>

                  {idx < funnelData.length - 1 && (
                    <div className="flex justify-center my-1">
                      <ArrowDown className="w-4 h-4 text-slate-400" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>

          {/* 2. PSP Performance & Share Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* PSP Share Donut */}
            <Card className="shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <PieIcon className="w-4 h-4 text-zarinpal-blue" />
                  <span>سهم درگاه‌های پرداخت (PSP Share)</span>
                </h3>
              </div>

              <div className="h-60 w-full flex items-center justify-center relative" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pspPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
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

              <div className="space-y-1.5 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                {pspData.map((p, idx) => (
                  <div key={idx} className="flex justify-between items-center text-[11px]">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PSP_COLORS[idx % PSP_COLORS.length] }} />
                      <span>{p.psp_code}</span>
                    </div>
                    <span className="font-mono font-bold text-slate-600 dark:text-slate-300">
                      نرخ: {p.success_rate}٪
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            {/* PSP Quality Table */}
            <Card className="lg:col-span-2 shadow-xl space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-zarinpal-gold" />
                <span>ماتریس کیفیت و پایداری درگاه‌ها (SLA & Latency)</span>
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="p-3 rounded-r-xl">درگاه پرداخت (PSP)</th>
                      <th className="p-3">کل تلاش‌ها</th>
                      <th className="p-3">موفق</th>
                      <th className="p-3">نرخ موفقیت</th>
                      <th className="p-3 rounded-l-xl">میانگین تاخیر (Latency)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {pspData.map((p, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="p-3 font-bold text-slate-900 dark:text-slate-100">{p.psp_code}</td>
                        <td className="p-3 font-mono">{Number(p.total_attempts).toLocaleString('fa-IR')}</td>
                        <td className="p-3 font-mono text-emerald-600">{Number(p.verified_attempts).toLocaleString('fa-IR')}</td>
                        <td className="p-3">
                          <span className={`font-mono font-bold px-2 py-0.5 rounded ${
                            p.success_rate >= 70 ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                          }`}>
                            {p.success_rate}٪
                          </span>
                        </td>
                        <td className="p-3 font-mono text-slate-500">{p.avg_latency_ms} ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* 3. Retry Journey Analysis */}
          <Card className="shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-zarinpal-gold" />
              <span>تحلیل رفتار تلاش مجدد کاربران (Retry Journey & Dropouts)</span>
            </h3>
            <p className="text-xs text-slate-500">
              بررسی نرخ بازگشت و موفقیت سشن‌هایی که در تلاش اول ناموفق بوده‌اند
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              {retryData.map((r, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-xs text-slate-900 dark:text-slate-100">{r.title_fa}</span>
                    <span className="text-[11px] font-mono font-bold text-zarinpal-blue bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded">
                      {r.success_rate}٪ موفق
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 space-y-1">
                    <div className="flex justify-between">
                      <span>تعداد سشن:</span>
                      <strong className="font-mono text-slate-700 dark:text-slate-300">{Number(r.session_count).toLocaleString('fa-IR')}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>تراکنش نهایی‌شده:</span>
                      <strong className="font-mono text-emerald-600">{Number(r.verified_count).toLocaleString('fa-IR')}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
