'use client';

import { useState, useEffect } from 'react';
import { Users, RefreshCw, Award, HeartHandshake, Sparkles, UserX, ArrowLeft } from 'lucide-react';
import { Card } from '../../../../components/ui/Card';
import { LoadingSpinner } from '../../../../components/ui/LoadingSpinner';
import { DateRangePicker, DateRange } from '../../../../components/dashboard/DateRangePicker';
import { EmptyStateAlert } from '../../../../components/common/EmptyStateAlert';
import { apiJson } from '../../../../lib/api';
import { CustomPieTooltip } from '../../../../components/common/CustomChartTooltip';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';

export default function CustomersPage() {
  const [rfmData, setRfmData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRange, setSelectedRange] = useState<DateRange>({ id: '30d', label: '۳۰ روز گذشته' });

  const fetchRFMData = (range = selectedRange) => {
    setLoading(true);
    let q = `period=${range.id}`;
    if (range.id === 'custom' && range.startDate && range.endDate) {
      q += `&start_date=${encodeURIComponent(range.startDate)}&end_date=${encodeURIComponent(range.endDate)}`;
    }

    apiJson(`/api/customers/rfm?${q}`)
      .then((data) => {
        setRfmData(data.segments || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchRFMData(selectedRange);
  }, [selectedRange]);

  if (loading) {
    return <LoadingSpinner text="در حال اجرای الگوریتم سگمنت‌بندی RFM، تحلیل رفتارسنجی و خوشه‌بندی مشتریان..." />;
  }

  const hasData = rfmData.length > 0;

  const pieData = rfmData.map((s) => ({
    name: s.name_fa,
    value: s.customer_count || 0,
    color: s.color_hex,
  }));
  const coreSegments = rfmData.filter((segment) => ['champions', 'loyal'].includes(segment.segment_id));
  const totalRevenue = rfmData.reduce((sum, segment) => sum + Number(segment.total_revenue_irr || 0), 0);
  const coreRevenue = coreSegments.reduce((sum, segment) => sum + Number(segment.total_revenue_irr || 0), 0);
  const coreCustomerShare = coreSegments.reduce((sum, segment) => sum + Number(segment.percentage || 0), 0);
  const coreRevenueShare = totalRevenue ? (coreRevenue / totalRevenue) * 100 : 0;

  const getSegmentIcon = (id: string) => {
    switch (id) {
      case 'champions': return <Award className="w-5 h-5 text-emerald-500" />;
      case 'loyal': return <HeartHandshake className="w-5 h-5 text-blue-500" />;
      case 'promising': return <Sparkles className="w-5 h-5 text-amber-500" />;
      default: return <UserX className="w-5 h-5 text-rose-500" />;
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-vazirmatn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Users className="w-6 h-6 text-zarinpal-blue" />
            <span>رفتارسنجی و خوشه‌بندی مشتریان (RFM Segmentation)</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            بخش‌بندی خریداران بر اساس تازگی، فرکانس و ارزش سبد خرید جهت وفادارسازی و جلوگیری از ریزش
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DateRangePicker
            selectedRange={selectedRange}
            onRangeChange={(range) => setSelectedRange(range)}
          />

          <button
            onClick={() => fetchRFMData(selectedRange)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
            <span>محاسبه مجدد</span>
          </button>
        </div>
      </div>

      {!hasData ? (
        <EmptyStateAlert
          startDate={selectedRange.startDate}
          endDate={selectedRange.endDate}
          onResetRange={() => setSelectedRange({ id: '30d', label: '۳۰ روز گذشته' })}
        />
      ) : (
        <>
          {/* Donut Share + Summary Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <Card className="shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                توزیع جمعیتی خوشه‌های مشتریان
              </h3>

              <div className="h-60 w-full flex items-center justify-center relative" dir="ltr">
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
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomPieTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-1.5 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                {rfmData.map((s, idx) => (
                  <div key={idx} className="flex justify-between items-center text-[11px]">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color_hex }} />
                      <span>{s.name_fa}</span>
                    </div>
                    <span className="font-mono font-bold text-slate-600 dark:text-slate-300">
                      {s.percentage}٪ ({Number(s.customer_count).toLocaleString('fa-IR')} کاربر)
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Strategic Insight Card */}
            <Card className="lg:col-span-2 shadow-xl space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-zarinpal-gold" />
                  <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                    بینش و راهکار استراتژیک مدیریت مشتریان
                  </h3>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  مشتریان طلایی و وفادار <strong className="text-emerald-600 dark:text-emerald-400">{coreRevenueShare.toLocaleString('fa-IR', { maximumFractionDigits: 1 })}٪ از فروش موفق</strong> را ایجاد کرده‌اند و {coreCustomerShare.toLocaleString('fa-IR', { maximumFractionDigits: 1 })}٪ از خریداران شناسایی‌شده را تشکیل می‌دهند.
                </p>
                <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                  <strong className="block font-bold">اقدام اولویت‌دار جهت رشد فروش:</strong>
                  <span>
                    برای بخش مشتریان مستعد رشد (Promising)، کمپین‌های هدفمند تخفیف پلکانی روی سشن‌های دوم به بعد فعال نمایید تا سریع‌تر به سطح مشتریان وفادار ارتقا یابند.
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
                <span className="text-slate-500">واحد محاسبات دیتابیس: بر مبنای کلید کارت پرداخت‌کننده (Payer Card Key)</span>
              </div>
            </Card>
          </div>

          {/* Detailed Cards for Each RFM Segment */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {rfmData.map((segment) => (
              <Card key={segment.segment_id} className="shadow-xl space-y-4 border-t-4" style={{ borderTopColor: segment.color_hex }}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800">
                      {getSegmentIcon(segment.segment_id)}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{segment.name_fa}</h3>
                      <span className="text-[11px] text-slate-500">{segment.description}</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {segment.badge}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <span className="text-slate-400 block text-[10px] mb-0.5">جمعیت بخش</span>
                    <strong className="text-sm font-black text-slate-900 dark:text-slate-100 font-mono">
                      {Number(segment.customer_count).toLocaleString('fa-IR')} خریدار
                    </strong>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <span className="text-slate-400 block text-[10px] mb-0.5">درآمد ایجادشده</span>
                    <strong className="text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono">
                      {segment.total_revenue_formatted}
                    </strong>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
