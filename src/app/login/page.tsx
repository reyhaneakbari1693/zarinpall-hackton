'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import { Zap, UserCheck, Lock, ArrowLeft, AlertCircle, Loader2, Shield } from 'lucide-react';
import ThemeToggle from '../../components/layout/ThemeToggle';

export default function MerchantLoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password.trim()) {
      setError('لطفاً شناسه پذیرنده و کلمه عبور را وارد نمایید.');
      return;
    }

    setLoading(true);
    const res = await login(username.trim(), password.trim());
    if (!res.success) {
      setError(res.error || 'شناسه پذیرنده یا کلمه عبور وارد شده نادرست است.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 relative overflow-hidden font-vazirmatn">
      {/* Top Bar with Theme Toggle */}
      <div className="absolute top-6 left-6 z-10">
        <ThemeToggle />
      </div>

      {/* Background Glow */}
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-zarinpal-blue/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md space-y-8 z-10 animate-fadeIn">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-zarinpal-blue to-blue-600 shadow-xl shadow-blue-500/20 mb-2">
            <Zap className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
            ورود به پرتال پذیرندگان زرین‌پال
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            سامانه تصمیم‌گیری هوشمند، تحلیل فروش و نرخ تبدیل درگاه پرداخت
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          
          {/* Badge */}
          <div className="flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 text-zarinpal-blue text-xs font-bold">
            <UserCheck className="w-4 h-4" />
            <span>حساب کاربری پذیرنده تجاری</span>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                شناسه پذیرنده (Merchant Key) یا ایمیل
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  placeholder="مثال: M145"
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-zarinpal-blue outline-none transition text-left font-mono"
                  dir="ltr"
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                کلمه عبور
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-zarinpal-blue outline-none transition text-left font-mono"
                  dir="ltr"
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 rounded-xl bg-gradient-to-r from-zarinpal-blue to-blue-600 text-white font-bold text-sm shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-[1.01] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>در حال بررسی اعتبار...</span>
                </>
              ) : (
                <>
                  <span>ورود به داشبورد پذیرنده</span>
                  <ArrowLeft className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Security Note & Admin Link */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-center space-y-3">
            <p className="text-[11px] text-slate-400 font-medium flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-500" />
              <span>ارتباط امن با پروتکل رمزنگاری ۲۵۶ بیتی JWT</span>
            </p>

            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-zarinpal-gold font-bold transition"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>ورود به پرتال مدیران سیستم زرین‌پال</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
