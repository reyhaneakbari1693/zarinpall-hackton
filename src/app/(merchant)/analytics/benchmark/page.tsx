'use client';

import { useState, useEffect } from 'react';
import { BarChart3, RefreshCw, CheckCircle2, ShieldCheck, TrendingUp, Award, Sparkles } from 'lucide-react';
import { Card } from '../../../../components/ui/Card';
import { LoadingSpinner } from '../../../../components/ui/LoadingSpinner';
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
  const [benchmark, setBenchmark] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchBenchmark = () => {
    setLoading(true);
    fetch('/api/benchmark')
      .then((res) => res.json())
      .then((data) => {
        setBenchmark(data.benchmark || {});
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchBenchmark();
  }, []);

  if (loading) {
    return <LoadingSpinner text="در حال دریافت داده‌های مقایسه‌ای و تحلیل عملکرد هم‌صنفان..." />;
  }

  // Safe 1-decimal formatting to prevent ugly long numbers
  const mRate = benchmark?.merchant_conversion_rate ? Number(benchmark.merchant_conversion_rate).toFixed(1) : '۰.۰';
  const topRate = benchmark?.category_top_quartile_conversion_rate ? Number(benchmark.category_top_quartile_conversion_rate).toFixed(1) : '۰.۰';
  const medianRate = benchmark?.category_median_conversion_rate ? Number(benchmark.category_median_conversion_rate).toFixed(1) : '۰.۰';
  const recoverable = benchmark?.recoverable_amount_irr || 0;

  const chartData = [
    { name: 'فروشگاه شما', rate: parseFloat(mRate), fill: '#3B82F6' },
    { name: 'میانگین معمول صنف', rate: parseFloat(medianRate), fill: '#94A3B8' },
    { name: 'فروشگاه‌های برتر صنف', rate: parseFloat(topRate), fill: '#10B981' },
  ];

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-vazirmatn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-zarinpal-blue" />
            <span>تحلیل هم‌صنفان (Peer Performance Analytics)</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            مقایسه شفاف وضعیت پرداخت فروشگاه شما با سایر کسب‌وکارهای صنف «{benchmark?.category_title || 'ارائه دهنده خدمات اینترنت'}»
          </p>
        </div>

        <button
          onClick={fetchBenchmark}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition shadow-sm"
        >
          <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
          <span>به‌روزرسانی</span>
        </button>
      </div>

      {/* KPI Cards for Benchmark with strictly 1 decimal place */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card className="shadow-xl space-y-2 border-r-4 border-r-zarinpal-blue flex flex-col justify-between">
          <span className="text-xs text-slate-500 font-bold">نرخ پرداخت موفق شما</span>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 font-mono">
            {mRate}٪
          </div>
          <span className="text-[11px] text-slate-400">از هر ۱۰۰ مشتری، {Math.round(parseFloat(mRate))} نفر خریدشان موفق بوده</span>
        </Card>

        <Card className="shadow-xl space-y-2 border-r-4 border-r-slate-400 flex flex-col justify-between">
          <span className="text-xs text-slate-500 font-bold">میانگین معمول هم‌صنفان (میانه صنف)</span>
          <div className="text-2xl sm:text-3xl font-black text-slate-700 dark:text-slate-300 font-mono">
            {medianRate}٪
          </div>
          <span className="text-[11px] text-slate-400">نقطه میانگین بازار برای صنف شما</span>
        </Card>

        <Card className="shadow-xl space-y-2 border-r-4 border-r-emerald-500 flex flex-col justify-between">
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">فروشگاه‌های پیشتاز صنف (۲۵٪ برتر)</span>
          <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
            {topRate}٪
          </div>
          <span className="text-[11px] text-slate-400">هدف عملکردی برای رسیدن به لیدر بازار</span>
        </Card>
      </div>

      {/* Comparative Bar Chart Row with Advanced User-friendly Commentary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 shadow-xl space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Award className="w-5 h-5 text-zarinpal-gold" />
              <span>نمودار مقایسه فروش در صنف «{benchmark?.category_title || 'ارائه دهنده خدمات اینترنت'}»</span>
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

        {/* User-friendly Analytical Commentary */}
        <Card className="shadow-xl space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-zarinpal-blue" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">تحلیل وضعیت کسب‌وکار شما</h3>
            </div>
            
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              وضعیت پرداخت فروشگاه شما با نرخ <strong>{mRate}٪</strong> بالاتر از میانگین معمول صنف (<strong>{medianRate}٪</strong>) قرار دارد؛ این یعنی اعتماد مشتریان به خرید از سایت شما خوب است.
            </p>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1 text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-300">💡 رمز موفقیت فروشگاه‌های برتر:</span>
              <p className="text-slate-500 leading-relaxed text-[11px]">
                سایت‌های لیدر صنف با کاهش مراحل ورود اطلاعات کارت و استفاده از قابلیت مسیریابی خودکار به سریع‌ترین درگاه، نرخ خود را به <strong>{topRate}٪</strong> رسانده‌اند.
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
      <Card className="shadow-xl space-y-4">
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
            <span className="text-xs text-slate-500 block mb-1">افزایش ماهانه فروش قابل دسترس:</span>
            <span className="text-2xl sm:text-3xl font-black text-zarinpal-blue font-mono">
              {recoverable ? Number(recoverable).toLocaleString('fa-IR') : '۰'} ریال
            </span>
          </div>
          <div className="text-xs text-slate-500 text-left">
            معادل ماهانه: <strong className="text-emerald-600 dark:text-emerald-400 font-bold font-mono text-sm">{recoverable ? Number(Math.round(recoverable / 10)).toLocaleString('fa-IR') : '۰'} تومان</strong>
          </div>
        </div>
      </Card>
    </div>
  );
}
