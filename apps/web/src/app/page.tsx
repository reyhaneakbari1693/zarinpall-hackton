'use client';

import { useState, useEffect } from 'react';
import { DollarSign, CheckCircle2, AlertCircle, TrendingUp, Zap, RefreshCw } from 'lucide-react';
import { OpportunityCard, formatToman } from '@shared/types';
import { OpportunityCardItem } from '../components/common/OpportunityCardItem';

export default function OverviewPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchOverview = () => {
    setLoading(true);
    fetch('/api/overview')
      .then((res) => res.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
          <span className="text-sm">در حال دریافت جدیدترین شاخص‌های هوش تجاری...</span>
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const opps: OpportunityCard[] = data?.top_opportunities || [];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100 flex items-center gap-3">
            <span>نمای کلی و فرصت‌های اقدام امروز</span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
              پذیرنده M145
            </span>
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            تبدیل داده‌های خام تراکنش‌ها به اقدامات شفاف، سودآور و قابل ردیابی به زبان فارسی
          </p>
        </div>

        <button
          onClick={fetchOverview}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 text-xs font-medium transition"
        >
          <RefreshCw className="w-4 h-4 text-blue-400" />
          <span>به‌روزرسانی شاخص‌ها</span>
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Verified GMV */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800/80 shadow-lg space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">حجم خریدهای موفق (GMV)</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-extrabold text-slate-100 dir-rtl">
            {kpis.verified_gmv_formatted || '۰ ریال'}
          </div>
          <div className="text-xs text-emerald-400 font-medium">
            معادل {formatToman(kpis.verified_gmv_irr || 0)}
          </div>
        </div>

        {/* KPI 2: Conversion Rate */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800/80 shadow-lg space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">نرخ تبدیل سشن‌ها</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-100 dir-rtl">
            {kpis.conversion_rate_percent || 0}٪
          </div>
          <div className="text-xs text-slate-400">
            از مجموع <strong className="text-slate-200">{kpis.total_sessions || 0}</strong> قصد خرید
          </div>
        </div>

        {/* KPI 3: Verified Sessions */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800/80 shadow-lg space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">تعداد سشن‌های موفق</span>
            <div className="w-8 h-8 rounded-lg bg-yellow-500/10 flex items-center justify-center text-yellow-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-100 dir-rtl">
            {kpis.verified_sessions ? kpis.verified_sessions.toLocaleString('fa-IR') : '۰'}
          </div>
          <div className="text-xs text-slate-400">
            سشن‌های تأیید شده نهایی
          </div>
        </div>

        {/* KPI 4: Recoverable Lost GMV */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800/80 shadow-lg space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">فروش در معرض ریزش (قابل نجات)</span>
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 flex items-center justify-center text-rose-400">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-extrabold text-rose-400 dir-rtl">
            {kpis.lost_gmv_formatted || '۰ ریال'}
          </div>
          <div className="text-xs text-slate-400">
            ناشی از خطاهای درگاه و سشن‌های ناتمام
          </div>
        </div>
      </div>

      {/* Actionable Opportunities Section (5 Vital Cards) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-yellow-500" />
            <h2 className="text-lg font-bold text-slate-100">۵ کارت تصمیم‌گیری حیاتی و اقدام‌پذیر امروز</h2>
          </div>
          <span className="text-xs text-slate-400 font-medium">به‌ترتیب اولویت مالی</span>
        </div>

        {opps.length === 0 ? (
          <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 text-sm">
            هیچ داده یا ترافیکی ثبت نشده است. برای بارگذاری داده نمونه به صفحه «مدیریت بارگذاری داده» مراجعه کنید.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {opps.map((card) => (
              <OpportunityCardItem key={card.opportunity_id} card={card} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
