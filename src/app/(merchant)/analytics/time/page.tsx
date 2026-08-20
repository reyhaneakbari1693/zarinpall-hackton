'use client';

import { useState, useEffect } from 'react';
import { Clock, RefreshCw, Activity, CalendarDays, TrendingUp, Sparkles, Sun, CloudSun, Leaf, Snowflake, Filter, ArrowLeft } from 'lucide-react';
import { Card } from '../../../../components/ui/Card';
import { LoadingSpinner } from '../../../../components/ui/LoadingSpinner';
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
  Cell,
} from 'recharts';

const SEASON_COLORS = ['#10B981', '#F59E0B', '#EF4444', '#3B82F6'];

export default function TimeAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'daily' | 'monthly' | 'seasonal' | 'custom'>('daily');

  // Custom date range state
  const [startDate, setStartDate] = useState('1403/01/01');
  const [endDate, setEndDate] = useState('1403/12/29');

  const fetchTimeData = (period = activeTab, start = startDate, end = endDate) => {
    setLoading(true);
    let url = `/api/analytics/time?period=${period}`;
    if (period === 'custom') {
      url += `&start_date=${encodeURIComponent(start)}&end_date=${encodeURIComponent(end)}`;
    }

    fetch(url)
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
    fetchTimeData(activeTab);
  }, [activeTab]);

  if (loading) {
    return <LoadingSpinner text="در حال پردازش سری‌های زمانی، روندهای فصلی و کوئری‌های تجمیعی..." />;
  }

  const hourly = data?.hourly_distribution || [];
  const weekly = data?.day_of_week_distribution || [];
  const seasons = data?.seasonal_distribution || [];
  const quarters = data?.quarterly_distribution || [];
  const halfYearly = data?.half_yearly_distribution || [];
  const customSummary = data?.custom_summary || {};

  const getSeasonIcon = (id: string) => {
    switch (id) {
      case 'spring': return <Leaf className="w-5 h-5 text-emerald-500" />;
      case 'summer': return <Sun className="w-5 h-5 text-amber-500" />;
      case 'fall': return <CloudSun className="w-5 h-5 text-orange-500" />;
      default: return <Snowflake className="w-5 h-5 text-blue-500" />;
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-vazirmatn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Clock className="w-6 h-6 text-zarinpal-blue" />
            <span>تحلیل‌های زمانی و فصلی (Time & Seasonality Analytics)</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            بررسی توزیع زمانی سشن‌ها و فروش جهت برنامه‌ریزی بهینه کمپین‌ها، کشف ساعات طلایی و رفتار خرید فصلی
          </p>
        </div>

        <button
          onClick={() => fetchTimeData()}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition shadow-sm"
        >
          <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
          <span>به‌روزرسانی داده‌ها</span>
        </button>
      </div>

      {/* Internal Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
        <CalendarDays className="w-5 h-5 text-slate-400 mr-1" />
        {[
          { id: 'daily', label: 'تحلیل روزانه (۲۴ ساعته)' },
          { id: 'monthly', label: 'توزیع هفتگی و روزهای هفته' },
          { id: 'seasonal', label: 'روند فصلی، ۳ ماهه و ۶ ماهه' },
          { id: 'custom', label: 'بازه تاریخ دلخواه' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-zarinpal-blue text-white shadow-md shadow-blue-500/20'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. Daily (24-Hour) Tab */}
      {activeTab === 'daily' && (
        <div className="space-y-6">
          <Card className="shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Activity className="w-5 h-5 text-zarinpal-gold" />
                <span>الگوی ترافیک ۲۴ ساعته شبانه‌روز (ساعات طلایی خرید)</span>
              </h2>
              <span className="text-xs font-bold bg-blue-50 text-zarinpal-blue dark:bg-blue-500/10 px-3.5 py-1.5 rounded-xl border border-blue-100 dark:border-blue-500/20">
                ساعت اوج ترافیک: {data?.peak_hour || '14:00'} (درآمد: {data?.peak_hourly_revenue || '۰ ریال'})
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              نمایش حجم سشن‌های ایجادشده در برابر پرداخت‌های موفق در ساعات شبانه‌روز. ارسال پیامک‌های تبلیغاتی در محدوده ساعت اوج بیشترین نرخ تبدیل را ایجاد می‌کند.
            </p>

            <div className="h-80 w-full pt-4" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hourly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSuccess" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                  <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', border: 'none', fontSize: '11px' }}
                  />
                  <Area type="monotone" dataKey="sessions" name="کل قصد خریدها" stroke="#3B82F6" fillOpacity={1} fill="url(#colorTotal)" />
                  <Area type="monotone" dataKey="verified" name="پرداخت موفق" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#colorSuccess)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* 2. Weekly Distribution Tab */}
      {activeTab === 'monthly' && (
        <div className="space-y-6">
          <Card className="shadow-xl space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Activity className="w-5 h-5 text-zarinpal-blue" />
              <span>توزیع ترافیک و فروش در روزهای هفته (شنبه تا جمعه)</span>
            </h2>
            <div className="h-80 w-full pt-4" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                  <XAxis dataKey="day_name_fa" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', border: 'none', fontSize: '11px' }}
                  />
                  <Bar dataKey="verified" name="سشن موفق" fill="#10B981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="sessions" name="کل سشن‌ها" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* 3. Deep Seasonal & Quarterly Tab */}
      {activeTab === 'seasonal' && (
        <div className="space-y-6">
          
          {/* Season Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {seasons.map((season: any, idx: number) => (
              <Card key={idx} className="shadow-lg space-y-3 border-t-4" style={{ borderTopColor: SEASON_COLORS[idx % SEASON_COLORS.length] }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {getSeasonIcon(season.season_id)}
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{season.name_fa}</h3>
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-500">{season.share_pct}% سهم کل</span>
                </div>
                <p className="text-[11px] text-slate-400">{season.months_fa}</p>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block">فروش ناخالص برآوردی</span>
                  <span className="text-sm font-black text-zarinpal-blue font-mono">{season.revenue_formatted}</span>
                </div>
              </Card>
            ))}
          </div>

          {/* Quarterly Trend & 6-Month Split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Quarterly Growth */}
            <Card className="shadow-xl space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-zarinpal-gold" />
                <span>روند رشد سه ماهه (Quarterly Growth Rate)</span>
              </h3>
              <div className="space-y-3 text-xs">
                {quarters.map((q: any, idx: number) => (
                  <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">{q.name_fa}</span>
                      <span className="text-[11px] text-slate-400 font-mono">{q.revenue_formatted}</span>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-black font-mono ${
                      q.is_positive ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-600'
                    }`}>
                      {q.growth_pct}
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Half-Yearly (6-Month) Split */}
            <Card className="shadow-xl space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-zarinpal-blue" />
                <span>تحلیل کلان شش ماهه (نیم‌سال اول در برابر دوم)</span>
              </h3>
              <div className="space-y-4 text-xs">
                {halfYearly.map((h: any, idx: number) => (
                  <div key={idx} className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">{h.name_fa}</span>
                      <span className="font-mono font-black text-zarinpal-blue text-sm">{h.share_pct}%</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{h.growth_fa}</p>
                    <div className="text-left font-mono font-bold text-xs text-slate-500 pt-1 border-t border-blue-200/40 dark:border-slate-800">
                      مبلغ: {h.revenue_formatted}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* 4. Custom Date Range Tab */}
      {activeTab === 'custom' && (
        <div className="space-y-6">
          <Card className="shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">فیلتر بازه تاریخ دلخواه</h3>
                <p className="text-xs text-slate-500">مشاهده تجمیع شاخص‌ها در محدوده تاریخی مورد نظر</p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">از تاریخ:</span>
                  <input
                    type="text"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    placeholder="1403/01/01"
                    className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-center outline-none focus:ring-2 focus:ring-zarinpal-blue"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">تا تاریخ:</span>
                  <input
                    type="text"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    placeholder="1403/12/29"
                    className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-center outline-none focus:ring-2 focus:ring-zarinpal-blue"
                  />
                </div>

                <button
                  onClick={() => fetchTimeData('custom', startDate, endDate)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zarinpal-blue text-white text-xs font-bold hover:bg-blue-600 transition shadow-sm"
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>اعمال فیلتر</span>
                </button>
              </div>
            </div>

            {/* Custom Filter Result Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-xs text-slate-500">کل سشن‌های بازه</span>
                <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono">
                  {customSummary.total_period_sessions ? Number(customSummary.total_period_sessions).toLocaleString('fa-IR') : '۰'}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-xs text-slate-500">فروش کل بازه انتخابی</span>
                <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                  {customSummary.total_period_revenue || '۰ ریال'}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-xs text-slate-500">میانگین فروش روزانه</span>
                <div className="text-xl font-bold text-zarinpal-blue font-mono">
                  {customSummary.avg_daily_revenue || '۰ ریال'}
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
