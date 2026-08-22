'use client';

import { useState, useEffect } from 'react';
import { Clock, RefreshCw, Activity, CalendarDays, TrendingUp, Sparkles, Sun, CloudSun, Leaf, Snowflake, BarChart3, LineChart, AreaChart as AreaIcon, PieChart as PieIcon } from 'lucide-react';
import { Card } from '../../../../components/ui/Card';
import { LoadingSpinner } from '../../../../components/ui/LoadingSpinner';
import { DateRangePicker, DateRange } from '../../../../components/dashboard/DateRangePicker';
import { EmptyStateAlert } from '../../../../components/common/EmptyStateAlert';
import { apiJson } from '../../../../lib/api';
import { CustomPieTooltip, CustomAreaTooltip } from '../../../../components/common/CustomChartTooltip';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart as RechartsLineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

const SEASON_COLORS = ['#10B981', '#F59E0B', '#EF4444', '#3B82F6'];

type ChartType = 'area' | 'bar' | 'line';

export default function TimeAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'daily' | 'monthly' | 'seasonal' | 'custom'>('daily');
  const [chartType, setChartType] = useState<ChartType>('area');
  const [selectedRange, setSelectedRange] = useState<DateRange>({ id: '30d', label: '۳۰ روز گذشته' });

  const fetchTimeData = (period = activeTab, range = selectedRange) => {
    setLoading(true);
    let url = `/api/analytics/time?period=${range.id}`;
    if (range.id === 'custom' && range.startDate && range.endDate) {
      url += `&start_date=${encodeURIComponent(range.startDate)}&end_date=${encodeURIComponent(range.endDate)}`;
    }

    apiJson(url)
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
    fetchTimeData(activeTab, selectedRange);
  }, [activeTab, selectedRange]);

  if (loading) {
    return <LoadingSpinner text="در حال پردازش سری‌های زمانی، روندهای فصلی و کوئری‌های تجمیعی..." />;
  }

  const hasData = data?.has_data !== false;
  const hourly = data?.hourly_distribution || [];
  const weekly = data?.day_of_week_distribution || [];
  const seasons = data?.seasonal_distribution || [];
  const quarters = data?.quarterly_distribution || [];
  const halfYearly = data?.half_yearly_distribution || [];
  const customSummary = data?.custom_summary || {};

  const seasonPieData = seasons.map((s: any) => ({
    name: s.name_fa,
    value: Number(s.share_pct || 0),
  })).filter((s: any) => s.value > 0);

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
            بررسی توزیع زمانی سشن‌ها و فروش جهت کشف ساعات طلایی، برنامه‌ریزی کمپین‌ها و تحلیل فصلی
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DateRangePicker
            selectedRange={selectedRange}
            onRangeChange={(range) => {
              setSelectedRange(range);
              if (range.id === 'custom') {
                setActiveTab('custom');
              }
            }}
          />

          <button
            onClick={() => fetchTimeData(activeTab, selectedRange)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
            <span>به‌روزرسانی</span>
          </button>
        </div>
      </div>

      {/* Internal Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
        <CalendarDays className="w-5 h-5 text-slate-400 mr-1" />
        {[
          { id: 'daily', label: 'تحلیل روزانه (۲۴ ساعته)' },
          { id: 'monthly', label: 'توزیع هفتگی و روزهای هفته' },
          { id: 'seasonal', label: 'روند فصلی، ۳ ماهه و ۶ ماهه' },
          { id: 'custom', label: 'بازه تاریخ انتخابی تقویم' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-zarinpal-blue text-white shadow-md shadow-blue-500/20'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* When NO Data Exists for Custom Range */}
      {!hasData ? (
        <EmptyStateAlert
          startDate={selectedRange.startDate}
          endDate={selectedRange.endDate}
          onResetRange={() => {
            const defaultRange = { id: '30d', label: '۳۰ روز گذشته' };
            setSelectedRange(defaultRange);
            setActiveTab('daily');
          }}
        />
      ) : (
        <>
          {/* 1. Daily (24-Hour) Tab with Dynamic Chart Types */}
          {activeTab === 'daily' && (
            <div className="space-y-6">
              <Card className="shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <Activity className="w-5 h-5 text-zarinpal-gold" />
                      <span>الگوی ترافیک ۲۴ ساعته شبانه‌روز (ساعات طلایی خرید)</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      ساعت اوج ترافیک: <strong className="text-zarinpal-blue">{data?.peak_hour || '14:00'}</strong> (فروش تخمینی: {data?.peak_hourly_revenue || '۰ ریال'})
                    </p>
                  </div>

                  {/* Chart Type Selector */}
                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                    <button
                      onClick={() => setChartType('area')}
                      className={`p-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${chartType === 'area' ? 'bg-white dark:bg-slate-900 text-zarinpal-blue shadow-sm' : 'text-slate-500'}`}
                      title="نمودار مساحتی"
                    >
                      <AreaIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setChartType('bar')}
                      className={`p-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${chartType === 'bar' ? 'bg-white dark:bg-slate-900 text-zarinpal-blue shadow-sm' : 'text-slate-500'}`}
                      title="نمودار میله‌ای"
                    >
                      <BarChart3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setChartType('line')}
                      className={`p-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${chartType === 'line' ? 'bg-white dark:bg-slate-900 text-zarinpal-blue shadow-sm' : 'text-slate-500'}`}
                      title="نمودار خطی"
                    >
                      <LineChart className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="h-80 w-full pt-4" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    {chartType === 'bar' ? (
                      <BarChart data={hourly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                        <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip content={<CustomAreaTooltip />} />
                        <Bar dataKey="verified" name="خرید موفق" fill="#10B981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="sessions" name="کل سشن‌ها" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    ) : chartType === 'line' ? (
                      <RechartsLineChart data={hourly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                        <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip content={<CustomAreaTooltip />} />
                        <Line type="monotone" dataKey="verified" name="خرید موفق" stroke="#10B981" strokeWidth={2.5} dot={false} />
                        <Line type="monotone" dataKey="sessions" name="کل سشن‌ها" stroke="#3B82F6" strokeWidth={2} dot={false} />
                      </RechartsLineChart>
                    ) : (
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
                        <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip content={<CustomAreaTooltip />} />
                        <Area type="monotone" dataKey="sessions" name="کل قصد خریدها" stroke="#3B82F6" fillOpacity={1} fill="url(#colorTotal)" />
                        <Area type="monotone" dataKey="verified" name="پرداخت موفق" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#colorSuccess)" />
                      </AreaChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          )}

          {/* 2. Weekly Distribution Tab */}
          {activeTab === 'monthly' && (
            <div className="space-y-6">
              <Card className="shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-zarinpal-blue" />
                    <span>توزیع ترافیک و فروش در روزهای هفته (شنبه تا جمعه)</span>
                  </h2>

                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                    <button
                      onClick={() => setChartType('bar')}
                      className={`p-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${chartType === 'bar' ? 'bg-white dark:bg-slate-900 text-zarinpal-blue shadow-sm' : 'text-slate-500'}`}
                      title="نمودار میله‌ای"
                    >
                      <BarChart3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setChartType('area')}
                      className={`p-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${chartType === 'area' ? 'bg-white dark:bg-slate-900 text-zarinpal-blue shadow-sm' : 'text-slate-500'}`}
                      title="نمودار مساحتی"
                    >
                      <AreaIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setChartType('line')}
                      className={`p-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${chartType === 'line' ? 'bg-white dark:bg-slate-900 text-zarinpal-blue shadow-sm' : 'text-slate-500'}`}
                      title="نمودار خطی"
                    >
                      <LineChart className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="h-80 w-full pt-4" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    {chartType === 'area' ? (
                      <AreaChart data={weekly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                        <XAxis dataKey="day_name_fa" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip content={<CustomAreaTooltip />} />
                        <Area type="monotone" dataKey="sessions" name="کل سشن‌ها" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.3} />
                        <Area type="monotone" dataKey="verified" name="موفق" stroke="#10B981" fill="#10B981" fillOpacity={0.6} />
                      </AreaChart>
                    ) : chartType === 'line' ? (
                      <RechartsLineChart data={weekly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                        <XAxis dataKey="day_name_fa" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip content={<CustomAreaTooltip />} />
                        <Line type="monotone" dataKey="verified" name="موفق" stroke="#10B981" strokeWidth={3} />
                        <Line type="monotone" dataKey="sessions" name="کل سشن‌ها" stroke="#3B82F6" strokeWidth={2} strokeDasharray="4 4" />
                      </RechartsLineChart>
                    ) : (
                      <BarChart data={weekly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                        <XAxis dataKey="day_name_fa" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip content={<CustomAreaTooltip />} />
                        <Bar dataKey="verified" name="سشن موفق" fill="#10B981" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="sessions" name="کل سشن‌ها" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          )}

          {/* 3. Deep Seasonal Tab */}
          {activeTab === 'seasonal' && (
            <div className="space-y-6">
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

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="shadow-xl space-y-3 flex flex-col justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <PieIcon className="w-4 h-4 text-zarinpal-blue" />
                    <span>سهم درآمد ۴ فصل سال (Revenue Share)</span>
                  </h3>

                  <div className="h-56 w-full flex items-center justify-center relative" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={seasonPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={70}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {seasonPieData.map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={SEASON_COLORS[index % SEASON_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomPieTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-1 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                    {seasons.map((s: any, idx: number) => (
                      <div key={idx} className="flex justify-between items-center text-[11px]">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: SEASON_COLORS[idx % SEASON_COLORS.length] }} />
                          <span>{s.name_fa}</span>
                        </div>
                        <span className="font-mono font-bold text-slate-600 dark:text-slate-300">{s.share_pct}%</span>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="lg:col-span-2 shadow-xl space-y-4">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-zarinpal-gold" />
                    <span>روند رشد سه ماهه و تحلیل فصول متوالی</span>
                  </h3>

                  <div className="h-56 w-full" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={quarters} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                        <XAxis dataKey="name_fa" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip content={<CustomAreaTooltip />} />
                        <Bar dataKey="revenue_irr" name="فروش ریالی" fill="#3B82F6" radius={[6, 6, 0, 0]}>
                          {quarters.map((q: any, i: number) => (
                            <Cell key={`q-${i}`} fill={q.is_positive ? '#10B981' : '#F59E0B'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                    {halfYearly.map((h: any, idx: number) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                        <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs mb-0.5">{h.name_fa}</span>
                        <span className="text-[11px] text-slate-500 block leading-tight">{h.growth_fa}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* 4. Custom Date Range Tab with Dynamic Chart & Analysis */}
          {activeTab === 'custom' && (
            <div className="space-y-6">
              <Card className="shadow-xl space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">تحلیل بازه انتخابی تقویم</h3>
                    <p className="text-xs text-slate-500">
                      بازه فعال: <strong className="text-zarinpal-blue font-mono font-bold">{selectedRange.label}</strong> ({Number(customSummary.days_count || 0).toLocaleString('fa-IR')} روز)
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <DateRangePicker
                      selectedRange={selectedRange}
                      onRangeChange={(range) => setSelectedRange(range)}
                    />
                  </div>
                </div>

                {/* Custom Filter Result Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1">
                    <span className="text-xs text-slate-500">کل سشن‌های بازه انتخابی</span>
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

                {/* Dynamic Chart for Custom Date Range */}
                <div className="h-72 w-full pt-2" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={hourly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorCustomRange" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.6} />
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                      <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip content={<CustomAreaTooltip />} />
                      <Area type="monotone" dataKey="verified" name="پرداخت‌های موفق بازه" stroke="#10B981" strokeWidth={2.5} fill="url(#colorCustomRange)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
