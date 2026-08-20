'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import { ShieldCheck, Lock, ArrowLeft, AlertCircle, Loader2, User } from 'lucide-react';
import ThemeToggle from '../../../components/layout/ThemeToggle';

export default function AdminLoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password.trim()) {
      setError('لطفاً نام کاربری و کلمه عبور مدیر ارشد را وارد نمایید.');
      return;
    }

    setLoading(true);
    const res = await login(username.trim(), password.trim());
    if (!res.success) {
      setError(res.error || 'نام کاربری یا کلمه عبور مدیر سیستم نادرست است.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 relative overflow-hidden font-vazirmatn text-slate-100">
      {/* Top Bar with Theme Toggle */}
      <div className="absolute top-6 left-6 z-10">
        <ThemeToggle />
      </div>

      {/* Background Glow */}
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-zarinpal-gold/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md space-y-8 z-10 animate-fadeIn">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-zarinpal-gold to-yellow-500 shadow-xl shadow-yellow-500/20 mb-2">
            <ShieldCheck className="w-9 h-9 text-slate-950" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            ورود به پرتال مدیریت پلتفرم زرین‌پال
          </h1>
          <p className="text-xs text-slate-400">
            دسترسی به کنترل‌های سطح SuperAdmin، مدیریت کلان‌داده و هسته هوش مصنوعی
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          
          {/* Badge */}
          <div className="flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-zarinpal-gold text-xs font-bold">
            <ShieldCheck className="w-4 h-4 text-zarinpal-gold" />
            <span>احراز هویت مدیر ارشد سیستم (SuperAdmin)</span>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                نام کاربری یا ایمیل سازمانی ادمین
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  placeholder="admin"
                  className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-sm focus:ring-2 focus:ring-zarinpal-gold text-white outline-none transition text-left font-mono"
                  dir="ltr"
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                کلمه عبور امن
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-sm focus:ring-2 focus:ring-zarinpal-gold text-white outline-none transition text-left font-mono"
                  dir="ltr"
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 rounded-xl bg-gradient-to-r from-zarinpal-gold to-yellow-500 text-slate-950 font-bold text-sm shadow-lg shadow-yellow-500/20 hover:shadow-yellow-500/30 hover:scale-[1.01] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                  <span>در حال اعتبارسنجی سطح دسترسی...</span>
                </>
              ) : (
                <>
                  <span>ورود به پرتال ادمین</span>
                  <ArrowLeft className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Security Note & Merchant Link */}
          <div className="pt-4 border-t border-slate-800 text-center space-y-3">
            <p className="text-[11px] text-slate-400 font-medium flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-500" />
              <span>محیط مدیریت ایزوله با پایش لاگ‌های امنیتی</span>
            </p>

            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-zarinpal-blue font-bold transition"
            >
              <User className="w-3.5 h-3.5" />
              <span>ورود به پرتال پذیرندگان</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
