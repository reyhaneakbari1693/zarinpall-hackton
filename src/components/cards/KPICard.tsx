import { Card } from '../ui/Card';
import { LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive: boolean;
  };
}

export function KPICard({ title, value, subtitle, icon: Icon, trend }: KPICardProps) {
  return (
    <Card hover>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</h3>
          
          {trend && (
            <p className={`mt-2 text-sm font-medium ${trend.isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
              {trend.isPositive ? '+' : '-'}{trend.value}
              <span className="text-slate-500 dark:text-slate-400 mr-1 font-normal">نسبت به ماه قبل</span>
            </p>
          )}
          
          {subtitle && !trend && (
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        <div className="p-3 bg-zarinpal-blue/10 dark:bg-zarinpal-blue/20 rounded-xl">
          <Icon className="w-6 h-6 text-zarinpal-blue" />
        </div>
      </div>
    </Card>
  );
}
