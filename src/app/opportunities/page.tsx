'use client';

import { useState, useEffect } from 'react';
import { OpportunityCard } from '../../components/cards/OpportunityCard';
import { TrendingUp, Filter, RefreshCw } from 'lucide-react';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('ALL');

  const fetchOpportunities = () => {
    setLoading(true);
    fetch('/api/opportunities')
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
    fetchOpportunities();
  }, []);

  const filteredOpps =
    filter === 'ALL' ? opportunities : opportunities.filter((o) => o.severity === filter);

  if (loading) {
    return <LoadingSpinner text="در حال دریافت فهرست فرصت‌ها از پایگاه داده..." />;
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header & Filter */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-zarinpal-blue" />
            <span>کاتالوگ جامع فرصت‌های رشد و هشدارها</span>
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            فهرست اولویت‌بندی‌شده اقدامات اجرایی همراه با شواهد ریاضی و اثر مالی ریالی
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchOpportunities}
            className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
          </button>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-zarinpal-blue text-slate-800 dark:text-slate-200"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="ALL">همه سطوح اولویت</option>
              <option value="CRITICAL">بحرانی (CRITICAL)</option>
              <option value="WARNING">هشدار (WARNING)</option>
              <option value="SUCCESS">موفقیت و رشد (SUCCESS)</option>
              <option value="INFO">اطلاعاتی (INFO)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Opportunities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredOpps.map((opp) => (
          <OpportunityCard key={opp.opportunity_id} opp={opp} />
        ))}
      </div>

      {filteredOpps.length === 0 && (
        <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <p className="text-slate-500 text-xs">موردی متناسب با فیلتر انتخاب‌شده یافت نشد.</p>
        </div>
      )}
    </div>
  );
}
