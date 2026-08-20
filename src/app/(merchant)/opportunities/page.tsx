'use client';

import { useState, useEffect } from 'react';
import { Lightbulb, Filter, RefreshCw, Sparkles, Calendar } from 'lucide-react';
import { OpportunityCard } from '../../../components/cards/OpportunityCard';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { DateRangePicker, DateRange } from '../../../components/dashboard/DateRangePicker';

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('ALL');
  const [selectedRange, setSelectedRange] = useState<DateRange>({ id: '30d', label: '۳۰ روز گذشته' });

  const fetchOpportunities = (range = selectedRange) => {
    setLoading(true);
    let url = `/api/opportunities?period=${range.id}`;
    if (range.id === 'custom' && range.startDate && range.endDate) {
      url += `&start_date=${encodeURIComponent(range.startDate)}&end_date=${encodeURIComponent(range.endDate)}`;
    }

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        setOpportunities(data.opportunities || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchOpportunities(selectedRange);
  }, [selectedRange]);

  if (loading) {
    return <LoadingSpinner text="در حال کاوش در داده‌ها و استخراج فرصت‌های سودآور برای بازه انتخابی..." />;
  }

  const filteredOpps = opportunities.filter((o) => filter === 'ALL' || o.severity === filter);

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-vazirmatn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Lightbulb className="w-6 h-6 text-zarinpal-gold" />
            <span>فرصت‌ها و اقدامات هوشمند (Actionable Opportunities)</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            هوش مصنوعی زرین‌پال با تحلیل الگوهای پرداخت، گلوگاه‌های پنهان را شناسایی و اقدامات سودآور با اثر مالی مستقیم پیشنهاد می‌دهد.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DateRangePicker
            selectedRange={selectedRange}
            onRangeChange={(range) => setSelectedRange(range)}
          />

          <button
            onClick={() => fetchOpportunities(selectedRange)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
            <span>بررسی مجدد</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
        <Filter className="w-4 h-4 text-slate-400 mr-1" />
        <span className="text-xs font-bold text-slate-500 ml-2 whitespace-nowrap">فیلتر اولویت:</span>
        {[
          { id: 'ALL', label: 'همه فرصت‌ها' },
          { id: 'CRITICAL', label: 'بحرانی (اثر مالی شدید)' },
          { id: 'HIGH', label: 'اهمیت بالا (بهبود جریان نقدینگی)' },
          { id: 'MEDIUM', label: 'فرصت رشد (بهبود نرخ تبدیل)' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-4 py-2 rounded-2xl text-xs font-bold transition whitespace-nowrap ${
              filter === f.id
                ? 'bg-zarinpal-blue text-white shadow-md shadow-blue-500/20'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Empty State */}
      {filteredOpps.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 border-dashed">
          <Sparkles className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-4" />
          <h3 className="text-base font-bold text-slate-700 dark:text-slate-300 mb-2">فرصتی برای این اولویت یافت نشد</h3>
          <p className="text-xs text-slate-500 max-w-sm">
            در بازه زمانی انتخابی، اقدام بحرانی جدیدی برای این دسته ثبت نشده است.
          </p>
        </div>
      ) : (
        /* Opportunity Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredOpps.map((opp: any) => (
            <OpportunityCard key={opp.opportunity_id} opp={opp} />
          ))}
        </div>
      )}
    </div>
  );
}
