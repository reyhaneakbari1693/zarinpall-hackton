'use client';

import { useState, useEffect } from 'react';
import { Clock, Zap, TrendingUp, Calendar, RefreshCw, Activity } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export default function TimeAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchTimeData = () => {
    setLoading(true);
    fetch('/api/analytics/time')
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
    fetchTimeData();
  }, []);

  if (loading) {
    return <LoadingSpinner text="در حال پردازش داده‌های زمانی ۲۴ ساعت شبانه‌روز و روزهای هفته..." />;
  }

  const hourly = data?.hourly_distribution || [];
  const dow = data?.day_of_week_distribution || [];
  const peakHour = data?.peak_hour || '14:00';
  const peakRevenue = data?.peak_hourly_revenue || '۰ ریال';

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Clock className="w-6 h-6 text-zarinpal-blue" />
            <span>تحلیل زمانی و الگوهای فصلی فروش (Time Dynamics)</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            شناسایی ساعات طلایی خریدهای موفق (Golden Hours) و رفتار پرداخت مشتریان در ایام هفته
          </p>
        </div>

        <button
          onClick={fetchTimeData}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
          <span>به‌روزرسانی</span>
        </button>
      </div>

      {/* KPI Top Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card className="shadow-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">ساعت طلایی اوج فروش</span>
            <div className="p-2 rounded-lg bg-yellow-500/10 text-zarinpal-gold">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 font-mono">
            {peakHour}
          </div>
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
            بیشترین نرخ تکمیل سبد خرید
          </span>
        </Card>

        <Card className="shadow-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">حجم فروش در ساعت پیک</span>
            <div className="p-2 rounded-lg bg-blue-500/10 text-zarinpal-blue">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-zarinpal-blue font-mono">
            {peakRevenue}
          </div>
          <span className="text-xs text-slate-400">فروش موفق تجمیعی</span>
        </Card>

        <Card className="shadow-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">بهترین روز هفته برای کمپین</span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {dow.length > 0 ? dow.reduce((max: any, cur: any) => (cur.verified > max.verified ? cur : max), dow[0]).day_name_fa : 'شنبه'}
          </div>
          <span className="text-xs text-slate-400">بیشترین حجم تراکنش‌های موفق</span>
        </Card>
      </div>

      {/* 24-Hour Curve Chart */}
      <Card className="shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Activity className="w-5 h-5 text-zarinpal-blue" />
            <span>منحنی ۲۴ ساعته ترافیک سشن‌ها و نرخ تبدیل</span>
          </h2>
          <span className="text-xs text-slate-400 font-medium">توزیع ساعتی شبانه‌روز</span>
        </div>

        <div className="h-72 w-full pt-4" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={hourly} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSessions" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="colorVerified" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #1e293b',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#fff',
                }}
              />
              <Area
                type="monotone"
                dataKey="sessions"
                name="کل سشن‌ها"
                stroke="#3B82F6"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorSessions)"
              />
              <Area
                type="monotone"
                dataKey="verified"
                name="سشن‌های موفق"
                stroke="#10B981"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorVerified)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* 7-Day Day-of-Week Chart */}
      <Card className="shadow-xl space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-zarinpal-gold" />
          <span>توزیع حجم و سشن‌های موفق در ایام هفته (شنبه تا جمعه)</span>
        </h2>

        <div className="h-64 w-full pt-4" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dow} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="day_name_fa" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #1e293b',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#fff',
                }}
              />
              <Bar dataKey="verified" name="خریدهای موفق" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="sessions" name="کل قصد خرید" fill="#94A3B8" radius={[6, 6, 0, 0]} opacity={0.4} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
