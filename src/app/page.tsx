'use client';

import { useState, useEffect } from 'react';
import { DollarSign, CheckCircle2, TrendingUp, AlertTriangle, Zap, RefreshCw, PieChart as PieIcon, Activity } from 'lucide-react';
import { KPICard } from '../components/cards/KPICard';
import { OpportunityCard } from '../components/cards/OpportunityCard';
import { Card } from '../components/ui/Card';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';

const PIE_COLORS = ['#10B981', '#F43F5E'];

export default function OverviewPage() {
  const [data, setData] = useState<any>(null);
  const [timeData, setTimeData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchOverview = () => {
    setLoading(true);
    Promise.all([
      fetch('/api/overview').then((r) => r.json()),
      fetch('/api/analytics/time').then((r) => r.json()),
    ])
      .then(([overviewData, tData]) => {
        setData(overviewData);
        setTimeData(tData);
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
    return <LoadingSpinner text="در حال دریافت شاخص‌های زنده و تحلیل‌های بصری از پایگاه داده..." />;
  }

  const kpis = data?.kpis || {};
  const opps = data?.top_opportunities || [];
  const hourly = timeData?.hourly_distribution || [];

  const pieData = [
    { name: 'سشن‌های موفق (Verified)', value: kpis.verified_sessions || 0 },
    { name: 'سشن‌های ناموفق و ناتمام', value: kpis.failed_sessions || 0 },
  ];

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
          <div className="flex items-center gap-2.5">
            <Zap className="w-6 h-6 text-zarinpal-gold" />
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              داشبورد هوش تجاری و تصمیم‌گیری پذیرندگان
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
              پذیرنده M145
            </span>
          </div>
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

      {/* Visual Analytics Row: Donut Chart + Hourly Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Donut Chart: Success vs Dropoff */}
        <Card className="shadow-xl space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-zarinpal-blue" />
              <span>ترکیب سشن‌ها (موفق در برابر ریزش)</span>
            </h2>
          </div>

          <div className="h-52 w-full flex items-center justify-center relative" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #1e293b',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#fff',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-100 font-mono">
                {kpis.conversion_rate_percent || 0}%
              </span>
              <span className="text-[10px] text-slate-400 font-semibold">نرخ تبدیل کل</span>
            </div>
          </div>

          <div className="flex justify-around text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span className="text-slate-600 dark:text-slate-300">موفق ({kpis.verified_sessions})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
              <span className="text-slate-600 dark:text-slate-300">ناموفق ({kpis.failed_sessions})</span>
            </div>
          </div>
        </Card>

        {/* 24-Hour Trend Mini Area Chart */}
        <Card className="lg:col-span-2 shadow-xl space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Activity className="w-4 h-4 text-zarinpal-gold" />
              <span>روند ۲۴ ساعته فروش و سشن‌های موفق شبانه‌روز</span>
            </h2>
            <span className="text-xs text-slate-400">ساعت اوج: {timeData?.peak_hour || '14:00'}</span>
          </div>

          <div className="h-56 w-full pt-2" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourly} margin={{ top: 5, right: 15, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorOverview" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                <XAxis dataKey="hour" tick={{ fontSize: 10 }} interval={2} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #1e293b',
                    borderRadius: '12px',
                    fontSize: '11px',
                    color: '#fff',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="verified"
                  name="سشن‌های موفق"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorOverview)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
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
