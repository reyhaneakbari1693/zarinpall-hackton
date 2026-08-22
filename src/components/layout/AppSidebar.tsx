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
  Zap,
  LogOut,
  User,
  ReceiptText,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from './ThemeToggle';
import { ProfileModal } from './ProfileModal';

interface SidebarProps {
  role: 'merchant' | 'admin';
}

export default function AppSidebar({ role }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const merchantLinks = [
    { name: 'داشبورد', href: '/', icon: LayoutDashboard },
    { name: 'فرصت‌ها و اقدامات', href: '/opportunities', icon: Lightbulb },
    { name: 'تراکنش‌ها و جست‌وجوی پیگیری', href: '/transactions', icon: ReceiptText },
    { 
      name: 'تحلیل زمانی و فصلی', 
      href: '/analytics/time', 
      icon: Clock,
      isActive: (p: string) => p.startsWith('/analytics/time')
    },
    { 
      name: 'تحلیل پرداخت‌ها و درگاه‌ها', 
      href: '/analytics/payments', 
      icon: CreditCard,
      isActive: (p: string) => p.startsWith('/analytics/payments')
    },
    { 
      name: 'رفتارسنجی خریداران (RFM)', 
      href: '/analytics/customers', 
      icon: Users,
      isActive: (p: string) => p.startsWith('/analytics/customers')
    },
    { 
      name: 'تحلیل هم‌صنفان', 
      href: '/analytics/benchmark', 
      icon: BarChart3,
      isActive: (p: string) => p.startsWith('/analytics/benchmark')
    },
  ];

  const adminLinks = [
    { name: 'داشبورد کلان پلتفرم', href: '/admin', icon: ShieldCheck },
    { name: 'تمام تراکنش‌ها', href: '/admin/transactions', icon: ReceiptText },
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
        aria-label="باز کردن منو"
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
            <h1 className="font-extrabold text-base text-slate-900 dark:text-white leading-tight">هوش تجاری زرین‌پال</h1>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              {role === 'admin' ? 'پنل ادمین زرین‌پال' : 'پنل تصمیم‌گیری پذیرنده'}
            </span>
          </div>
        </div>

        {/* User Card Info */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-800/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                role === 'admin' ? 'bg-zarinpal-gold/10 text-zarinpal-gold border border-zarinpal-gold/20' : 'bg-zarinpal-blue/10 text-zarinpal-blue border border-zarinpal-blue/20'
              }`}>
                {role === 'admin' ? <ShieldCheck className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </div>
              <div className="text-right">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[130px]">
                  {user?.full_name || (role === 'admin' ? 'مدیر سیستم' : 'پذیرنده')}
                </p>
                <span className="text-[10px] text-emerald-500 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  احراز هویت فعال
                </span>
              </div>
            </div>

            {role === 'merchant' && (
              <button
                onClick={() => setIsProfileOpen(true)}
                className="px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-zarinpal-blue hover:text-white text-slate-600 dark:text-slate-300 transition"
              >
                پروفایل
              </button>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-5 px-3.5 space-y-1.5 custom-scrollbar">
          {links.map((link) => {
            const active = (link as any).isActive ? (link as any).isActive(pathname) : pathname === link.href;
            const Icon = link.icon;
            
            return (
              <Link 
                key={link.href} 
                href={link.href}
                onClick={() => setIsOpen(false)}
                className={`
                  flex items-center gap-3 px-3.5 py-3 rounded-xl transition-all duration-200 group relative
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
                <span className="text-xs leading-normal">{link.name}</span>
                {active && <ChevronRight className="w-4 h-4 mr-auto opacity-50" />}
              </Link>
            );
          })}
        </nav>

        {/* Footer actions: Logout + Theme Toggle */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between shrink-0">
          <button
            onClick={logout}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>خروج</span>
          </button>
          
          <ThemeToggle />
        </div>
      </aside>

      {/* Standalone Profile Modal */}
      {role === 'merchant' && (
        <ProfileModal 
          isOpen={isProfileOpen} 
          onClose={() => setIsProfileOpen(false)} 
          merchantKey={user?.merchant_key}
        />
      )}
    </>
  );
}
