'use client';

import { useState } from 'react';
import { Card } from '../ui/Card';
import { Badge, Severity } from '../ui/Badge';
import { ArrowLeft, Database } from 'lucide-react';
import { TraceabilityModal } from '../common/TraceabilityModal';

export interface OpportunityProps {
  id?: string;
  opportunity_id?: string;
  title?: string;
  observation?: string;
  financialImpact?: string;
  financial_impact_formatted?: string;
  recommendedAction?: string;
  recommended_action?: string;
  severity?: Severity;
  traceability?: any;
  onTraceabilityClick?: () => void;
  opp?: any;
}

export function OpportunityCard(props: OpportunityProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [evidenceData, setEvidenceData] = useState<any>(null);

  const cardData = props.opp || props;
  const title = cardData.title || '';
  const observation = cardData.observation || '';
  const financialImpact = cardData.financial_impact_formatted || cardData.financialImpact || '';
  const recommendedAction = cardData.recommended_action || cardData.recommendedAction || '';
  const severity = (cardData.severity || 'INFO') as Severity;
  const trace = cardData.traceability;

  const handleOpenTrace = async () => {
    if (props.onTraceabilityClick) {
      props.onTraceabilityClick();
      return;
    }

    const queryId = trace?.query_id || 'QRY_EVIDENCE_2026';
    try {
      const res = await fetch(`/api/traceability/${queryId}`);
      const data = await res.json();
      setEvidenceData({
        ...trace,
        ...data,
      });
    } catch {
      setEvidenceData(trace || { query_id: queryId });
    }
    setModalOpen(true);
  };

  return (
    <>
      <Card hover className="flex flex-col h-full border-r-4 border-r-transparent hover:border-r-zarinpal-blue shadow-lg">
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 line-clamp-2">{title}</h3>
          <Badge severity={severity} />
        </div>

        <div className="space-y-3 flex-1 text-xs">
          <div>
            <h4 className="font-semibold text-slate-500 dark:text-slate-400 mb-1">🔴 عنوان و رخداد:</h4>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{observation}</p>
          </div>

          {financialImpact && (
            <div>
              <h4 className="font-semibold text-slate-500 dark:text-slate-400 mb-1">💰 اثر مالی:</h4>
              <p className="text-sm font-extrabold text-zarinpal-blue">{financialImpact}</p>
            </div>
          )}

          <div>
            <h4 className="font-semibold text-slate-500 dark:text-slate-400 mb-1">💡 اقدام اجرایی پیشنهادی:</h4>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{recommendedAction}</p>
          </div>
        </div>

        <button
          onClick={handleOpenTrace}
          className="mt-5 flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors text-xs font-semibold"
        >
          <Database className="w-3.5 h-3.5 text-zarinpal-blue" />
          <span>چرا این را می‌بینم؟ / مشاهده شواهد</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
      </Card>

      <TraceabilityModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={title}
        evidence={evidenceData || trace}
      />
    </>
  );
}
