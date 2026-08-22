'use client';

import { useState, useEffect } from 'react';
import { Lightbulb, Filter, RefreshCw, Sparkles, Calendar } from 'lucide-react';
import { OpportunityCard } from '../../../components/cards/OpportunityCard';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { DateRangePicker, DateRange } from '../../../components/dashboard/DateRangePicker';
import { EmptyStateAlert } from '../../../components/common/EmptyStateAlert';
import { apiJson } from '../../../lib/api';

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

    apiJson(url)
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
            <span>فرصت‌ها و اقدامات هوشمند تجاری (Smart Opportunities & Actions)</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            تحلیل مستند تراکنش‌ها، شناسایی گلوگاه‌های افت تبدیل و ارائه راهکارهای عملیاتی جهت افزایش درآمد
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
            <span>تحلیل مجدد بازه</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
        <Filter className="w-4 h-4 text-slate-400 mr-1" />
        {[
          { id: 'ALL', label: 'همه فرصت‌ها' },
          { id: 'CRITICAL', label: 'بسیار مهم (Critical)' },
          { id: 'HIGH', label: 'اولویت بالا (High)' },
          { id: 'MEDIUM', label: 'اولویت متوسط (Medium)' },
        ].map((btn) => (
          <button
            key={btn.id}
            onClick={() => setFilter(btn.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              filter === btn.id
                ? 'bg-zarinpal-blue text-white shadow-md shadow-blue-500/20'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* When Empty */}
      {opportunities.length === 0 ? (
        <EmptyStateAlert
          startDate={selectedRange.startDate}
          endDate={selectedRange.endDate}
          title="هیچ فرصت یا تراکنشی در این بازه تاریخی یافت نشد"
          onResetRange={() => setSelectedRange({ id: '30d', label: '۳۰ روز گذشته' })}
        />
      ) : (
        /* Opportunities List */
        <div className="space-y-6">
          {filteredOpps.map((opp) => (
            <OpportunityCard key={opp.opportunity_id} opp={opp} />
          ))}
        </div>
      )}
    </div>
  );
}
