'use client';

import { useState } from 'react';
import { AlertTriangle, TrendingUp, Users, RefreshCw, HelpCircle, ArrowLeft } from 'lucide-react';
import { OpportunityCard, formatToman } from '@shared/types';
import { TraceabilityModal } from './TraceabilityModal';

interface OpportunityCardItemProps {
  card: OpportunityCard;
}

export function OpportunityCardItem({ card }: OpportunityCardItemProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getSeverityBadge = () => {
    switch (card.severity) {
      case 'CRITICAL':
        return {
          bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
          icon: AlertTriangle,
          label: 'خطر فوری درآمدی',
        };
      case 'WARNING':
        return {
          bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
          icon: TrendingUp,
          label: 'پتانسیل رشد فروش',
        };
      case 'SUCCESS':
        return {
          bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
          icon: TrendingUp,
          label: 'ساعات طلایی فروش',
        };
      default:
        return {
          bg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30',
          icon: Users,
          label: 'تحلیل رفتار مشتریان',
        };
    }
  };

  const badge = getSeverityBadge();
  const Icon = badge.icon;

  return (
    <>
      <div className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-lg transition-all duration-200 flex flex-col justify-between space-y-4">
        <div>
          {/* Header & Severity Badge */}
          <div className="flex items-center justify-between gap-3 mb-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${badge.bg}`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{badge.label}</span>
            </span>

            {/* Financial Impact Tag */}
            {card.financial_impact_irr > 0 && (
              <div className="text-left">
                <div className="text-[10px] text-slate-400 font-medium">اثر مالی قابل بهبود:</div>
                <div className="text-sm font-bold text-emerald-400 dir-rtl">
                  {card.financial_impact_formatted}
                </div>
                <div className="text-[11px] text-slate-500 font-medium">
                  ({formatToman(card.financial_impact_irr)})
                </div>
              </div>
            )}
          </div>

          {/* 1. Observation (عنوان رخداد) */}
          <h3 className="font-bold text-slate-100 text-base leading-snug mb-2">{card.title}</h3>
          <p className="text-xs text-slate-300 leading-relaxed mb-4">{card.observation}</p>

          {/* 2. Recommended Action (اقدام اجرایی پیشنهادی) */}
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            <div className="text-xs font-semibold text-yellow-500 flex items-center gap-1.5">
              <span>💡 اقدام اجرایی پیشنهادی:</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{card.recommended_action}</p>
          </div>
        </div>

        {/* 5. Traceability Button */}
        <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-medium transition group"
          >
            <HelpCircle className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
            <span>چرا این را می‌بینم؟ / مشاهده شواهد</span>
          </button>

          <span className="text-[11px] text-slate-500 font-mono">ID: {card.opportunity_id.slice(-6)}</span>
        </div>
      </div>

      <TraceabilityModal card={card} isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
}
