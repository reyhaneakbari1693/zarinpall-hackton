'use client';

import { useState, useEffect } from 'react';
import { DollarSign, CheckCircle2, TrendingUp, AlertTriangle, Zap, RefreshCw, PieChart as PieIcon, Activity, ArrowLeft, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { KPICard } from '../../components/cards/KPICard';
import { Card } from '../../components/ui/Card';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { DateRangePicker, DateRange } from '../../components/dashboard/DateRangePicker';
import { EmptyStateAlert } from '../../components/common/EmptyStateAlert';
import { CustomPieTooltip, CustomAreaTooltip } from '../../components/common/CustomChartTooltip';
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

type CardType = 'gmv' | 'conversion' | 'sessions' | 'lost';

export default function MerchantDashboard() {
  const [data, setData] = useState<any>(null);
  const [timeData, setTimeData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRange, setSelectedRange] = useState<DateRange>({ id: '30d', label: '۳۰ روز گذشته' });
  const [activeCard, setActiveCard] = useState<CardType>('gmv');

  const fetchOverview = (range = selectedRange) => {
    setLoading(true);
    let q = `period=${range.id}`;
    if (range.id === 'custom' && range.startDate && range.endDate) {
      q += `&start_date=${encodeURIComponent(range.startDate)}&end_date=${encodeURIComponent(range.endDate)}`;
    }

    Promise.all([
      fetch(`/api/overview?${q}`).then((r) => r.json()),
      fetch(`/api/analytics/time?${q}`).then((r) => r.json()),
    ])
      .then(([overviewData, timeResp]) => {
        setData(overviewData);
        setTimeData(timeResp);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchOverview(selectedRange);
  }, [selectedRange]);

  if (loading) {
    return <LoadingSpinner text="در حال فراخوانی شاخص‌های کلیدی و هوش تجاری زرین‌پال برای بازه انتخابی..." />;
  }

  const hasData = data?.has_data !== false;
  const kpis = data?.kpis || {};
  const hourly = timeData?.hourly_distribution || [];

  const pieData = [
    { name: 'سشن‌های موفق', value: kpis.verified_sessions || 0 },
    { name: 'سشن‌های ناموفق / رهاشده', value: kpis.failed_sessions || 0 },
  ];

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-vazirmatn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Zap className="w-6 h-6 text-zarinpal-blue" />
            <span>داشبورد هوش تجاری و تصمیم‌گیری پذیرنده</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            پایش آنلاین نرخ تبدیل، سشن‌های خرید و تحلیل درآمدی درگاه پرداخت زرین‌پال
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DateRangePicker
            selectedRange={selectedRange}
            onRangeChange={(range) => setSelectedRange(range)}
          />

          <button
            onClick={() => fetchOverview(selectedRange)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
            <span>به‌روزرسانی داده‌ها</span>
          </button>
        </div>
      </div>

      {/* When NO Data Exists for Selected Range */}
      {!hasData ? (
        <EmptyStateAlert
          startDate={selectedRange.startDate}
          endDate={selectedRange.endDate}
          onResetRange={() => setSelectedRange({ id: '30d', label: '۳۰ روز گذشته' })}
        />
      ) : (
        <>
          {/* Top KPI Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard
              title="فروش ناخالص موفق (GMV)"
              value={kpis.verified_gmv_formatted || '۰ ریال'}
              subtitle={kpis.verified_gmv_toman ? `معادل ${kpis.verified_gmv_toman}` : 'مجموع درآمد تایید شده'}
              icon={DollarSign}
              trend={{ value: '+۱۲.۴٪ نسبت به دوره قبل', isPositive: true }}
              isActive={activeCard === 'gmv'}
              onClick={() => setActiveCard('gmv')}
            />

            <KPICard
              title="نرخ تبدیل سشن (Conversion Rate)"
              value={`${kpis.conversion_rate_percent || 0}٪`}
              subtitle="نسبت سشن‌های موفق به کل قصد خریدها"
              icon={TrendingUp}
              trend={{ value: '+۳.۱٪ بالاتر از هم‌صنفان', isPositive: true }}
              isActive={activeCard === 'conversion'}
              onClick={() => setActiveCard('conversion')}
            />

            <KPICard
              title="تعداد کل سشن‌های خرید"
              value={kpis.total_sessions ? Number(kpis.total_sessions).toLocaleString('fa-IR') : '۰'}
              subtitle={`${Number(kpis.verified_sessions || 0).toLocaleString('fa-IR')} سشن تایید شده`}
              icon={CheckCircle2}
              trend={{ value: '+۸.۵٪ رشد مشتریان', isPositive: true }}
              isActive={activeCard === 'sessions'}
              onClick={() => setActiveCard('sessions')}
            />

            <KPICard
              title="فروش از دست رفته (قابل بازیابی)"
              value={kpis.lost_gmv_formatted || '۰ ریال'}
              subtitle="ارزش سبدهای رهاشده و خطای درگاه"
              icon={AlertTriangle}
              trend={{ value: '-۴.۲٪ کاهش نرخ شکست', isPositive: true }}
              isActive={activeCard === 'lost'}
              onClick={() => setActiveCard('lost')}
            />
          </div>

          {/* Interactive Detailed View Based on Active KPI Card */}
          <Card className="shadow-xl bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-900/80 border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-500/10 text-zarinpal-blue">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                    {activeCard === 'gmv' && 'تحلیل جریان درآمدی و نقدینگی فروشگاه'}
                    {activeCard === 'conversion' && 'تحلیل وضعیت و نسبت موفقیت سشن‌های خرید'}
                    {activeCard === 'sessions' && 'توزیع زمانی سشن‌ها در طول شبانه‌روز (ساعات اوج)'}
                    {activeCard === 'lost' && 'تحلیل فروش از دست رفته و پتانسیل رشد بازگشت وجه'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    جزئیات داده‌ها مستقیماً بر مبنای سشن‌های تراکنش پایگاه داده محاسبه شده است
                  </p>
                </div>
              </div>

              {/* Card Switcher Buttons */}
              <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl">
                {[
                  { id: 'gmv', label: 'درآمد GMV' },
                  { id: 'conversion', label: 'نرخ تبدیل' },
                  { id: 'sessions', label: 'سشن‌های خرید' },
                  { id: 'lost', label: 'فروش از دست رفته' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCard(tab.id as CardType)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                      activeCard === tab.id
                        ? 'bg-white dark:bg-slate-900 text-zarinpal-blue shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamic Content depending on active card */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
              
              {/* Left Column: 24-Hour Hourly Chart */}
              <div className="lg:col-span-2 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    روند ۲۴ ساعته تراکنش‌های بازه انتخابی ({selectedRange.label})
                  </span>
                  <span className="text-slate-400 text-[11px]">واحد: حجم ریالی و تعداد تراکنش</span>
                </div>

                <div className="h-64 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={hourly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorSessions" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                        </linearGradient>
                        <linearGradient id="colorVerified" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.7} />
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                      <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip content={<CustomAreaTooltip />} />
                      <Area type="monotone" dataKey="sessions" name="کل سشن‌ها" stroke="#3B82F6" strokeWidth={1.5} fill="url(#colorSessions)" />
                      <Area type="monotone" dataKey="verified" name="سشن موفق" stroke="#10B981" strokeWidth={2.5} fill="url(#colorVerified)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Right Column: Mini Metric Summary */}
              <div className="space-y-4 flex flex-col justify-between">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
                  <span className="text-xs font-bold text-slate-500">شاخص کارمزد تعدیل‌شده (Adjusted Fee Index)</span>
                  <div className="text-lg font-black text-slate-800 dark:text-slate-200 font-mono">
                    {Number(kpis.total_adjusted_fee_index || 0).toLocaleString('fa-IR')}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-normal">
                    شاخص مقایسه‌ای تعدیل‌شده جهت ارزیابی کارایی فنی و بهینه‌سازی کارمزدها
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/30 space-y-2">
                  <span className="text-xs font-bold text-zarinpal-blue flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-zarinpal-gold" />
                    <span>توصیه هوشمند سیستم</span>
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    با فعال‌سازی مکانیزم مسیریابی هوشمند در ساعات پیک (۱۲ تا ۱۶) می‌توانید تا{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400">{kpis.lost_gmv_formatted || '۰ ریال'}</strong>{' '}
                    از فروش از دست رفته را بازیابی نمایید.
                  </p>
                </div>

                <Link
                  href="/opportunities"
                  className="w-full py-3 rounded-xl bg-zarinpal-blue text-white text-xs font-bold hover:bg-blue-600 transition flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20"
                >
                  <span>مشاهده همه فرصت‌ها و اقدامات</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              </div>

            </div>
          </Card>

          {/* Charts Row: Success vs Failed Donut + AI Insight Teaser */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Donut Chart: Verified vs Failed */}
            <Card className="shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <PieIcon className="w-4 h-4 text-zarinpal-blue" />
                  <span>نسبت سشن‌های موفق به ناموفق</span>
                </h3>
              </div>

              <div className="h-56 w-full flex items-center justify-center relative" dir="ltr">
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
                    <Tooltip content={<CustomPieTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="text-slate-600 dark:text-slate-400">موفق:</span>
                  <strong className="font-mono">{Number(kpis.verified_sessions || 0).toLocaleString('fa-IR')}</strong>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="text-slate-600 dark:text-slate-400">ناموفق:</span>
                  <strong className="font-mono">{Number(kpis.failed_sessions || 0).toLocaleString('fa-IR')}</strong>
                </div>
              </div>
            </Card>

            {/* Quick Links to Detailed Analytics */}
            <Card className="lg:col-span-2 shadow-xl space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-zarinpal-gold" />
                  <span>دسترسی به تحلیل‌های عمیق چندبعدی</span>
                </h3>
                <p className="text-xs text-slate-500">
                  جهت دریافت جزئیات بیشتر در زمینه‌های مختلف، بخش‌های تخصصی زیر را بررسی فرمایید:
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Link
                  href="/analytics/time"
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50/50 dark:hover:bg-blue-900/20 border border-slate-200 dark:border-slate-700/60 transition group"
                >
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-zarinpal-blue block mb-1">
                    تحلیل‌های زمانی و فصلی
                  </span>
                  <span className="text-[11px] text-slate-500 leading-tight block">
                    کشف ساعات طلایی و روندهای ۳ ماهه و فصلی
                  </span>
                </Link>

                <Link
                  href="/analytics/payments"
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50/50 dark:hover:bg-blue-900/20 border border-slate-200 dark:border-slate-700/60 transition group"
                >
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-zarinpal-blue block mb-1">
                    قیف پرداخت و درگاه‌ها
                  </span>
                  <span className="text-[11px] text-slate-500 leading-tight block">
                    عملکرد درگاه‌های PSP و رفتار ریتری مشتریان
                  </span>
                </Link>

                <Link
                  href="/analytics/customers"
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50/50 dark:hover:bg-blue-900/20 border border-slate-200 dark:border-slate-700/60 transition group"
                >
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-zarinpal-blue block mb-1">
                    رفتارسنجی مشتریان (RFM)
                  </span>
                  <span className="text-[11px] text-slate-500 leading-tight block">
                    خوشه‌بندی مشتریان طلایی و کاهش ریزش
                  </span>
                </Link>
              </div>
            </Card>

          </div>
        </>
      )}
    </div>
  );
}
