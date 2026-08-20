'use client';

import { useState, useEffect } from 'react';
import { BarChart3, RefreshCw, CheckCircle2, ShieldCheck, TrendingUp, Award } from 'lucide-react';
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
    return <LoadingSpinner text="در حال دریافت داده‌های بنچمارک مقایسه‌ای هم‌صنفان..." />;
  }

  const mRate = benchmark?.merchant_conversion_rate || 0;
  const topRate = benchmark?.category_top_quartile_conversion_rate || 0;
  const medianRate = benchmark?.category_median_conversion_rate || 0;
  const recoverable = benchmark?.recoverable_amount_irr || 0;

  const chartData = [
    { name: 'نرخ شما', rate: mRate, fill: '#3B82F6' },
    { name: 'میانه صنف', rate: medianRate, fill: '#94A3B8' },
    { name: 'چارک برتر صنف', rate: topRate, fill: '#10B981' },
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-zarinpal-blue" />
            <span>بنچمارک و تحلیل مقایسه‌ای با هم‌صنفان (Peer Benchmarking)</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            مقایسه عادلانه عملکرد پذیرنده در صنف «{benchmark?.category_title || 'خدمات عمومی'}» با رعایت کامل محرمانگی (کوهورت شامل {benchmark?.cohort_merchant_count || 1} پذیرنده فعال)
          </p>
        </div>

        <button
          onClick={fetchBenchmark}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
          <span>به‌روزرسانی</span>
        </button>
      </div>

      {/* KPI Cards for Benchmark */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="shadow-xl space-y-2 border-r-4 border-r-zarinpal-blue">
          <span className="text-xs text-slate-500 font-medium">نرخ تبدیل سشن‌های شما</span>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 font-mono">
            {mRate}٪
          </div>
          <span className="text-xs text-slate-400">برپایه کل قصد خریدهای ثبت‌شده</span>
        </Card>

        <Card className="shadow-xl space-y-2 border-r-4 border-r-slate-400">
          <span className="text-xs text-slate-500 font-medium">میانه نرخ تبدیل هم‌صنفان (Median)</span>
          <div className="text-3xl font-extrabold text-slate-700 dark:text-slate-300 font-mono">
            {medianRate}٪
          </div>
          <span className="text-xs text-slate-400">میانگین عملکرد کسب‌وکارهای هم‌رده</span>
        </Card>

        <Card className="shadow-xl space-y-2 border-r-4 border-r-emerald-500">
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">چارک برتر صنف (Top Quartile)</span>
          <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
            {topRate}٪
          </div>
          <span className="text-xs text-slate-400">هدف عملکردی جهت بهینه‌سازی</span>
        </Card>
      </div>

      {/* Comparative Bar Chart Row */}
      <Card className="shadow-xl space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Award className="w-5 h-5 text-zarinpal-gold" />
            <span>نمودار مقایسه نرخ تبدیل در صنف «{benchmark?.category_title || 'خدمات'}»</span>
          </h2>
          <span className="text-xs text-slate-400">بر حسب درصد موفقیت</span>
        </div>

        <div className="h-64 w-full pt-4" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #1e293b',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#fff',
                }}
              />
              <Bar dataKey="rate" name="نرخ تبدیل (درصد)" radius={[8, 8, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Revenue Lift Simulator */}
      <Card className="shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            <span>شبیه‌ساز پتانسیل رشد ریالی (Revenue Lift Potential)</span>
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-500/10 px-3 py-1 rounded-full font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>حفظ حریم خصوصی تضمین‌شده</span>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          در صورتی که نرخ تبدیل فروشگاه شما با کاهش خطاهای درگاه و بهبود پایداری پرداخت از <strong>{mRate}٪</strong> به چارک برتر صنف (<strong>{topRate}٪</strong>) ارتقا یابد، ارزش ریالی درآمد نجات‌یافته معادل خواهد بود با:
        </p>

        <div className="p-6 rounded-2xl bg-gradient-to-r from-zarinpal-blue/10 via-emerald-500/10 to-transparent border border-zarinpal-blue/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="text-xs text-slate-500 block">ظرفیت خالص رشد درآمد (ریال):</span>
            <span className="text-2xl sm:text-3xl font-extrabold text-zarinpal-blue font-mono">
              {recoverable ? Number(recoverable).toLocaleString('fa-IR') : '۰'} ریال
            </span>
          </div>
          <div className="text-xs text-slate-500 text-left">
            معادل تقریبی: <strong className="text-emerald-600 dark:text-emerald-400 font-bold font-mono">{recoverable ? Number(Math.round(recoverable / 10)).toLocaleString('fa-IR') : '۰'} تومان</strong>
          </div>
        </div>
      </Card>
    </div>
  );
}
