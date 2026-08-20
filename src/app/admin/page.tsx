'use client';

import { useState, useEffect } from 'react';
import { Shield, Users, DollarSign, CheckCircle2, RefreshCw, Activity, ArrowUpRight, Server, Database } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

export default function AdminPanelPage() {
  const [adminData, setAdminData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchAdminData = () => {
    setLoading(true);
    fetch('/api/admin/overview')
      .then((res) => res.json())
      .then((data) => {
        setAdminData(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  if (loading) {
    return <LoadingSpinner text="در حال دریافت شاخص‌های تجمیعی کلان‌پلتفرم زرین‌پال..." />;
  }

  const kpis = adminData?.platform_kpis || {};
  const merchants = adminData?.merchants || [];
  const pspList = adminData?.platform_psp_health || [];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              پنل مدیریت و پایش پلتفرم هوش تجاری زرین‌پال (Admin Portal)
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            دید ۳۶۰ درجه مدیریتی بر عملکرد تمام پذیرندگان، پایداری سوئیچ درگاه‌ها و رتبه‌بندی سلامت کسب‌وکارها
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 text-xs font-semibold">
            <Server className="w-3.5 h-3.5" />
            <span>محیط سازمانی (Enterprise)</span>
          </div>

          <button
            onClick={fetchAdminData}
            className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <RefreshCw className="w-4 h-4 text-purple-600" />
          </button>
        </div>
      </div>

      {/* Platform Level KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="shadow-xl space-y-2 border-r-4 border-r-purple-500">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">کل حجم فروش پلتفرم (GMV)</span>
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono">
            {kpis.total_platform_gmv_formatted || '۰ ریال'}
          </div>
          <span className="text-xs text-purple-600 dark:text-purple-400 font-medium">
            معادل {kpis.total_platform_gmv_toman || '۰ تومان'}
          </span>
        </Card>

        <Card className="shadow-xl space-y-2 border-r-4 border-r-blue-500">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">میانگین نرخ تبدیل کل شبکه</span>
            <div className="p-2 rounded-lg bg-blue-500/10 text-zarinpal-blue">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-zarinpal-blue font-mono">
            {kpis.platform_conversion_rate || 0}٪
          </div>
          <span className="text-xs text-slate-400">
            تأیید {kpis.verified_platform_sessions ? Number(kpis.verified_platform_sessions).toLocaleString('fa-IR') : '۰'} سشن
          </span>
        </Card>

        <Card className="shadow-xl space-y-2 border-r-4 border-r-emerald-500">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">تعداد پذیرندگان فعال</span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
            {kpis.active_merchants_count || 0}
          </div>
          <span className="text-xs text-slate-400">پذیرندگان دارای تراکنش ثبت‌شده</span>
        </Card>

        <Card className="shadow-xl space-y-2 border-r-4 border-r-yellow-500">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">وضعیت پایگاه داده و کش</span>
            <div className="p-2 rounded-lg bg-yellow-500/10 text-zarinpal-gold">
              <Database className="w-4 h-4" />
            </div>
          </div>
          <div className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>PostgreSQL & Redis Online</span>
          </div>
          <span className="text-xs text-slate-400">پاسخگویی زیر ۲ میلی‌ثانیه</span>
        </Card>
      </div>

      {/* Merchants Ranking Table */}
      <Card className="shadow-xl space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Users className="w-5 h-5 text-zarinpal-blue" />
            <span>رتبه‌بندی و وضعیت پذیرندگان زرین‌پال (Merchant Health Index)</span>
          </h2>
          <span className="text-xs text-slate-400">نمایش برترین پذیرندگان بر اساس حجم فروش GMV</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 font-semibold">
              <tr>
                <th className="px-4 py-3">شناسه پذیرنده</th>
                <th className="px-4 py-3">دسته‌بندی صنف</th>
                <th className="px-4 py-3">تعداد سشن</th>
                <th className="px-4 py-3">فروش موفق (GMV)</th>
                <th className="px-4 py-3">نرخ تبدیل</th>
                <th className="px-4 py-3">امتیاز سلامت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono">
              {merchants.map((m: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-200">{m.merchant_key}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400 font-sans">{m.category_title}</td>
                  <td className="px-4 py-3">{Number(m.total_sessions).toLocaleString('fa-IR')}</td>
                  <td className="px-4 py-3 text-zarinpal-blue font-bold">{m.gmv_formatted}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${
                        m.conversion_rate >= 50 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                      }`}
                    >
                      {m.conversion_rate}٪
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full"
                          style={{ width: `${m.health_score}%` }}
                        ></div>
                      </div>
                      <span className="font-bold text-slate-700 dark:text-slate-300">{m.health_score}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Platform-wide PSP Gateway Table */}
      <Card className="shadow-xl space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Activity className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          <span>پایداری درگاه‌های بانکی در سراسر شبکه زرین‌پال (Platform PSP Matrix)</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {pspList.map((psp: any, i: number) => (
            <div
              key={i}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2 text-xs"
            >
              <div className="flex justify-between items-center">
                <span className="font-bold text-sm text-slate-800 dark:text-slate-200">{psp.psp_code}</span>
                <span
                  className={`px-2 py-0.5 rounded-full font-mono font-bold ${
                    psp.success_rate >= 75 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                  }`}
                >
                  نرخ موفقیت: {psp.success_rate}٪
                </span>
              </div>
              <div className="text-slate-500 flex justify-between">
                <span>تلاش‌های موفق: {Number(psp.verified_attempts).toLocaleString('fa-IR')}</span>
                <span>ناموفق: {Number(psp.failed_attempts).toLocaleString('fa-IR')}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60 flex justify-between items-center">
                <span className="text-slate-400">فروش عبوری:</span>
                <span className="font-bold text-zarinpal-blue font-mono">{psp.verified_gmv_formatted}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
