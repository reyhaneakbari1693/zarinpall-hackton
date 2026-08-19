import { ReactNode } from 'react';
import { AlertTriangle, AlertCircle, CheckCircle2, Info } from 'lucide-react';

export type Severity = 'CRITICAL' | 'WARNING' | 'SUCCESS' | 'INFO';

interface BadgeProps {
  severity: Severity;
  className?: string;
}

export function Badge({ severity, className = '' }: BadgeProps) {
  const config = {
    CRITICAL: { color: 'bg-red-500 text-white', icon: AlertTriangle, label: 'بحرانی' },
    WARNING: { color: 'bg-amber-500 text-white', icon: AlertCircle, label: 'هشدار' },
    SUCCESS: { color: 'bg-emerald-500 text-white', icon: CheckCircle2, label: 'موفق' },
    INFO: { color: 'bg-blue-500 text-white', icon: Info, label: 'اطلاعات' },
  };

  const { color, icon: Icon, label } = config[severity] || config.INFO;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${color} shadow-sm ${className}`}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
}
