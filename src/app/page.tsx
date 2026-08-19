'use client';

import { useState, useEffect } from 'react';
import { DollarSign, CheckCircle2, TrendingUp, AlertTriangle, Zap, RefreshCw } from 'lucide-react';
import { KPICard } from '../components/cards/KPICard';
import { OpportunityCard } from '../components/cards/OpportunityCard';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';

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
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  if (loading) {
    return <LoadingSpinner text="در حال دریافت شاخص‌های زنده از پایگاه داده..." />;
  }

  const kpis = data?.kpis || {};
  const opps = data?.top_opportunities || [];

  const kpiCards = [
    {
      title: 'حجم کل فروش موفق (GMV)',
      value: kpis.verified_gmv_formatted || '۰ ریال',
      icon: DollarSign,
      subtitle: `معادل ${kpis.verified_gmv_toman || '۰ تومان'}`,
    },
    {
      title: 'نرخ تبدیل سشن‌ها',
      value: `${kpis.conversion_rate_percent || 0}٪`,
      icon: CheckCircle2,
      trend: {
        value: `${kpis.verified_sessions ? Number(kpis.verified_sessions).toLocaleString('fa-IR') : 0} سشن موفق`,
        isPositive: (kpis.conversion_rate_percent || 0) >= 50,
      },
    },
    {
      title: 'کل قصد خریدهای ثبت‌شده',
      value: kpis.total_sessions ? Number(kpis.total_sessions).toLocaleString('fa-IR') : '۰',
      icon: TrendingUp,
      subtitle: `تعداد سشن‌های یکتا در سیستم`,
    },
    {
      title: 'فروش در معرض ریزش (قابل جبران)',
      value: kpis.lost_gmv_formatted || '۰ ریال',
      icon: AlertTriangle,
      trend: {
        value: `${kpis.failed_sessions ? Number(kpis.failed_sessions).toLocaleString('fa-IR') : 0} سشن ناموفق`,
        isPositive: false,
      },
    },
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Zap className="w-6 h-6 text-zarinpal-gold" />
            <span>داشبورد هوش تجاری و تصمیم‌گیری پذیرندگان</span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
              پذیرنده M145
            </span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            تبدیل کلان‌داده‌های خام پرداخت به اقدامات شفاف، سودآور و قابل ردیابی به زبان فارسی
          </p>
        </div>

        <button
          onClick={fetchOverview}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition shadow-sm"
        >
          <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
          <span>به‌روزرسانی داده‌ها</span>
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpiCards.map((kpi, index) => (
          <KPICard key={index} {...kpi} />
        ))}
      </div>

      {/* 5 Vital Actionable Opportunities */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-zarinpal-blue" />
            <span>۵ کارت تصمیم‌گیری حیاتی و اقدام‌پذیر امروز</span>
          </h2>
          <span className="text-xs text-slate-500 font-medium">به‌ترتیب اثرگذاری مالی ریالی</span>
        </div>

        {opps.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-500 text-xs">
            داده‌ای یافت نشد. لطفاً از بخش مدیریت داده نسبت به بارگذاری اطلاعات اقدام فرمایید.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {opps.map((opp: any) => (
              <OpportunityCard key={opp.opportunity_id} opp={opp} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
