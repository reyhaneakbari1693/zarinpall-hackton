'use client';

import { useState, useEffect } from 'react';
import { Users, Crown, Heart, AlertTriangle, UserCheck } from 'lucide-react';
import { RFMCustomerGroup, formatIRR } from '@shared/types';

export default function CustomersPage() {
  const [segments, setSegments] = useState<RFMCustomerGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/customers/rfm')
      .then((res) => res.json())
      .then((data) => {
        setSegments(data.segments || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const getSegmentIcon = (id: string) => {
    switch (id) {
      case 'champions':
        return Crown;
      case 'loyal':
        return Heart;
      case 'at_risk':
        return AlertTriangle;
      default:
        return UserCheck;
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-slate-400 animate-pulse">در حال استخراج الگوی خوشه‌بندی RFM...</div>;
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="border-b border-slate-800 pb-5">
        <h1 className="text-2xl font-extrabold text-slate-100 flex items-center gap-3">
          <Users className="w-6 h-6 text-purple-500" />
          <span>ماتریس رفتارسنجی و ارزش مشتریان (RFM Segmentation)</span>
        </h1>
        <p className="text-slate-400 text-xs mt-1">
          بخش‌بندی خودکار خریداران بر اساس تازگی خرید (Recency)، بسامد (Frequency) و ارزش ریالی (Monetary)
        </p>
      </div>

      {/* Segment Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {segments.map((seg) => {
          const Icon = getSegmentIcon(seg.segment_id);

          return (
            <div
              key={seg.segment_id}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h2 className="font-bold text-slate-100 text-base">{seg.segment_name_fa}</h2>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-semibold">
                    {seg.customer_count} خریدار
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 text-xs mb-4">
                  <div>
                    <span className="text-slate-400 block">مجموع فروش:</span>
                    <strong className="text-emerald-400 font-bold">{formatIRR(seg.total_revenue_irr)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">میانگین تکرار خرید:</span>
                    <strong className="text-slate-100 font-bold">{seg.avg_frequency} بار</strong>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-purple-500/5 border border-purple-500/20 text-xs space-y-1">
                <span className="font-semibold text-purple-400 block">💡 سناریوی پیشنهادی برای این سگمنت:</span>
                <p className="text-slate-300 leading-relaxed">{seg.recommended_action_fa}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
