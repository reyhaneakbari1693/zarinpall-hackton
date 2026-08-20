'use client';

import { useState } from 'react';
import { Calendar, ChevronDown, Check, ArrowLeft, Filter } from 'lucide-react';

export interface DateRange {
  id: string;
  label: string;
  startDate?: string;
  endDate?: string;
}

const PRESET_RANGES: DateRange[] = [
  { id: 'today', label: 'امروز' },
  { id: '7d', label: '۷ روز گذشته' },
  { id: '30d', label: '۳۰ روز گذشته' },
  { id: 'q_current', label: 'فصل جاری (۳ ماهه)' },
  { id: 'ytd', label: 'سال ۱۴۰۳ تا امروز' },
];

interface DateRangePickerProps {
  selectedRange: DateRange;
  onRangeChange: (range: DateRange) => void;
}

export function DateRangePicker({ selectedRange, onRangeChange }: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customStart, setCustomStart] = useState('1403/01/01');
  const [customEnd, setCustomEnd] = useState('1403/12/29');

  const handleSelectPreset = (range: DateRange) => {
    setIsCustomMode(false);
    onRangeChange(range);
    setIsOpen(false);
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    onRangeChange({
      id: 'custom',
      label: `${customStart} تا ${customEnd}`,
      startDate: customStart,
      endDate: customEnd,
    });
    setIsOpen(false);
  };

  return (
    <div className="relative font-vazirmatn">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition shadow-sm cursor-pointer"
      >
        <Calendar className="w-4 h-4 text-zarinpal-blue" />
        <span className="truncate max-w-[170px]">بازه: {selectedRange.label}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 mt-2 w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl z-40 p-3 animate-fadeIn text-xs space-y-2">
            
            <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <span>انتخاب محدوده تحلیل</span>
              <Calendar className="w-3.5 h-3.5" />
            </div>

            {!isCustomMode ? (
              <div className="space-y-1">
                {PRESET_RANGES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleSelectPreset(r)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-right transition cursor-pointer ${
                      selectedRange.id === r.id
                        ? 'bg-blue-50 dark:bg-blue-500/10 text-zarinpal-blue font-bold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <span>{r.label}</span>
                    {selectedRange.id === r.id && <Check className="w-3.5 h-3.5 text-zarinpal-blue" />}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setIsCustomMode(true)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-right transition cursor-pointer pt-2 border-t border-slate-100 dark:border-slate-800 ${
                    selectedRange.id === 'custom'
                      ? 'text-zarinpal-blue font-bold'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <span>بازه تاریخ دلخواه...</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCustom} className="space-y-2.5 pt-1">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">از تاریخ (شمسی):</label>
                  <input
                    type="text"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    placeholder="1403/01/01"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-center outline-none focus:ring-2 focus:ring-zarinpal-blue"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">تا تاریخ (شمسی):</label>
                  <input
                    type="text"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    placeholder="1403/12/29"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-center outline-none focus:ring-2 focus:ring-zarinpal-blue"
                  />
                </div>

                <div className="flex gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsCustomMode(false)}
                    className="flex-1 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold"
                  >
                    بازگشت
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-1.5 rounded-lg bg-zarinpal-blue text-white text-[11px] font-bold hover:bg-blue-600 shadow-sm"
                  >
                    اعمال بازه
                  </button>
                </div>
              </form>
            )}

          </div>
        </>
      )}
    </div>
  );
}
