'use client';

import { useState, useEffect } from 'react';
import { Award, TrendingUp, RefreshCw, CheckCircle2, ShieldCheck, Sparkles, AlertCircle } from 'lucide-react';
import { Card } from '../../../../components/ui/Card';
import { LoadingSpinner } from '../../../../components/ui/LoadingSpinner';
import { DateRangePicker, DateRange } from '../../../../components/dashboard/DateRangePicker';
import { EmptyStateAlert } from '../../../../components/common/EmptyStateAlert';
import { apiJson } from '../../../../lib/api';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';

export default function BenchmarkPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRange, setSelectedRange] = useState<DateRange>({ id: '30d', label: '۳۰ روز گذشته' });

  const fetchBenchmark = (range = selectedRange) => {
    setLoading(true);
    let q = `period=${range.id}`;
    if (range.id === 'custom' && range.startDate && range.endDate) {
      q += `&start_date=${encodeURIComponent(range.startDate)}&end_date=${encodeURIComponent(range.endDate)}`;
    }

    apiJson(`/api/benchmark?${q}`)
      .then((d) => {
        setData(d.benchmark || d);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchBenchmark(selectedRange);
  }, [selectedRange]);

  if (loading) {
    return <LoadingSpinner text="در حال استخراج میانگین‌های تجمیعی هم‌صنفان با رعایت کامل حریم خصوصی و امنیت..." />;
  }

  const hasData = data?.has_data !== false;

  const mRateNum = Number(data?.merchant_success_rate ?? 0);
  const medianRateNum = Number(data?.category_median_success_rate ?? 0);
  const topRateNum = Number(data?.category_top_25_success_rate ?? 0);

  const mRate = isNaN(mRateNum) ? '0.0' : mRateNum.toFixed(1);
  const medianRate = isNaN(medianRateNum) ? '0.0' : medianRateNum.toFixed(1);
  const topRate = isNaN(topRateNum) ? '0.0' : topRateNum.toFixed(1);

  const recoverable = Number(data?.monthly_recoverable_revenue_irr ?? 0);
  const recoverableSafe = isNaN(recoverable) ? 0 : recoverable;

  const chartData = [
    { name: 'فروشگاه شما', rate: isNaN(mRateNum) ? 0 : mRateNum, fill: '#3B82F6' },
    { name: 'میانه هم‌صنفان', rate: isNaN(medianRateNum) ? 0 : medianRateNum, fill: '#94A3B8' },
    { name: '۲۵٪ برتر صنف', rate: isNaN(topRateNum) ? 0 : topRateNum, fill: '#10B981' },
  ];

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-vazirmatn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Award className="w-6 h-6 text-zarinpal-gold" />
            <span>تحلیل وضعیت در مقایسه با هم‌صنفان (Peer Benchmark)</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            مقایسه شاخص‌های کلیدی پرداخت با داده‌های تجمیعی و ناشناس صنف «{data?.category_title || '—'}»
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DateRangePicker
            selectedRange={selectedRange}
            onRangeChange={(range) => setSelectedRange(range)}
          />

          <button
            onClick={() => fetchBenchmark(selectedRange)}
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
          {/* KPI Cards for Benchmark with strictly 1 decimal place */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Card className="shadow-xl space-y-2 border-r-4 border-r-zarinpal-blue flex flex-col justify-between p-5 sm:p-6">
              <span className="text-xs text-slate-500 font-bold">نرخ پرداخت موفق شما</span>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 font-mono">
                {mRate}٪
              </div>
              <span className="text-[11px] text-slate-400">
                از هر ۱۰۰ سشن، حدود {Math.round(Number(mRate) || 0).toLocaleString('fa-IR')} سشن موفق بوده است
              </span>
            </Card>

            <Card className="shadow-xl space-y-2 border-r-4 border-r-slate-400 flex flex-col justify-between p-5 sm:p-6">
              <span className="text-xs text-slate-500 font-bold">میانگین معمول هم‌صنفان (میانه صنف)</span>
              <div className="text-2xl sm:text-3xl font-black text-slate-700 dark:text-slate-300 font-mono">
                {medianRate}٪
              </div>
              <span className="text-[11px] text-slate-400">نقطه میانگین بازار برای صنف شما</span>
            </Card>

            <Card className="shadow-xl space-y-2 border-r-4 border-r-emerald-500 flex flex-col justify-between p-5 sm:p-6">
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">فروشگاه‌های پیشتاز صنف (۲۵٪ برتر)</span>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                {topRate}٪
              </div>
              <span className="text-[11px] text-slate-400">هدف عملکردی برای رسیدن به لیدر بازار</span>
            </Card>
          </div>

          {/* Comparative Bar Chart Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 shadow-xl space-y-4 p-5 sm:p-6">
              <div className="flex justify-between items-center">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Award className="w-5 h-5 text-zarinpal-gold" />
                  <span>نمودار مقایسه نرخ تبدیل در صنف «{data?.category_title || '—'}»</span>
                </h2>
                <span className="text-xs text-slate-400">درصد موفقیت پرداخت</span>
              </div>

              <div className="h-64 w-full pt-4" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                    <Tooltip
                      formatter={(val: any) => [`${val}٪`, 'درصد موفقیت']}
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: 'none',
                        borderRadius: '12px',
                        fontSize: '11px',
                        color: '#fff',
                      }}
                    />
                    <Bar dataKey="rate" name="درصد موفقیت" radius={[8, 8, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Analytical Commentary */}
            <Card className="shadow-xl space-y-4 flex flex-col justify-between p-5 sm:p-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-zarinpal-blue" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">تحلیل وضعیت کسب‌وکار شما</h3>
                </div>
                
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  نرخ تبدیل سشن شما <strong className="text-zarinpal-blue font-mono font-bold">{mRate}٪</strong> است و نسبت به میانه امن صنف (<strong className="font-mono font-bold">{medianRate}٪</strong>)، {(mRateNum - medianRateNum).toLocaleString('fa-IR', { maximumFractionDigits: 1, signDisplay: 'always' })} واحد درصد فاصله دارد.
                </p>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1 text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-300">💡 رمز موفقیت فروشگاه‌های برتر:</span>
                  <p className="text-slate-500 leading-relaxed text-[11px]">
                    چارک بالای همین کوهورت نرخ <strong className="text-emerald-600 font-mono font-bold">{topRate}٪</strong> دارد. علت اختلاف باید در صفحه تحلیل PSP و سشن‌های بدون تلاش بررسی شود؛ از این داده به‌تنهایی علت‌سازی نمی‌کنیم.
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>حفظ کامل محرمانگی اطلاعات پذیرندگان تضمین شده است.</span>
              </div>
            </Card>
          </div>

          {/* Revenue Lift Simulator */}
          <Card className="shadow-xl space-y-4 p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                <span>محاسبه درآمد اضافی با رسیدن به سطح پیشتازان بازار</span>
              </h3>
              <div className="flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-500/10 px-3 py-1 rounded-full font-semibold">
                <TrendingUp className="w-4 h-4" />
                <span>پتانسیل افزایش فروش</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              اگر با بهینه‌سازی تجربه خرید و رفع خطاهای اتصال بانکی، نرخ پرداخت موفق شما به سطح ۲۵٪ برتر صنف برسد، ارزش ریالی فروش نجات‌یافته معادل خواهد بود با:
            </p>

            <div className="p-6 rounded-3xl bg-gradient-to-r from-zarinpal-blue/10 via-emerald-500/10 to-transparent border border-zarinpal-blue/20 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <span className="text-xs text-slate-500 block mb-1">افزایش فروش قابل دسترس در این بازه:</span>
                <span className="text-2xl sm:text-3xl font-black text-zarinpal-blue font-mono">
                  {recoverableSafe ? Number(recoverableSafe).toLocaleString('fa-IR') : '۰'} ریال
                </span>
              </div>
              <div className="text-xs text-slate-500 text-left">
                معادل: <strong className="text-emerald-600 dark:text-emerald-400 font-bold font-mono text-sm">{recoverableSafe ? Number(Math.round(recoverableSafe / 10)).toLocaleString('fa-IR') : '۰'} تومان</strong>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
