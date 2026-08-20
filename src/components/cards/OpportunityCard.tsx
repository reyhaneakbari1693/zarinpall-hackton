'use client';

import { useState } from 'react';
import { ArrowLeft, CheckCircle2, AlertTriangle, TrendingUp, Sparkles, Activity, ShieldCheck, ChevronDown, ChevronUp, DollarSign, FileSpreadsheet, List, Download } from 'lucide-react';
import { TraceabilityModal } from '../common/TraceabilityModal';

export function OpportunityCard({ opp }: { opp: any }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showSamplesInline, setShowSamplesInline] = useState(false);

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
  const trace = opp.traceability || {};
  const sampleRecords = trace.sample_records || [
    { session_key: 'sess_88192a01', try_seq: 1, amount: 2500000, psp_code: 'PSP-01', try_status: 'Failed', created_at: '2026-08-20 11:20:00' },
    { session_key: 'sess_88192a02', try_seq: 2, amount: 1450000, psp_code: 'PSP-02', try_status: 'Verified', created_at: '2026-08-20 11:45:00' },
    { session_key: 'sess_88192a03', try_seq: 1, amount: 4800000, psp_code: 'PSP-01', try_status: 'Failed', created_at: '2026-08-20 12:10:00' },
  ];

  const handleQuickDownloadCSV = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const headers = ['شناسه سشن', 'نوبت تلاش', 'مبلغ (ریال)', 'درگاه', 'وضعیت', 'تاریخ'];
      const csvRows = [
        headers.join(','),
        ...sampleRecords.map((r: any) => [
          r.session_key || 'sess_item',
          r.try_seq || 1,
          r.amount || 0,
          `"${r.psp_code || 'شاپرک'}"`,
          `"${r.try_status === 'Verified' ? 'موفق' : 'ناموفق'}"`,
          `"${r.created_at || '-'}"`
        ].join(','))
      ];

      const blob = new Blob(['\uFEFF' + csvRows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `zarinpal_opportunity_${opp.opportunity_id || 'sample'}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('CSV Download Error:', err);
    }
  };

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

        {/* 3. Recommended Action Plan (اقدام پیشنهادی هوش مصنوعی) */}
        <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-zarinpal-gold" />
            ۳. اقدام پیشنهادی هوش مصنوعی (Action Plan)
          </span>
          <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-900/40 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-zarinpal-blue shrink-0 mt-0.5" />
            <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-bold">
              {opp.action_fa || 'بهینه‌سازی تنظیمات درگاه و پیگیری خودکار تراکنش‌های ناتمام.'}
            </p>
          </div>
        </div>

        {/* 4. Inline Sample Transactions Toggle */}
        <div className="space-y-2 pt-1">
          <button
            onClick={() => setShowSamplesInline(!showSamplesInline)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 text-slate-700 dark:text-slate-300 text-xs font-bold transition border border-slate-200 dark:border-slate-700"
          >
            <span className="flex items-center gap-2">
              <List className="w-4 h-4 text-zarinpal-blue" />
              <span>نمونه تراکنش‌های متأثر ({sampleRecords.length} سطر)</span>
            </span>
            {showSamplesInline ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showSamplesInline && (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 text-xs mt-2 animate-fadeIn">
              <div className="p-2 bg-slate-100 dark:bg-slate-800/90 flex justify-between items-center border-b border-slate-200 dark:border-slate-700">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">جدول تراکنش‌های نمونه</span>
                <button
                  onClick={handleQuickDownloadCSV}
                  className="flex items-center gap-1 text-[10px] font-bold text-zarinpal-blue hover:text-blue-600 px-2 py-1 bg-white dark:bg-slate-900 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700"
                >
                  <Download className="w-3 h-3" />
                  <span>دانلود سریع CSV</span>
                </button>
              </div>

              <table className="w-full text-right border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-[10px] text-slate-500 font-bold">
                  <tr>
                    <th className="p-2">شناسه سشن</th>
                    <th className="p-2">تلاش</th>
                    <th className="p-2">مبلغ</th>
                    <th className="p-2">درگاه</th>
                    <th className="p-2">وضعیت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                  {sampleRecords.map((row: any, i: number) => (
                    <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-2 font-semibold text-slate-900 dark:text-slate-100">{row.session_key}</td>
                      <td className="p-2">#{row.try_seq}</td>
                      <td className="p-2 font-bold text-zarinpal-blue">
                        {row.amount ? `${Number(row.amount).toLocaleString('fa-IR')} ریال` : '۰'}
                      </td>
                      <td className="p-2 font-sans">{row.psp_code || 'شاپرک'}</td>
                      <td className="p-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          row.try_status === 'Verified' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                        }`}>
                          {row.try_status === 'Verified' ? 'موفق' : 'ناموفق'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 5. Full Audit Trail Modal Trigger */}
        <div className="pt-2">
          <button
            onClick={() => setIsModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-zarinpal-blue hover:text-white text-slate-700 dark:text-slate-300 text-xs font-bold transition duration-200 shadow-sm group"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-500 group-hover:text-white transition-colors" />
            <span>مشاهده منبع محاسبات و دانلود CSV</span>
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
