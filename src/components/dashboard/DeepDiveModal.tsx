'use client';

import { X, TrendingUp, Sparkles, Activity, CheckCircle2, AlertCircle, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { Card } from '../ui/Card';

export interface DeepDiveData {
  title: string;
  value: string;
  subtitle?: string;
  category: 'gmv' | 'conversion' | 'sessions' | 'lost';
  descriptionFa: string;
  insights: string[];
  metricsBreakdown: { label: string; value: string; trend?: string }[];
  actionRecommendation: string;
}

interface DeepDiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: DeepDiveData | null;
}

export function DeepDiveModal({ isOpen, onClose, data }: DeepDiveModalProps) {
  if (!isOpen || !data) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn font-vazirmatn">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-zarinpal-blue flex items-center justify-center">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">تحلیل آماری تفصیلی (Deep Dive)</span>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">{data.title}</h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
          
          {/* Main Stat Highlight */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-transparent border border-blue-500/20 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 block mb-1">مقدار فعلی شاخص</span>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 font-mono">
                {data.value}
              </div>
            </div>
            {data.subtitle && (
              <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {data.subtitle}
              </span>
            )}
          </div>

          {/* Narrative Analysis */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">تفسیر هوشمند عملکرد</h3>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              {data.descriptionFa}
            </p>
          </div>

          {/* Metrics Breakdown Grid */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">اجزای سازنده شاخص</h3>
            <div className="grid grid-cols-2 gap-3">
              {data.metricsBreakdown.map((m, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500 block mb-1">{m.label}</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200 font-mono">{m.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Key Insights List */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">نکات تحلیلی و شواهد</h3>
            <div className="space-y-2">
              {data.insights.map((insight, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{insight}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Action Recommendation */}
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-1.5">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              اقدام اجرایی پیشنهادی هوش مصنوعی
            </span>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-semibold">
              {data.actionRecommendation}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-zarinpal-blue text-white text-xs font-bold hover:bg-blue-600 transition"
          >
            متوجه شدم
          </button>
        </div>
      </div>
    </div>
  );
}
