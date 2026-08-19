'use client';

import { useState, useEffect } from 'react';
import { BarChart3, ShieldCheck, TrendingUp } from 'lucide-react';
import { PeerBenchmarkData, formatIRR, formatToman } from '@shared/types';

export default function BenchmarkPage() {
  const [benchmark, setBenchmark] = useState<PeerBenchmarkData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/benchmark')
      .then((res) => res.json())
      .then((data) => {
        setBenchmark(data.benchmark || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-12 text-center text-slate-400 animate-pulse">در حال استخراج میانگین و چارک‌های صنف...</div>;
  }

  if (!benchmark) return null;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="border-b border-slate-800 pb-5">
        <h1 className="text-2xl font-extrabold text-slate-100 flex items-center gap-3">
          <BarChart3 className="w-6 h-6 text-amber-500" />
          <span>بنچمارک مقایسه‌ای هم‌صنفان (Peer Benchmarking)</span>
        </h1>
        <p className="text-slate-400 text-xs mt-1">
          مقایسه عادلانه عملکرد نرخ تبدیل با میانگین و چارک برتر صنف با حفظ کامل محرمانگی داده‌ها
        </p>
      </div>

      {/* Multi-tenant Privacy Banner */}
      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-emerald-400 font-medium">
          <ShieldCheck className="w-4 h-4" />
          <span>شرط امنیتی ایزولاسیون: کوهورت صنف شامل حداقل ۱۰ پذیرنده فعال است (حریم خصوصی ۱۰۰٪ محفوظ).</span>
        </div>
        <span className="bg-slate-800 px-2.5 py-1 rounded text-slate-300">
          تعداد هم‌صنفی‌ها: <strong>{benchmark.cohort_merchant_count} پذیرنده</strong>
        </span>
      </div>

      {/* Benchmark Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Merchant Rate */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <span className="text-xs font-semibold text-slate-400 block">نرخ تبدیل فعلی پذیرنده شما</span>
          <div className="text-3xl font-black text-blue-400 dir-rtl">{benchmark.merchant_conversion_rate}٪</div>
          <p className="text-xs text-slate-400">برپایه داده‌های دیتابیس</p>
        </div>

        {/* Category Median */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <span className="text-xs font-semibold text-slate-400 block">میانه هم‌صنفی‌ها ({benchmark.category_title})</span>
          <div className="text-3xl font-black text-amber-400 dir-rtl">{benchmark.category_median_conversion_rate}٪</div>
          <p className="text-xs text-slate-400">میانه عملکرد صنف</p>
        </div>

        {/* Top Quartile */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <span className="text-xs font-semibold text-slate-400 block">چارک بالای پیشتازان صنف (Top 25%)</span>
          <div className="text-3xl font-black text-emerald-400 dir-rtl">{benchmark.category_top_quartile_conversion_rate}٪</div>
          <p className="text-xs text-slate-400">پربازده‌ترین پذیرندگان دسته</p>
        </div>
      </div>

      {/* Revenue Lift Opportunity Box */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/40 border border-amber-500/30 space-y-4">
        <div className="flex items-center gap-2 text-amber-400 font-bold text-base">
          <TrendingUp className="w-5 h-5" />
          <h3>ظرفیت رشد فروش ریالی (Recoverable Opportunity)</h3>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          در صورت ارتقای نرخ تبدیل شما به چارک بالای هم‌صنفی‌ها در دسته «<strong>{benchmark.category_title}</strong>»، پتانسیل افزایش درآمدی معادل زیر حاصل خواهد شد:
        </p>
        <div className="text-2xl md:text-3xl font-black text-emerald-400 dir-rtl">
          + {formatIRR(benchmark.recoverable_amount_irr)}
          <span className="text-xs font-normal text-slate-400 mr-2">({formatToman(benchmark.recoverable_amount_irr)})</span>
        </div>
      </div>
    </div>
  );
}
