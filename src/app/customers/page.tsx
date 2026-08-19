'use client';

import { useState, useEffect } from 'react';
import { Users, Star, Clock, ShoppingBag, Award, RefreshCw, ArrowUpRight } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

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

  if (loading) {
    return <LoadingSpinner text="در حال پردازش ماتریس خوشه‌بندی RFM مشتریان..." />;
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Users className="w-6 h-6 text-zarinpal-blue" />
            <span>رفتارسنجی و خوشه‌بندی مشتریان (RFM Analytics)</span>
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
