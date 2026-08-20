'use client';

import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Zap, ShieldCheck, UserCheck, Lock, ArrowLeft, AlertCircle, Loader2 } from 'lucide-react';
import ThemeToggle from '../../components/layout/ThemeToggle';

export default function LoginPage() {
  const { login } = useAuth();
  const [roleTab, setRoleTab] = useState<'merchant' | 'admin'>('merchant');
  const [username, setUsername] = useState('M145');
  const [password, setPassword] = useState('merchant123');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleTabChange = (role: 'merchant' | 'admin') => {
    setRoleTab(role);
    setError(null);
    if (role === 'merchant') {
      setUsername('M145');
      setPassword('merchant123');
    } else {
      setUsername('admin');
      setPassword('admin123');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await login(username, password);
    if (!res.success) {
      setError(res.error || 'خطا در ورود به سامانه.');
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
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-zarinpal-gold/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-zarinpal-blue/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md space-y-8 z-10 animate-fadeIn">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-zarinpal-gold to-yellow-500 shadow-xl shadow-yellow-500/20 mb-2">
            <Zap className="w-9 h-9 text-white" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
            سامانه هوش تجاری زرین‌پال
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            ورود امن به پنل تصمیم‌گیری هوشمند پذیرندگان و مدیریت پلتفرم
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          
          {/* Role Switcher Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl">
            <button
              type="button"
              onClick={() => handleTabChange('merchant')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${
                roleTab === 'merchant'
                  ? 'bg-white dark:bg-slate-900 text-zarinpal-blue shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>ورود پذیرنده</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('admin')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${
                roleTab === 'admin'
                  ? 'bg-white dark:bg-slate-900 text-zarinpal-gold shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>ورود ادمین زرین‌پال</span>
            </button>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {roleTab === 'merchant' ? 'شناسه پذیرنده یا ایمیل' : 'نام کاربری ادمین'}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  placeholder={roleTab === 'merchant' ? 'مثال: M145' : 'مثال: admin'}
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-zarinpal-blue outline-none transition text-left font-mono"
                  dir="ltr"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                کلمه عبور امن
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
                  <span>ورود به حساب کاربری</span>
                  <ArrowLeft className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Security note */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-center space-y-1">
            <p className="text-[11px] text-slate-400 font-medium flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-500" />
              <span>ارتباط شما با پروتکل رمزنگاری شده ۲۵۶ بیتی JWT محافظت می‌شود.</span>
            </p>
          </div>
        </div>

        {/* Quick Credentials Info Box */}
        <div className="bg-blue-50/50 dark:bg-slate-900/50 border border-blue-200/40 dark:border-slate-800 rounded-2xl p-4 text-xs text-slate-600 dark:text-slate-400 space-y-1 text-center">
          <p className="font-bold text-slate-800 dark:text-slate-200">اطلاعات پیش‌فرض جهت تست سیستم:</p>
          <p>پذیرنده: <code className="font-mono font-bold text-zarinpal-blue">M145 / merchant123</code></p>
          <p>ادمین زرین‌پال: <code className="font-mono font-bold text-zarinpal-gold">admin / admin123</code></p>
        </div>
      </div>
    </div>
  );
}
