'use client';

import { useState, useEffect } from 'react';
import { X, FileText, Download, CheckCircle, Database, HelpCircle } from 'lucide-react';
import { OpportunityCard } from '@shared/types';

interface TraceabilityModalProps {
  card: OpportunityCard | null;
  isOpen: boolean;
  onClose: () => void;
}

export function TraceabilityModal({ card, isOpen, onClose }: TraceabilityModalProps) {
  const [sampleRows, setSampleRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && card) {
      setLoading(true);
      fetch(`/api/traceability/${card.traceability.query_id}`)
        .then((res) => res.json())
        .then((data) => {
          setSampleRows(data.sample_records || []);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [isOpen, card]);

  if (!isOpen || !card) return null;

  const downloadCSV = () => {
    if (sampleRows.length === 0) return;
    const headers = Object.keys(sampleRows[0]).join(',');
    const rows = sampleRows.map((r) => Object.values(r).join(',')).join('\n');
    const csvContent = 'data:text/csv;charset=utf-8,' + encodeURIComponent(headers + '\n' + rows);
    const link = document.createElement('a');
    link.setAttribute('href', csvContent);
    link.setAttribute('download', `evidence_${card.traceability.query_id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-100 text-lg">منبع داده و شواهد محاسباتی (Traceability)</h3>
              <p className="text-xs text-slate-400 mt-0.5">شناسه کوئری: <code className="bg-slate-800 px-1.5 py-0.5 rounded text-blue-300 font-mono">{card.traceability.query_id}</code></p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-xl transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Card Summary Banner */}
          <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
            <div className="text-xs text-slate-400 mb-1 font-medium">عنوان شاخص / رخداد:</div>
            <div className="font-semibold text-slate-200 text-base">{card.title}</div>
            <div className="text-sm text-slate-300 mt-2 leading-relaxed">{card.observation}</div>
          </div>

          {/* Formula & Calculation Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-400">
                <FileText className="w-4 h-4" />
                <span>فرمول دقیق محاسباتی:</span>
              </div>
              <div className="font-mono text-xs bg-slate-900 p-2.5 rounded-lg border border-slate-800 text-amber-300 dir-ltr text-left overflow-x-auto">
                {card.traceability.formula}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <Database className="w-4 h-4" />
                <span>مشخصات دامنه داده:</span>
              </div>
              <div className="text-xs text-slate-300 space-y-1">
                <div>• تعداد سطرهای دخیل: <strong className="text-slate-100">{card.traceability.affected_rows_count} سطر</strong></div>
                <div>• بازه زمانی تحلیل: <strong className="text-slate-100">{card.traceability.time_window || '۳۰ روز اخیر'}</strong></div>
                <div>• واحد پولی: <strong className="text-slate-100">ریال (IRR)</strong></div>
              </div>
            </div>
          </div>

          {/* Sample Rows Table */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-slate-200 text-sm flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-blue-400" />
                <span>نمونه تراکنش‌های مرتبط (۱۰ سطر اخیر دیتابیس)</span>
              </h4>
              <button
                onClick={downloadCSV}
                disabled={sampleRows.length === 0}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>دانلود CSV کامل</span>
              </button>
            </div>

            {loading ? (
              <div className="p-8 text-center text-slate-400 text-sm animate-pulse">در حال فراخوانی سطرهای دیتابیس...</div>
            ) : (
              <div className="border border-slate-800 rounded-xl overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-950 text-slate-400 font-medium border-b border-slate-800">
                    <tr>
                      <th className="p-3">شناسه سشن</th>
                      <th className="p-3">تلاش #</th>
                      <th className="p-3">مبلغ (ریال)</th>
                      <th className="p-3">درگاه (PSP)</th>
                      <th className="p-3">بانک صادرکننده</th>
                      <th className="p-3">وضعیت سشن</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {sampleRows.map((r, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/40 text-slate-300">
                        <td className="p-3 font-mono text-slate-200">{r.session_key}</td>
                        <td className="p-3 font-mono">{r.try_seq}</td>
                        <td className="p-3 font-medium text-slate-100">{r.amount ? r.amount.toLocaleString() : 0}</td>
                        <td className="p-3 text-blue-400">{r.psp_code || '-'}</td>
                        <td className="p-3">{r.issuer_bank_code || '-'}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              r.session_status === 'Verified'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            }`}
                          >
                            {r.session_status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition"
          >
            بستن پنجره
          </button>
        </div>
      </div>
    </div>
  );
}
