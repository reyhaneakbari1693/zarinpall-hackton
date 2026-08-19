'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Zap,
  CreditCard,
  Users,
  BarChart3,
  Bot,
  Database,
  ShieldCheck,
} from 'lucide-react';

export function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { href: '/', label: 'نمای کلی داشبورد', icon: LayoutDashboard },
    { href: '/opportunities', label: 'فرصت‌های رشد و اقدام', icon: Zap },
    { href: '/payments', label: 'تحلیل درگاه‌ها و فانل', icon: CreditCard },
    { href: '/customers', label: 'مشتریان و ماتریس RFM', icon: Users },
    { href: '/benchmark', label: 'مقایسه هوشمند با صنف', icon: BarChart3 },
    { href: '/ai', label: 'دستیار هوش مصنوعی مالی', icon: Bot },
    { href: '/data', label: 'مدیریت بارگذاری داده', icon: Database },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-l border-slate-800 flex flex-col justify-between h-screen sticky top-0 z-40 select-none">
      <div>
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-yellow-500 flex items-center justify-center font-bold text-slate-950 text-xl shadow-lg shadow-yellow-500/20">
              ز
            </div>
            <div>
              <h1 className="font-bold text-slate-100 text-base leading-tight">زرین‌پال هوش تجاری</h1>
              <p className="text-xs text-yellow-500 font-medium mt-0.5">Merchant Intelligence</p>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 ${
                  isActive
                    ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/40">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>ایزولاسیون کامل داده پذیرنده (M145)</span>
        </div>
        <p className="text-[11px] text-slate-500 mt-1">نسخه ۲.۴ | ریال (IRR)</p>
      </div>
    </aside>
  );
}
