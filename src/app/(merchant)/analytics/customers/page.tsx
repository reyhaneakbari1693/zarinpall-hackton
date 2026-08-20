'use client';

import { useState, useEffect } from 'react';
import { Users, Star, Clock, ShoppingBag, Award, RefreshCw, PieChart as PieIcon, ShieldCheck, Sparkles, UserPlus, HeartHandshake, AlertCircle } from 'lucide-react';
import { Card } from '../../../../components/ui/Card';
import { LoadingSpinner } from '../../../../components/ui/LoadingSpinner';
import { DateRangePicker, DateRange } from '../../../../components/dashboard/DateRangePicker';
import { CustomPieTooltip } from '../../../../components/common/CustomChartTooltip';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';

const RFM_COLORS = ['#F59E0B', '#3B82F6', '#F43F5E', '#94A3B8'];

const SEGMENT_CRITERIA_FA: Record<string, string> = {
  champions: 'معیار نام‌گذاری: خرید اخیر (R≥۴)، تکرار بالا (F≥۴) و ارزش مالی سنگین (M≥۴)',
  loyal: 'معیار نام‌گذاری: خریدهای مداوم (F≥۳) با ارزش متوسط به بالا در بازه ۳ ماهه',
  at_risk: 'معیار نام‌گذاری: عدم خرید در ۳۰ روز اخیر علیرغم سابقه خرید قبلی قابل توجه',
  one_timers: 'معیار نام‌گذاری: ثبت تنها ۱ سفارش موفق با پتانسیل تبدیل به مشتری دائمی',
};

export default function CustomersPage() {
  const [segments, setSegments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRange, setSelectedRange] = useState<DateRange>({ id: '30d', label: '۳۰ روز گذشته' });

  const fetchRFM = (range = selectedRange) => {
    setLoading(true);
    let q = `period=${range.id}`;
    if (range.id === 'custom' && range.startDate && range.endDate) {
      q += `&start_date=${encodeURIComponent(range.startDate)}&end_date=${encodeURIComponent(range.endDate)}`;
    }

    fetch(`/api/customers/rfm?${q}`)
      .then((res) => res.json())
      .then((data) => {
        setSegments(data.segments || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchRFM(selectedRange);
  }, [selectedRange]);

  if (loading) {
    return <LoadingSpinner text="در حال پردازش ماتریس خوشه‌بندی RFM مشتریان..." />;
  }

  const getSegmentIcon = (id: string) => {
    switch (id) {
      case 'champions':
        return { icon: Star, color: 'text-zarinpal-gold', bg: 'bg-yellow-500/10' };
      case 'loyal':
        return { icon: Award, color: 'text-zarinpal-blue', bg: 'bg-blue-500/10' };
      case 'at_risk':
        return { icon: Clock, color: 'text-rose-500', bg: 'bg-rose-500/10' };
      default:
        return { icon: ShoppingBag, color: 'text-slate-400', bg: 'bg-slate-500/10' };
    }
  };

  const pieData = segments.map((s) => ({
    name: s.segment_name_fa,
    value: s.customer_count || 1,
  }));

  const totalCustomers = segments.reduce((sum, s) => sum + (s.customer_count || 0), 0);

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-vazirmatn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Users className="w-6 h-6 text-zarinpal-blue" />
            <span>رفتارسنجی و خوشه‌بندی مشتریان (RFM Customer Analytics)</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            بخش‌بندی خودکار خریداران بر اساس تازگی خرید (Recency)، تکرار (Frequency) و ارزش ریالی (Monetary)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DateRangePicker
            selectedRange={selectedRange}
            onRangeChange={(range) => setSelectedRange(range)}
          />

          <button
            onClick={() => fetchRFM(selectedRange)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
            <span>به‌روزرسانی</span>
          </button>
        </div>
      </div>

      {/* RFM Overview Row: Donut Chart + Dedicated 4 Marketing Strategies */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Donut Chart with High Contrast Tooltip */}
        <Card className="shadow-xl space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-zarinpal-blue" />
              <span>ترکیب سگمنت‌های خریداران</span>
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
                    <Cell key={`cell-${index}`} fill={RFM_COLORS[index % RFM_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomPieTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-100 font-mono">
                {totalCustomers}
              </span>
              <span className="text-[10px] text-slate-400 font-semibold">کل مشتریان</span>
            </div>
          </div>

          <div className="space-y-1.5 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
            {segments.map((s, idx) => (
              <div key={idx} className="flex justify-between items-center text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: RFM_COLORS[idx % RFM_COLORS.length] }}
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{s.segment_name_fa}</span>
                </div>
                <span className="font-mono text-slate-500 font-bold">{s.customer_count} نفر</span>
              </div>
            ))}
          </div>
        </Card>

        {/* 4 Dedicated Marketing Strategy Cards */}
        <Card className="lg:col-span-2 shadow-xl space-y-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                استراتژی بازاریابی و ارتقای ارزش دوره عمر ۴ گروه مشتریان (LTV Marketing Strategy)
              </h2>
            </div>
            <span className="text-xs text-slate-400 font-bold">دستورالعمل‌های عملیاتی</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            {/* 1. Champions Strategy */}
            <div className="p-3.5 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4 text-yellow-500 shrink-0" />
                <span className="font-bold text-yellow-700 dark:text-yellow-400">۱. مشتریان طلایی و قهرمان (VIP)</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11px]">
                ارائه پشتیبانی VIP، دسترسی زودهنگام به محصولات جدید و تخفیف‌های اختصاصی جهت حفظ خریدهای سنگین و ایجاد وفاداری حداکثری.
              </p>
            </div>

            {/* 2. Loyal Strategy */}
            <div className="p-3.5 rounded-2xl bg-blue-500/10 border border-blue-500/20 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <HeartHandshake className="w-4 h-4 text-zarinpal-blue shrink-0" />
                <span className="font-bold text-blue-700 dark:text-blue-400">۲. مشتریان وفادار با پتانسیل رشد</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11px]">
                ارائه پیشنهادهای مکمل (Cross-sell) و بسته‌های خرید پرتعداد به همراه امتیازهای باشگاه مشتریان جهت تبدیل به خریدار طلایی.
              </p>
            </div>

            {/* 3. At Risk Strategy */}
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-rose-500 shrink-0" />
                <span className="font-bold text-rose-700 dark:text-rose-400">۳. مشتریان در معرض ریزش (Churn Risk)</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11px]">
                ارسال پیامک یادآوری سبد خرید همراه با کد تخفیف با مهلت زمانی ۴۸ ساعته جهت بازگرداندن مشتری پیش از فراموشی برند.
              </p>
            </div>

            {/* 4. One-timers Strategy */}
            <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="font-bold text-slate-800 dark:text-slate-200">۴. خریداران تازه‌وارد و تک‌باره</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11px]">
                ارسال پیامک نظرسنجی رضایت از خرید اول و ارائه کوپن تخفیف خرید دوم برای تثبیت تجربه مثبت خرید اولیه.
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Customer Segment Cards with Naming Reason & Criteria (Marketing copy removed) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {segments.map((seg, i) => {
          const { icon: Icon, color, bg } = getSegmentIcon(seg.segment_id);
          const criteriaText = SEGMENT_CRITERIA_FA[seg.segment_id] || 'معیار نام‌گذاری: شاخص‌های رفتاری تراکنش';

          return (
            <Card key={i} hover className="flex flex-col justify-between shadow-xl space-y-4">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-2.5 rounded-xl ${bg} ${color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    تکرار: {seg.avg_frequency} بار
                  </span>
                </div>

                <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mb-1">{seg.segment_name_fa}</h3>
                
                {/* Naming Reason and Criteria */}
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 font-medium leading-relaxed">
                  {criteriaText}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-end text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">تعداد خریدار</span>
                  <span className="font-bold text-base text-slate-900 dark:text-slate-100 font-mono">
                    {seg.customer_count ? Number(seg.customer_count).toLocaleString('fa-IR') : '۰'} نفر
                  </span>
                </div>
                <div className="text-left">
                  <span className="text-slate-400 block text-[11px]">ارزش خرید کل</span>
                  <span className="font-bold text-sm text-zarinpal-blue font-mono">
                    {seg.total_revenue_irr ? `${(seg.total_revenue_irr / 10000000).toFixed(1)} میلیون تومان` : '۰'}
                  </span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
