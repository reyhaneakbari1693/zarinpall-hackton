'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  TrendingUp, 
  CreditCard, 
  Users, 
  BarChart3, 
  Bot, 
  Database,
  Menu,
  X
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { useState } from 'react';

const navItems = [
  { name: 'داشبورد', href: '/', icon: LayoutDashboard },
  { name: 'فرصت‌ها', href: '/opportunities', icon: TrendingUp },
  { name: 'پرداخت‌ها', href: '/payments', icon: CreditCard },
  { name: 'مشتریان', href: '/customers', icon: Users },
  { name: 'بنچمارک', href: '/benchmark', icon: BarChart3 },
  { name: 'هوش مصنوعی', href: '/ai', icon: Bot },
  { name: 'داده‌ها', href: '/data', icon: Database },
];

export default function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 w-full glass-card border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          
          {/* Brand - Right (RTL) */}
          <div className="flex-shrink-0 flex items-center">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-zarinpal-gold rounded-lg flex items-center justify-center">
                <span className="text-slate-900 font-bold text-xl">Z</span>
              </div>
              <span className="font-bold text-xl text-slate-800 dark:text-slate-100 hidden sm:block">
                هوش تجاری زرین‌پال
              </span>
            </Link>
          </div>

          {/* Nav Links - Center */}
          <div className="hidden md:flex space-x-2 space-x-reverse">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
                    isActive
                      ? 'bg-zarinpal-blue text-white shadow-lg shadow-zarinpal-blue/30'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-zarinpal-blue dark:hover:text-zarinpal-blue'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>

          {/* Theme Toggle - Left */}
          <div className="flex items-center gap-4">
            <ThemeToggle />
            
            {/* Mobile menu button */}
            <div className="flex md:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden glass-card border-t">
          <div className="px-2 pt-2 pb-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-3 rounded-xl text-base font-medium transition-colors ${
                    isActive
                      ? 'bg-zarinpal-blue text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </nav>
  );
}
