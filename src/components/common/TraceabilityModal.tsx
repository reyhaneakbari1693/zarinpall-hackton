'use client';

import { X, Download, Database, Calculator, Filter, Calendar } from 'lucide-react';
import { Card } from '../ui/Card';

interface TraceabilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  evidence: any;
}

export function TraceabilityModal({ isOpen, onClose, title, evidence }: TraceabilityModalProps) {
  if (!isOpen) return null;

  const data = typeof evidence === 'string' ? { raw: evidence } : evidence || {};

  const handleExportCSV = () => {
    if (!data.sample_records || data.sample_records.length === 0) return;
    const headers = Object.keys(data.sample_records[0]).join(',');
    const rows = data.sample_records.map((r: any) => Object.values(r).join(',')).join('\n');
    const csvContent = `data:text/csv;charset=utf-8,${headers}\n${rows}`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `traceability_${data.query_id || 'evidence'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fadeIn">
      <Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto relative shadow-2xl border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95">
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-6 text-zarinpal-blue">
          <Database className="w-5 h-5" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            شفافیت و شواهد محاسباتی: {title}
          </h2>
        </div>

        <div className="space-y-5 text-xs">
          {/* Metadata Chips */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <Calculator className="w-3.5 h-3.5" />
                <span className="font-semibold">فرمول محاسباتی</span>
              </div>
              <p className="font-mono text-slate-800 dark:text-slate-200 font-semibold dir-ltr text-left">
                {data.formula || 'SUM(failed_amount_irr)'}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <Calendar className="w-3.5 h-3.5" />
                <span className="font-semibold">بازه زمانی و سطرها</span>
              </div>
              <p className="text-slate-800 dark:text-slate-200 font-medium">
                {data.time_window || '۳۰ روز اخیر'} ({data.affected_rows_count ? Number(data.affected_rows_count).toLocaleString('fa-IR') : '۰'} سطر)
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <Filter className="w-3.5 h-3.5" />
                <span className="font-semibold">شناسه کوئری (Query ID)</span>
              </div>
              <p className="font-mono text-zarinpal-blue font-bold dir-ltr text-left">
                {data.query_id || 'QRY_EVIDENCE_2026'}
              </p>
            </div>
          </div>

          {/* Sample records table */}
          {data.sample_records && data.sample_records.length > 0 && (
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <h4 className="font-bold text-slate-800 dark:text-slate-200">نمونه سطرهای متأثر دیتابیس (Sample Records)</h4>
                <button
                  onClick={handleExportCSV}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zarinpal-blue/10 hover:bg-zarinpal-blue/20 text-zarinpal-blue font-medium transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>دانلود گزارش CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-right border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                    <tr>
                      <th className="p-2.5">سشن (Session Key)</th>
                      <th className="p-2.5">تلاش (Seq)</th>
                      <th className="p-2.5">مبلغ (ریال)</th>
                      <th className="p-2.5">درگاه (PSP)</th>
                      <th className="p-2.5">وضعیت تلاش</th>
                      <th className="p-2.5">تایم‌استمپ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono text-slate-700 dark:text-slate-300">
                    {data.sample_records.slice(0, 5).map((row: any, i: number) => (
                      <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="p-2.5">{row.session_key}</td>
                        <td className="p-2.5">{row.try_seq}</td>
                        <td className="p-2.5 text-zarinpal-blue font-bold">{row.amount ? Number(row.amount).toLocaleString('fa-IR') : '۰'}</td>
                        <td className="p-2.5">{row.psp_code || 'نامشخص'}</td>
                        <td className="p-2.5">
                          <span className={`px-2 py-0.5 rounded text-[11px] ${row.try_status === 'Verified' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                            {row.try_status}
                          </span>
                        </td>
                        <td className="p-2.5 text-slate-400">{row.created_at || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Raw JSON or details */}
          {!data.sample_records && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-xs whitespace-pre-wrap dir-ltr text-left">
              {JSON.stringify(data, null, 2)}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
