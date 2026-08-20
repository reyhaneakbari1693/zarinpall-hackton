'use client';

import React from 'react';
import { CalendarX, AlertCircle, RefreshCcw, ArrowRight } from 'lucide-react';
import { Card } from '../ui/Card';

interface EmptyStateAlertProps {
  startDate?: string;
  endDate?: string;
  title?: string;
  message?: string;
  onResetRange?: () => void;
}

export function EmptyStateAlert({
  startDate,
  endDate,
  title = 'هیچ داده‌ای در این بازه تاریخی یافت نشد',
  message,
  onResetRange,
}: EmptyStateAlertProps) {
  const rangeText = startDate && endDate ? `از تاریخ ${startDate} تا ${endDate}` : 'بازه انتخابی';

  return (
    <Card className="p-8 sm:p-12 text-center shadow-xl border-dashed border-2 border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 font-vazirmatn space-y-4 animate-fadeIn">
      <div className="w-16 h-16 rounded-3xl bg-amber-500/10 dark:bg-amber-500/20 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-600 dark:text-amber-400">
        <CalendarX className="w-8 h-8" />
      </div>

      <div className="space-y-2 max-w-md mx-auto">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
          {title}
        </h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          {message || `در ${rangeText} هیچ تراکنش، قصد خرید یا سشنی برای فروشگاه شما در پایگاه داده ثبت نشده است.`}
        </p>
        <p className="text-[11px] text-slate-400">
          طبق قانون «عدم جعل داده (No Metric Hallucination)»، در صورت نبود داده واقعی هیچ نمودار یا عدد فرضی نمایش داده نمی‌شود.
        </p>
      </div>

      {onResetRange && (
        <div className="pt-2">
          <button
            type="button"
            onClick={onResetRange}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zarinpal-blue hover:bg-blue-600 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition cursor-pointer"
          >
            <RefreshCcw className="w-4 h-4" />
            <span>تغییر بازه به ۳۰ روز گذشته</span>
          </button>
        </div>
      )}
    </Card>
  );
}
