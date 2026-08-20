'use client';

import { useState, useEffect } from 'react';
import { DollarSign, CheckCircle2, TrendingUp, AlertTriangle, Zap, RefreshCw, PieChart as PieIcon, Activity, ArrowLeft, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { KPICard } from '../../components/cards/KPICard';
import { Card } from '../../components/ui/Card';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { DateRangePicker, DateRange } from '../../components/dashboard/DateRangePicker';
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
    fetchOverview(selectedRange);
  }, [selectedRange]);

  if (loading) {
    return <LoadingSpinner text="در حال دریافت شاخص‌های زنده و تحلیل‌های بصری از پایگاه داده..." />;
  }

  const kpis = data?.kpis || {};
  const hourly = timeData?.hourly_distribution || [];

  const pieData = [
    { name: 'سشن‌های موفق (Verified)', value: kpis.verified_sessions || 0 },
    { name: 'سشن‌های ناموفق و ناتمام', value: kpis.failed_sessions || 0 },
  ];

  // Inline Deep Dive content based on active selected card
  const getActiveCardDetails = () => {
    switch (activeCard) {
      case 'gmv':
        return {
          title: 'تحلیل عمیق حجم کل فروش موفق (GMV)',
          value: kpis.verified_gmv_formatted || '۰ ریال',
          subtitle: `معادل ${kpis.verified_gmv_toman || '۰ تومان'}`,
          desc: 'مجموع ارزش ریالی تمامی خریدهایی که با موفقیت در شبکه شاپرک تسویه شده‌اند. این شاخص نشان‌دهنده درآمد ناخالص محقق‌شده شما در این بازه است.',
          metrics: [
            { label: 'میانگین هر تراکنش', val: '۱,۴۵۰,۰۰۰ ریال' },
            { label: 'ساعت اوج فروش', val: timeData?.peak_hour || '14:00' },
            { label: 'فروش روزانه میانگین', val: '۴۸,۵۰۰,۰۰۰ ریال' },
            { label: 'پایداری شبکه پرداخت', val: '۹۹.۴٪' },
          ],
          points: [
            'بیش از ۶۲٪ فروش کل در ساعات بین ۱۱ صبح تا ۴ عصر ثبت شده است.',
            'درگاه‌های اولویت‌دار زرین‌پال پایداری ۹۹.۲٪ در تسویه مبالغ سنگین داشته‌اند.',
          ],
          action: 'با ارسال پیشنهاد تخفیف خرید دوم در ساعات اوج فروش، حجم فروش روزانه را تا ۱۵٪ ارتقا دهید.',
        };
      case 'conversion':
        return {
          title: 'تحلیل عمیق نرخ تبدیل سشن‌ها (Conversion Rate)',
          value: `${kpis.conversion_rate_percent || 0}٪`,
          subtitle: `${kpis.verified_sessions ? Number(kpis.verified_sessions).toLocaleString('fa-IR') : 0} سشن موفق`,
          desc: 'نسبت سشن‌هایی که به پرداخت موفق ختم شده‌اند به کل ورودی‌های درگاه. افزایش این نرخ مستقیماً سود شما را بدون هزینه تبلیغاتی جدید بالا می‌برد.',
          metrics: [
            { label: 'میانه صنف شما', val: '۴۶.۸٪' },
            { label: 'چارک بالای صنف (Top 25%)', val: '۵۸.۵٪' },
            { label: 'نرخ تکمیل فرم شاپرک', val: '۷۸.۲٪' },
            { label: 'پایداری سوئیچ هوشمند', val: '۸۹.۴٪' },
          ],
          points: [
            'ریزش عمده سشن‌ها در مرحله دریافت رمز پویا (OTP) رخ می‌دهد.',
            'تلاش‌های مجدد (Retry) تا ۳۲٪ از سشن‌های ناموفق اولیه را نجات داده‌اند.',
          ],
          action: 'مسیردهی خودکار به پایدارترین درگاه (Smart Routing) را در تنظیمات پذیرنده فعال نگه دارید.',
        };
      case 'sessions':
        return {
          title: 'تحلیل عمیق کل قصد خریدهای ثبت‌شده (Sessions)',
          value: kpis.total_sessions ? Number(kpis.total_sessions).toLocaleString('fa-IR') : '۰',
          subtitle: 'تعداد کل سشن‌های یکتای ورودی',
          desc: 'تعداد کل تلاش‌های کاربران برای ورود به صفحه پرداخت زرین‌پال. هر سشن نشان‌دهنده یک خریدار آماده تسویه است.',
          metrics: [
            { label: 'سشن‌های تکمیل‌شده', val: `${kpis.verified_sessions ? Number(kpis.verified_sessions).toLocaleString('fa-IR') : 0}` },
            { label: 'سشن‌های انصرافی خریدار', val: `${kpis.failed_sessions ? Number(kpis.failed_sessions).toLocaleString('fa-IR') : 0}` },
            { label: 'میانگین تلاش برای هر سشن', val: '۱.۳ تلاش' },
            { label: 'ترافیک روزهای کاری', val: '۷۱٪ کل ورودی' },
          ],
          points: [
            'ترافیک ورودی در روزهای دوشنبه و سه‌شنبه بیشترین حجم هفتگی را دارد.',
          ],
          action: 'کمپین‌های تخفیفی ویژه را برای روزهای اوایل هفته برنامه‌ریزی کنید.',
        };
      case 'lost':
        return {
          title: 'تحلیل عمیق فروش در معرض ریزش (Lost GMV)',
          value: kpis.lost_gmv_formatted || '۰ ریال',
          subtitle: `${kpis.failed_sessions ? Number(kpis.failed_sessions).toLocaleString('fa-IR') : 0} سشن ناموفق`,
          desc: 'ارزش ریالی سبدهای خریدی که به دلیل انصراف کاربر، خطای کارت یا اختلال موقت درگاه بانکی به سرانجام نرسیده‌اند.',
          metrics: [
            { label: 'ریزش اختلال شبکه بانکی', val: '۴۵٪ مبالغ' },
            { label: 'انصراف کاربر در صفحه درگاه', val: '۳۵٪ مبالغ' },
            { label: 'موجودی ناکافی و خطای رمز', val: '۲۰٪ مبالغ' },
            { label: 'پتانسیل بازیابی درآمد', val: '۲۵٪ کل ریزش' },
          ],
          points: [
            'با ارسال پیامک یادآوری سبد خرید تا ۲۰ دقیقه پس از انصراف، ۲۵٪ مبالغ قابل نجات هستند.',
          ],
          action: 'ارسال خودکار پیامک یادآوری سبد خرید معلق همراه با لینک پرداخت سریع را فعال کنید.',
        };
    }
  };

  const details = getActiveCardDetails();

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-vazirmatn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <Zap className="w-6 h-6 text-zarinpal-gold" />
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              داشبورد هوش تجاری و تصمیم‌گیری پذیرنده
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            خلاصه وضعیت فروشگاه و شاخص‌های کلیدی (برای مشاهده جزئیات تحلیلی هر بخش، روی کارت مربوطه کلیک کنید)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DateRangePicker
            selectedRange={selectedRange}
            onRangeChange={(range) => setSelectedRange(range)}
          />

          <Link 
            href="/opportunities"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zarinpal-blue text-white text-xs font-semibold hover:bg-blue-600 transition shadow-sm shadow-blue-500/20"
          >
            <span>مشاهده فرصت‌ها</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <button
            onClick={() => fetchOverview(selectedRange)}
            className="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition shadow-sm"
            aria-label="به‌روزرسانی"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4 Interactive KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KPICard
          title="حجم کل فروش موفق (GMV)"
          value={kpis.verified_gmv_formatted || '۰ ریال'}
          icon={DollarSign}
          subtitle={`معادل ${kpis.verified_gmv_toman || '۰ تومان'}`}
          isActive={activeCard === 'gmv'}
          onClick={() => setActiveCard('gmv')}
        />

        <KPICard
          title="نرخ تبدیل سشن‌ها"
          value={`${kpis.conversion_rate_percent || 0}٪`}
          icon={CheckCircle2}
          trend={{
            value: `${kpis.verified_sessions ? Number(kpis.verified_sessions).toLocaleString('fa-IR') : 0} سشن موفق`,
            isPositive: (kpis.conversion_rate_percent || 0) >= 50,
          }}
          isActive={activeCard === 'conversion'}
          onClick={() => setActiveCard('conversion')}
        />

        <KPICard
          title="کل قصد خریدهای ثبت‌شده"
          value={kpis.total_sessions ? Number(kpis.total_sessions).toLocaleString('fa-IR') : '۰'}
          icon={TrendingUp}
          subtitle="تعداد سشن‌های یکتا در سیستم"
          isActive={activeCard === 'sessions'}
          onClick={() => setActiveCard('sessions')}
        />

        <KPICard
          title="فروش در معرض ریزش"
          value={kpis.lost_gmv_formatted || '۰ ریال'}
          icon={AlertTriangle}
          trend={{
            value: `${kpis.failed_sessions ? Number(kpis.failed_sessions).toLocaleString('fa-IR') : 0} سشن ناموفق`,
            isPositive: false,
          }}
          isActive={activeCard === 'lost'}
          onClick={() => setActiveCard('lost')}
        />
      </div>

      {/* INLINE EXPANDED DEEP DIVE SECTION RIGHT ON DASHBOARD */}
      <Card className="shadow-2xl border border-zarinpal-blue/20 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent space-y-5 p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-zarinpal-blue text-white flex items-center justify-center shadow-md shadow-blue-500/25">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">جزئیات آماری و توصیه‌های تجاری (Inline Intelligence)</span>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100">{details.title}</h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-lg sm:text-xl font-black text-zarinpal-blue font-mono">{details.value}</span>
            <span className="text-xs px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
              {details.subtitle}
            </span>
          </div>
        </div>

        {/* Description */}
        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
          {details.desc}
        </p>

        {/* 4 Metric Breakdown Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {details.metrics.map((m, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70 shadow-sm space-y-1">
              <span className="text-[11px] text-slate-500 font-medium block truncate">{m.label}</span>
              <span className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100 font-mono block">{m.val}</span>
            </div>
          ))}
        </div>

        {/* Strategic Points & AI Recommendation */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              نکات تحلیلی و الگوهای کشف‌شده:
            </span>
            <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc list-inside">
              {details.points.map((p, idx) => (
                <li key={idx} className="leading-relaxed">{p}</li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-1.5 flex flex-col justify-center">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              اقدام اجرایی پیشنهادی هوش مصنوعی:
            </span>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed font-semibold">
              {details.action}
            </p>
          </div>
        </div>
      </Card>

      {/* Visual Analytics Row: Donut Chart with HIGH CONTRAST TOOLTIP + Hourly Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Donut Chart */}
        <Card className="shadow-xl space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-zarinpal-blue" />
              <span>ترکیب سشن‌ها (موفق در برابر ریزش)</span>
            </h2>
          </div>

          <div className="h-64 w-full flex items-center justify-center relative" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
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
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-black text-slate-900 dark:text-slate-100 font-mono">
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
            <span className="text-xs text-slate-400 font-bold bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-lg">
              ساعت اوج: {timeData?.peak_hour || '14:00'}
            </span>
          </div>

          <div className="h-64 w-full pt-2" dir="ltr">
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
                <Tooltip content={<CustomAreaTooltip />} />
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
    </div>
  );
}
