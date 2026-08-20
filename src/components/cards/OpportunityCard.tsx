import { ArrowLeft, CheckCircle2, AlertTriangle, TrendingUp, Sparkles, Activity } from 'lucide-react';
import { useState } from 'react';
import { TraceabilityModal } from '../common/TraceabilityModal';

export function OpportunityCard({ opp }: { opp: any }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getSeverityStyles = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return {
          badge: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
          icon: AlertTriangle,
          iconColor: 'text-rose-500',
        };
      case 'HIGH':
        return {
          badge: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
          icon: Activity,
          iconColor: 'text-orange-500',
        };
      default:
        return {
          badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
          icon: TrendingUp,
          iconColor: 'text-emerald-500',
        };
    }
  };

  const styles = getSeverityStyles(opp.severity);
  const Icon = styles.icon;

  return (
    <>
      <div className="group relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between">
        
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 ${styles.iconColor}`}>
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm leading-tight mb-1">
                {opp.title_fa}
              </h3>
              <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border ${styles.badge}`}>
                {opp.severity === 'CRITICAL' ? 'بحرانی' : opp.severity === 'HIGH' ? 'اهمیت بالا' : 'فرصت رشد'}
              </span>
            </div>
          </div>
        </div>

        {/* Observation & Evidence */}
        <div className="space-y-4 mb-6">
          <div>
            <p className="text-[11px] font-bold text-slate-400 mb-1">رخداد شناسایی‌شده (Observation)</p>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              {opp.observation_fa}
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
            <p className="text-[11px] font-bold text-slate-400 mb-1">شواهد آماری (Evidence)</p>
            <p className="text-sm font-mono font-semibold text-zarinpal-blue">
              {opp.evidence_fa}
            </p>
          </div>
        </div>

        {/* Financial Impact & Action */}
        <div className="space-y-5 mb-6 border-t border-slate-100 dark:border-slate-800 pt-5">
          <div>
            <p className="text-[11px] font-bold text-slate-400 mb-1">اثر مالی (Business Impact)</p>
            <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono flex items-center gap-2">
              <span>{opp.impact_fa}</span>
              <Sparkles className="w-4 h-4 opacity-70" />
            </div>
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 mb-1.5">اقدام پیشنهادی هوش مصنوعی (Action)</p>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-zarinpal-blue mt-0.5 shrink-0" />
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-semibold">
                {opp.action_fa}
              </p>
            </div>
          </div>
        </div>

        {/* Traceability Button */}
        <button
          onClick={() => setIsModalOpen(true)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition group-hover:bg-zarinpal-blue group-hover:text-white"
        >
          <span>مشاهده منبع داده و ردیابی محاسبات</span>
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>

      <TraceabilityModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={opp.title_fa} evidence={opp.traceability}
      />
    </>
  );
}
