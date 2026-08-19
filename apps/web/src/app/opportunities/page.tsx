'use client';

import { useState, useEffect } from 'react';
import { Zap } from 'lucide-react';
import { OpportunityCard } from '@shared/types';
import { OpportunityCardItem } from '../../components/common/OpportunityCardItem';

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<OpportunityCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSeverity, setSelectedSeverity] = useState<string>('ALL');

  useEffect(() => {
    fetch('/api/opportunities')
      .then((res) => res.json())
      .then((data) => {
        setOpportunities(data.opportunities || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filteredOpps = opportunities.filter((o) => {
    if (selectedSeverity === 'ALL') return true;
    return o.severity === selectedSeverity;
  });

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100 flex items-center gap-3">
            <Zap className="w-6 h-6 text-yellow-500" />
            <span>کاتالوگ جامع فرصت‌ها و اقدامات هوشمند</span>
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            ارائه اقدامات شفاف، اولویت‌بندی‌شده و قابل ردیابی جهت ارتقای فروش و نرخ تبدیل
          </p>
        </div>

        {/* Severity Filter Tabs */}
        <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800 text-xs font-medium">
          {[
            { key: 'ALL', label: 'همه فرصت‌ها' },
            { key: 'CRITICAL', label: '🔴 ریسک فوری' },
            { key: 'WARNING', label: '🟠 پتانسیل رشد' },
            { key: 'SUCCESS', label: '🟢 ساعات طلایی' },
            { key: 'INFO', label: '🟣 رفتار مشتریان' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setSelectedSeverity(tab.key)}
              className={`px-3 py-1.5 rounded-lg transition ${
                selectedSeverity === tab.key
                  ? 'bg-blue-600 text-white font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 animate-pulse">در حال فراخوانی کاتالوگ فرصت‌ها...</div>
      ) : filteredOpps.length === 0 ? (
        <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 text-sm">
          هیچ فرصی در این فیلتر یافت نشد.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOpps.map((card) => (
            <OpportunityCardItem key={card.opportunity_id} card={card} />
          ))}
        </div>
      )}
    </div>
  );
}
