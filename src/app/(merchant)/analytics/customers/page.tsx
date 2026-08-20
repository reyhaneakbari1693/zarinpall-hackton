'use client';

import { useState, useEffect } from 'react';
import { Users, Star, Clock, ShoppingBag, Award, RefreshCw, PieChart as PieIcon, ShieldCheck } from 'lucide-react';
import { Card } from '../../../../components/ui/Card';
import { LoadingSpinner } from '../../../../components/ui/LoadingSpinner';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';

const RFM_COLORS = ['#F59E0B', '#3B82F6', '#F43F5E', '#94A3B8'];

export default function CustomersPage() {
  const [segments, setSegments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRFM = () => {
    setLoading(true);
    fetch('/api/customers/rfm')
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
    fetchRFM();
  }, []);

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
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Users className="w-6 h-6 text-zarinpal-blue" />
            <span>رفتارسنجی و خوشه‌بندی مشتریان (RFM Customer Analytics)</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            بخش‌بندی خودکار خریداران بر اساس تازگی خرید (Recency)، تکرار (Frequency) و ارزش ریالی (Monetary)
          </p>
        </div>

        <button
          onClick={fetchRFM}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
          <span>به‌روزرسانی</span>
        </button>
      </div>

      {/* RFM Overview Row: Donut Chart + Action Strategy */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Donut Chart */}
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
                {totalCustomers}
              </span>
              <span className="text-[10px] text-slate-400 font-semibold">کل مشتریان شناسایی‌شده</span>
            </div>
          </div>

          <div className="space-y-1.5 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
            {segments.map((s, idx) => (
              <div key={idx} className="flex justify-between items-center">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: RFM_COLORS[idx % RFM_COLORS.length] }}
                  ></span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{s.segment_name_fa}</span>
                </div>
                <span className="font-mono text-slate-500 font-bold">{s.customer_count}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Strategy and Retention Card */}
        <Card className="lg:col-span-2 shadow-xl space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                استراتژی ارتقای ارزش دوره عمر مشتریان (LTV Optimization)
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              تحلیل ماتریس RFM به شما کمک می‌کند تا با ارسال پروموشن‌های زمان‌بندی‌شده، خریداران تک‌باره را به خریداران وفادار تبدیل کرده و مانع ریزش مشتریان پرخرج شوید.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-yellow-500/10 border border-yellow-500/20 space-y-1.5">
              <span className="font-bold text-yellow-600 dark:text-yellow-400 block">⭐ مشتریان طلایی (VIP)</span>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                ارائه پشتیبانی VIP و تخفیف‌های اختصاصی جهت حفظ خریدهای با ارزش ریالی سنگین.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 space-y-1.5">
              <span className="font-bold text-rose-500 block">⏰ مشتریان در معرض ریزش</span>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                ارسال پیامک یادآوری سبد خرید به همراه کد تخفیف بازگشت پیش از فراموشی برند.
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Segments Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {segments.map((seg, i) => {
          const { icon: Icon, color, bg } = getSegmentIcon(seg.segment_id);
          return (
            <Card key={i} hover className="flex flex-col justify-between shadow-xl">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-2.5 rounded-xl ${bg} ${color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    میانگین تکرار: {seg.avg_frequency}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-2">{seg.segment_name_fa}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                  {seg.recommended_action_fa}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-end text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">تعداد خریدار</span>
                  <span className="font-bold text-base text-slate-900 dark:text-slate-100 font-mono">
                    {seg.customer_count ? Number(seg.customer_count).toLocaleString('fa-IR') : '۰'}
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
