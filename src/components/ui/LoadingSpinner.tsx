import { RefreshCw } from 'lucide-react';

interface LoadingSpinnerProps {
  className?: string;
  text?: string;
}

export function LoadingSpinner({ className = 'w-6 h-6', text }: LoadingSpinnerProps) {
  if (text) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3 text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin text-zarinpal-blue" />
        <span className="text-xs font-medium">{text}</span>
      </div>
    );
  }

  return (
    <div className={`animate-spin rounded-full border-b-2 border-zarinpal-blue ${className}`}></div>
  );
}
