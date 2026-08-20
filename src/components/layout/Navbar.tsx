'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Clock,
  CreditCard,
  Users,
  BarChart3,
  Zap,
  Bot,
  Plug,
  Shield,
  Database,
  Menu,
  X,
  User,
  ShieldCheck,
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { ProfileModal } from './ProfileModal';
import { useState } from 'react';

const navItems = [
  { name: 'داشبورد', href: '/', icon: LayoutDashboard },
  { name: 'تحلیل زمانی', href: '/time', icon: Clock },
  { name: 'پرداخت و درگاه‌ها', href: '/payments', icon: CreditCard },
  { name: 'مشتریان و RFM', href: '/customers', icon: Users },
  { name: 'بنچمارک صنف', href: '/benchmark', icon: BarChart3 },
  { name: 'فرصت‌ها', href: '/opportunities', icon: Zap },
  { name: 'دستیار AI', href: '/ai', icon: Bot },
  { name: 'اتصال به ایجنت', href: '/agent', icon: Plug },
  { name: 'پنل ادمین', href: '/admin', icon: Shield },
  { name: 'مدیریت داده', href: '/data', icon: Database },
];

export default function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [userRole, setUserRole] = useState<'MERCHANT' | 'ADMIN'>('MERCHANT');

  return (
    <>
      <nav className="sticky top-0 z-40 w-full glass-card border-b border-slate-200/80 dark:border-slate-800/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Brand - Right (RTL) */}
            <div className="flex-shrink-0 flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-gradient-to-br from-zarinpal-gold to-yellow-500 rounded-xl flex items-center justify-center shadow-md">
                  <span className="text-slate-900 font-extrabold text-xl">Z</span>
                </div>
                <div className="hidden sm:block text-right">
                  <span className="font-extrabold text-base text-slate-900 dark:text-slate-100 block leading-tight">
                    هوش تجاری زرین‌پال
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium block">
                    Zarinpal Merchant Intelligence Platform
                  </span>
                </div>
              </Link>
            </div>

            {/* Nav Links - Center (Desktop) */}
            <div className="hidden xl:flex items-center space-x-1 space-x-reverse">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-zarinpal-blue text-white shadow-md shadow-zarinpal-blue/30 font-bold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-zarinpal-blue dark:hover:text-zarinpal-blue'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>

            {/* Controls - Left */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Role Toggle Switcher */}
              <button
                onClick={() => setUserRole(userRole === 'MERCHANT' ? 'ADMIN' : 'MERCHANT')}
                title="تغییر نقش کاربری (پذیرنده / ادمین زرین‌پال)"
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  userRole === 'ADMIN'
                    ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30'
                    : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                }`}
              >
                {userRole === 'ADMIN' ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">نقش: ادمین پلتفرم</span>
                  </>
                ) : (
                  <>
                    <User className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">پذیرنده: M145</span>
                  </>
                )}
              </button>

              {/* Profile Account Button */}
              <button
                onClick={() => setProfileModalOpen(true)}
                title="مشاهده اطلاعات حساب زرین‌پال"
                className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <User className="w-4 h-4 text-zarinpal-blue" />
              </button>

              <ThemeToggle />

              {/* Mobile Menu Hamburger */}
              <div className="flex xl:hidden">
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <div className="xl:hidden glass-card border-t border-slate-200 dark:border-slate-800">
            <div className="px-3 pt-2 pb-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-zarinpal-blue text-white font-bold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Account Profile Modal */}
      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        merchantKey={userRole === 'MERCHANT' ? 'M145' : 'ADMIN_ZARINPAL'}
      />
    </>
  );
}
