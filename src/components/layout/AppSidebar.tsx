'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Clock, 
  CreditCard, 
  Users, 
  BarChart3, 
  Lightbulb, 
  Settings, 
  UploadCloud,
  ChevronRight,
  Menu,
  X,
  ShieldCheck,
  Zap
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { ProfileModal } from './ProfileModal';

interface SidebarProps {
  role: 'merchant' | 'admin';
}

export default function AppSidebar({ role }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const pathname = usePathname();

  const merchantLinks = [
    { name: 'داشبورد', href: '/', icon: LayoutDashboard },
    { name: 'فرصت‌ها و اقدامات', href: '/opportunities', icon: Lightbulb },
    { 
      name: 'تحلیل زمانی', 
      href: '/analytics/time', 
      icon: Clock,
      isActive: (p: string) => p.startsWith('/analytics/time')
    },
    { 
      name: 'پرداخت‌ها و درگاه', 
      href: '/analytics/payments', 
      icon: CreditCard,
      isActive: (p: string) => p.startsWith('/analytics/payments')
    },
    { 
      name: 'رفتارسنجی خریداران', 
      href: '/analytics/customers', 
      icon: Users,
      isActive: (p: string) => p.startsWith('/analytics/customers')
    },
    { 
      name: 'بنچمارک هم‌صنفان', 
      href: '/analytics/benchmark', 
      icon: BarChart3,
      isActive: (p: string) => p.startsWith('/analytics/benchmark')
    },
  ];

  const adminLinks = [
    { name: 'داشبورد کلان پلتفرم', href: '/admin', icon: ShieldCheck },
    { name: 'مدیریت کلان‌داده (Import)', href: '/admin/import', icon: UploadCloud },
    { name: 'تنظیمات ایجنت هوشمند', href: '/admin/settings', icon: Settings },
  ];

  const links = role === 'merchant' ? merchantLinks : adminLinks;

  return (
    <>
      {/* Mobile Toggle */}
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className="lg:hidden fixed top-4 right-4 z-50 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm"
      >
        {isOpen ? <X className="w-5 h-5 text-slate-700 dark:text-slate-300" /> : <Menu className="w-5 h-5 text-slate-700 dark:text-slate-300" />}
      </button>

      {/* Sidebar Overlay (Mobile) */}
      {isOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 animate-fadeIn" 
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside className={`
        fixed top-0 right-0 h-full w-72 bg-slate-50 dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800
        z-40 transition-transform duration-300 ease-in-out flex flex-col
        ${isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
      `}>
        
        {/* Brand */}
        <div className="flex items-center gap-3 px-6 h-20 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-zarinpal-gold to-yellow-500 flex items-center justify-center shadow-lg shadow-yellow-500/20">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg text-slate-900 dark:text-white leading-tight">هوش تجاری زرین‌پال</h1>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              {role === 'admin' ? 'Admin Portal' : 'Merchant Panel'}
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1.5 custom-scrollbar">
          {links.map((link) => {
            const active = (link as any).isActive ? (link as any).isActive(pathname) : pathname === link.href;
            const Icon = link.icon;
            
            return (
              <Link 
                key={link.href} 
                href={link.href}
                onClick={() => setIsOpen(false)}
                className={`
                  flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group relative
                  ${active 
                    ? 'bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700 text-zarinpal-blue dark:text-blue-400 font-bold' 
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
                  }
                `}
              >
                {active && (
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-zarinpal-blue rounded-l-full" />
                )}
                <Icon className={`w-5 h-5 transition-colors ${active ? 'text-zarinpal-blue' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'}`} />
                <span className="text-sm">{link.name}</span>
                {active && <ChevronRight className="w-4 h-4 mr-auto opacity-50" />}
              </Link>
            )
          })}

          {/* Role Switcher (For Demo/Nav purposes only) */}
          <div className="pt-8 mt-8 border-t border-slate-200 dark:border-slate-800">
            <p className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">تغییر نقش (دمو)</p>
            {role === 'merchant' ? (
              <Link href="/admin" className="flex items-center gap-2 px-4 py-2 text-xs text-slate-500 hover:text-zarinpal-blue font-semibold transition">
                <ShieldCheck className="w-4 h-4" />
                <span>ورود به پنل ادمین زرین‌پال</span>
              </Link>
            ) : (
              <Link href="/" className="flex items-center gap-2 px-4 py-2 text-xs text-slate-500 hover:text-zarinpal-blue font-semibold transition">
                <LayoutDashboard className="w-4 h-4" />
                <span>بازگشت به پنل پذیرنده</span>
              </Link>
            )}
          </div>
        </nav>

        {/* Footer actions */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between shrink-0">
          {role === 'merchant' && (
            <>
              <button onClick={() => setIsProfileOpen(true)} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                پروفایل من
              </button>
              <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} merchantKey="M145" />
            </>
          )}
          <div className="flex-1" />
          <ThemeToggle />
        </div>
      </aside>
    </>
  );
}
