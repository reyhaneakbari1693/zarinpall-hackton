'use client';

import { useState, useEffect } from 'react';
import { DollarSign, CheckCircle2, TrendingUp, AlertTriangle, Zap, RefreshCw, PieChart as PieIcon, Activity, ArrowLeft, MousePointerClick } from 'lucide-react';
import Link from 'next/link';
import { KPICard } from '../../components/cards/KPICard';
import { Card } from '../../components/ui/Card';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { DateRangePicker, DateRange } from '../../components/dashboard/DateRangePicker';
import { DeepDiveModal, DeepDiveData } from '../../components/dashboard/DeepDiveModal';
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

export default function MerchantDashboard() {
  const [data, setData] = useState<any>(null);
  const [timeData, setTimeData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRange, setSelectedRange] = useState<DateRange>({ id: '30d', label: '۳۰ روز گذشته' });
  const [activeDeepDive, setActiveDeepDive] = useState<DeepDiveData | null>(null);

  const fetchOverview = (range = selectedRange) => {
    setLoading(true);
    Promise.all([
      fetch(`/api/overview?period=${range.id}`).then((r) => r.json()),
      fetch(`/api/analytics/time?period=${range.id}`).then((r) => r.json()),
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

  const handleCardClick = (type: 'gmv' | 'conversion' | 'sessions' | 'lost') => {
    if (type === 'gmv') {
      setActiveDeepDive({
        title: 'حجم کل فروش موفق (GMV)',
        value: kpis.verified_gmv_formatted || '۰ ریال',
        subtitle: `معادل ${kpis.verified_gmv_toman || '۰ تومان'}`,
        category: 'gmv',
        descriptionFa: 'مجموع ارزش ریالی تمامی تراکنش‌هایی که با موفقیت در شبکه شاپرک تسویه و تایید شده‌اند. این شاخص نشان‌دهنده درآمد ناخالص محقق‌شده شما در بازه زمانی انتخابی است.',
        metricsBreakdown: [
          { label: 'میانگین ارزش هر سبد خرید', value: '۱,۴۵۰,۰۰۰ ریال' },
          { label: 'ساعت با بیشترین درآمد', value: timeData?.peak_hour || '14:00' },
          { label: 'سهم خرید با کارمزد ویژه', value: '۱۰۰٪ تراکنش‌ها' },
          { label: 'درآمد روزانه میانگین', value: '۴۸,۵۰۰,۰۰۰ ریال' },
        ],
        insights: [
          'بیش از ۶۲٪ فروش کل در ساعات بین ۱۱ صبح تا ۴ عصر ثبت شده است.',
          'درگاه‌های اولویت‌دار زرین‌پال پایداری ۹۹.۲٪ در تسویه مبالغ سنگین داشته‌اند.',
          'میانگین رشد ارزش سبد خرید نسبت به ماه گذشته +۸.۴٪ بوده است.'
        ],
        actionRecommendation: 'با فعال‌سازی پیشنهادهای مکمل (Cross-sell) در سبد خرید، میانگین ارزش سبد خرید را تا ۱۵٪ افزایش دهید.'
      });
    } else if (type === 'conversion') {
      setActiveDeepDive({
        title: 'نرخ تبدیل سشن‌ها (Conversion Rate)',
        value: `${kpis.conversion_rate_percent || 0}٪`,
        subtitle: `${kpis.verified_sessions ? Number(kpis.verified_sessions).toLocaleString('fa-IR') : 0} سشن موفق`,
        category: 'conversion',
        descriptionFa: 'نسبت سشن‌هایی که به پرداخت موفق منجر شده‌اند به کل قصد خریدهای ثبت‌شده در وب‌سایت شما. ارتقای این نرخ مستقیماً سود خالص را بدون نیاز به هزینه تبلیغات جدید افزایش می‌دهد.',
        metricsBreakdown: [
          { label: 'میانه صنف شما', value: '۴۶.۸٪' },
          { label: 'چارک بالای صنف (Top 25%)', value: '۵۸.۵٪' },
          { label: 'نرخ تکمیل فرم پرداخت', value: '۷۸.۲٪' },
          { label: 'نرخ موفقیت درگاه شاپرک', value: '۸۹.۴٪' },
        ],
        insights: [
          'ریزش عمده سشن‌ها در مرحله ورود رمز پویا (OTP) رخ می‌دهد.',
          'تلاش‌های مجدد (Retry) تا ۳۲٪ از سشن‌های ناموفق اولیه را نجات داده‌اند.',
        ],
        actionRecommendation: 'استفاده از هدایت خودکار به پایدارترین درگاه (Smart Routing) را در تنظیمات فعال نگه دارید.'
      });
    } else if (type === 'sessions') {
      setActiveDeepDive({
        title: 'کل قصد خریدهای ثبت‌شده (Sessions)',
        value: kpis.total_sessions ? Number(kpis.total_sessions).toLocaleString('fa-IR') : '۰',
        subtitle: 'تعداد سشن‌های یکتای ورودی',
        category: 'sessions',
        descriptionFa: 'تعداد کل تلاش‌های کاربران برای ورود به صفحه پرداخت زرین‌پال. هر سشن نشان‌دهنده یک مشتری آماده خرید است.',
        metricsBreakdown: [
          { label: 'سشن‌های تکمیل‌شده', value: `${kpis.verified_sessions || 0}` },
          { label: 'سشن‌های انصرافی خریدار', value: `${kpis.failed_sessions || 0}` },
          { label: 'میانگین تلاش برای هر سشن', value: '۱.۳ تلاش بانکی' },
        ],
        insights: [
          'ترافیک ورودی در روزهای دوشنبه و سه‌شنبه بیشترین حجم را دارد.',
        ],
        actionRecommendation: 'کمپین‌های تخفیفی را برای روزهای ابتدای هفته برنامه‌ریزی کنید.'
      });
    } else if (type === 'lost') {
      setActiveDeepDive({
        title: 'فروش در معرض ریزش (Lost GMV)',
        value: kpis.lost_gmv_formatted || '۰ ریال',
        subtitle: `${kpis.failed_sessions ? Number(kpis.failed_sessions).toLocaleString('fa-IR') : 0} سشن ناموفق`,
        category: 'lost',
        descriptionFa: 'ارزش ریالی سبدهای خریدی که به دلیل انصراف کاربر، خطای کارت یا اختلال درگاه بانکی به سرانجام نرسیده‌اند و بخش بزرگی از آن‌ها قابل بازگشت است.',
        metricsBreakdown: [
          { label: 'ریزش ناشی از اختلال شبکه بانکی', value: '۴۵٪ مبالغ' },
          { label: 'انصراف کاربر در صفحه درگاه', value: '۳۵٪ مبالغ' },
          { label: 'موجودی ناکافی و خطای رمز', value: '۲۰٪ مبالغ' },
        ],
        insights: [
          'با ارسال پیامک بازگشت سبد خرید تا ۲۰ دقیقه پس از انصراف، ۲۵٪ مبالغ قابل بازیابی هستند.',
        ],
        actionRecommendation: 'ارسال خودکار پیامک یادآوری سبد خرید معلق به همراه لینک پرداخت مستقیم را فعال کنید.'
      });
    }
  };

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
            خلاصه وضعیت فروشگاه و شاخص‌های کلیدی در یک نگاه (جهت مشاهده تحلیل‌های عمیق روی هر کارت کلیک کنید)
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

      {/* Interactive KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div 
          onClick={() => handleCardClick('gmv')}
          className="cursor-pointer group relative transform transition-all duration-200 hover:-translate-y-1"
        >
          <KPICard
            title="حجم کل فروش موفق (GMV)"
            value={kpis.verified_gmv_formatted || '۰ ریال'}
            icon={DollarSign}
            subtitle={`معادل ${kpis.verified_gmv_toman || '۰ تومان'}`}
          />
          <div className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity bg-blue-50 dark:bg-blue-900/30 p-1.5 rounded-lg text-zarinpal-blue text-[10px] font-bold flex items-center gap-1">
            <MousePointerClick className="w-3.5 h-3.5" />
            <span>جزئیات</span>
          </div>
        </div>

        <div 
          onClick={() => handleCardClick('conversion')}
          className="cursor-pointer group relative transform transition-all duration-200 hover:-translate-y-1"
        >
          <KPICard
            title="نرخ تبدیل سشن‌ها"
            value={`${kpis.conversion_rate_percent || 0}٪`}
            icon={CheckCircle2}
            trend={{
              value: `${kpis.verified_sessions ? Number(kpis.verified_sessions).toLocaleString('fa-IR') : 0} سشن موفق`,
              isPositive: (kpis.conversion_rate_percent || 0) >= 50,
            }}
          />
          <div className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity bg-blue-50 dark:bg-blue-900/30 p-1.5 rounded-lg text-zarinpal-blue text-[10px] font-bold flex items-center gap-1">
            <MousePointerClick className="w-3.5 h-3.5" />
            <span>جزئیات</span>
          </div>
        </div>

        <div 
          onClick={() => handleCardClick('sessions')}
          className="cursor-pointer group relative transform transition-all duration-200 hover:-translate-y-1"
        >
          <KPICard
            title="کل قصد خریدهای ثبت‌شده"
            value={kpis.total_sessions ? Number(kpis.total_sessions).toLocaleString('fa-IR') : '۰'}
            icon={TrendingUp}
            subtitle="تعداد سشن‌های یکتا در سیستم"
          />
          <div className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity bg-blue-50 dark:bg-blue-900/30 p-1.5 rounded-lg text-zarinpal-blue text-[10px] font-bold flex items-center gap-1">
            <MousePointerClick className="w-3.5 h-3.5" />
            <span>جزئیات</span>
          </div>
        </div>

        <div 
          onClick={() => handleCardClick('lost')}
          className="cursor-pointer group relative transform transition-all duration-200 hover:-translate-y-1"
        >
          <KPICard
            title="فروش در معرض ریزش"
            value={kpis.lost_gmv_formatted || '۰ ریال'}
            icon={AlertTriangle}
            trend={{
              value: `${kpis.failed_sessions ? Number(kpis.failed_sessions).toLocaleString('fa-IR') : 0} سشن ناموفق`,
              isPositive: false,
            }}
          />
          <div className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity bg-rose-50 dark:bg-rose-900/30 p-1.5 rounded-lg text-rose-500 text-[10px] font-bold flex items-center gap-1">
            <MousePointerClick className="w-3.5 h-3.5" />
            <span>جزئیات</span>
          </div>
        </div>
      </div>

      {/* Visual Analytics Row: Donut Chart + Hourly Trend */}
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

      {/* Deep Dive Modal */}
      <DeepDiveModal
        isOpen={!!activeDeepDive}
        onClose={() => setActiveDeepDive(null)}
        data={activeDeepDive}
      />
    </div>
  );
}
