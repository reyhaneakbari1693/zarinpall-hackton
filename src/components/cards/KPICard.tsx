import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { Card } from '../ui/Card';

interface KPICardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  isActive?: boolean;
  onClick?: () => void;
}

export function KPICard({ title, value, subtitle, icon: Icon, trend, isActive = false, onClick }: KPICardProps) {
  return (
    <Card 
      onClick={onClick}
      className={`relative overflow-hidden transition-all duration-300 cursor-pointer p-6 h-full flex flex-col justify-between ${
        isActive 
          ? 'ring-2 ring-zarinpal-blue shadow-2xl bg-blue-50/40 dark:bg-blue-950/20' 
          : 'hover:-translate-y-1 hover:shadow-xl'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <span className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 leading-tight">
          {title}
        </span>
        <div className={`p-2.5 rounded-2xl shrink-0 ${
          isActive 
            ? 'bg-zarinpal-blue text-white shadow-md shadow-blue-500/30' 
            : 'bg-slate-100 dark:bg-slate-800 text-zarinpal-blue'
        }`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 font-mono tracking-tight leading-tight truncate" title={value}>
          {value}
        </div>

        {subtitle && (
          <p className="text-xs text-slate-500 truncate" title={subtitle}>
            {subtitle}
          </p>
        )}

        {trend && (
          <div className="flex items-center gap-1.5 pt-1">
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                trend.isPositive
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
              }`}
            >
              {trend.isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              <span>{trend.value}</span>
            </span>
          </div>
        )}
      </div>

      {isActive && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-zarinpal-blue" />
      )}
    </Card>
  );
}
