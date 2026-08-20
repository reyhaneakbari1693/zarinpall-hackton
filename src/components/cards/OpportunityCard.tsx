'use client';

import { useState } from 'react';
import { ArrowLeft, CheckCircle2, AlertTriangle, TrendingUp, Sparkles, Activity, ShieldCheck, ChevronLeft, DollarSign } from 'lucide-react';
import { TraceabilityModal } from '../common/TraceabilityModal';

export function OpportunityCard({ opp }: { opp: any }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getSeverityStyles = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return {
          badge: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
          badgeText: 'اولویت بحرانی',
          icon: AlertTriangle,
          iconColor: 'text-rose-500',
          borderAccent: 'border-r-4 border-r-rose-500',
        };
      case 'HIGH':
        return {
          badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
          badgeText: 'اولویت بالا',
          icon: Activity,
          iconColor: 'text-amber-500',
          borderAccent: 'border-r-4 border-r-amber-500',
        };
      default:
        return {
          badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
          badgeText: 'فرصت رشد درآمد',
          icon: TrendingUp,
          iconColor: 'text-emerald-500',
          borderAccent: 'border-r-4 border-r-emerald-500',
        };
    }
  };

  const styles = getSeverityStyles(opp.severity);
  const Icon = styles.icon;

  return (
    <>
      <div className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 ${styles.borderAccent} rounded-3xl p-6 sm:p-7 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between space-y-6 font-vazirmatn`}>
        
        {/* Header with Title and Impact Pill */}
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 ${styles.iconColor} shadow-inner`}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${styles.badge} mb-1`}>
                  {styles.badgeText}
                </span>
                <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-base leading-snug">
                  {opp.title_fa}
                </h3>
              </div>
            </div>
          </div>

          {/* Financial Impact Banner */}
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4" />
              ظرفیت نجات یا رشد مالی:
            </span>
            <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono">
              {opp.impact_fa}
            </span>
          </div>
        </div>

        {/* 1. Observation (رخداد تجاری) */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            ۱. شرح رخداد و گلوگاه شناسایی‌شده (Observation)
          </span>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
            {opp.observation_fa}
          </p>
        </div>

        {/* 2. Evidence (شواهد آماری دقیق) */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
          <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-zarinpal-blue" />
            ۲. شواهد عددی مستند (Evidence)
          </span>
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 font-mono leading-relaxed">
            {opp.evidence_fa}
          </p>
        </div>

        {/* 3. Recommended Action Plan (برنامه اقدام اجرایی) */}
        <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-zarinpal-gold" />
            ۳. اقدام پیشنهادی هوش مصنوعی (Action Plan)
          </span>
          <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30">
            <CheckCircle2 className="w-4 h-4 text-zarinpal-blue shrink-0 mt-0.5" />
            <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-semibold">
              {opp.action_fa}
            </p>
          </div>
        </div>

        {/* 4. Traceability & Evidence Trigger */}
        <div className="pt-2">
          <button
            onClick={() => setIsModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-zarinpal-blue hover:text-white text-slate-700 dark:text-slate-300 text-xs font-bold transition duration-200 shadow-sm group"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-500 group-hover:text-white transition-colors" />
            <span>مشاهده مستندات و نمونه تراکنش‌ها</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      <TraceabilityModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={opp.title_fa}
        evidence={opp.traceability}
      />
    </>
  );
}
