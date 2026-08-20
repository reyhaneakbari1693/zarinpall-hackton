'use client';

import { useState } from 'react';
import { Calendar, ChevronDown, Check } from 'lucide-react';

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
  { id: 'custom', label: 'بازه تاریخ دلخواه...' },
];

interface DateRangePickerProps {
  selectedRange: DateRange;
  onRangeChange: (range: DateRange) => void;
}

export function DateRangePicker({ selectedRange, onRangeChange }: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative font-vazirmatn">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition shadow-sm"
      >
        <Calendar className="w-4 h-4 text-zarinpal-blue" />
        <span>بازه زمانی: {selectedRange.label}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl z-30 py-2 animate-fadeIn text-xs">
            <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 mb-1">
              انتخاب بازه تحلیل
            </div>
            {PRESET_RANGES.map((r) => (
              <button
                key={r.id}
                onClick={() => {
                  onRangeChange(r);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-right transition ${
                  selectedRange.id === r.id
                    ? 'bg-blue-50 dark:bg-blue-500/10 text-zarinpal-blue font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900'
                }`}
              >
                <span>{r.label}</span>
                {selectedRange.id === r.id && <Check className="w-3.5 h-3.5 text-zarinpal-blue" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
