'use client';

import { useState, useEffect } from 'react';
import { Shield, Users, DollarSign, CheckCircle2, RefreshCw, Activity, ArrowUpRight, Server, Database, Search, Filter, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { apiJson } from '../../lib/api';

export default function AdminPanelPage() {
  const [adminData, setAdminData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Search & Filter state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const fetchAdminData = (s = search, st = statusFilter, p = page) => {
    setLoading(true);
    let url = `/api/admin/overview?page=${p}&limit=10`;
    if (s.trim()) url += `&search=${encodeURIComponent(s.trim())}`;
    if (st !== 'ALL') url += `&status=${st}`;

    apiJson(url)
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
    fetchAdminData(search, statusFilter, page);
  }, [page, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchAdminData(search, statusFilter, 1);
  };

  if (loading && !adminData) {
    return <LoadingSpinner text="در حال بارگذاری شاخص‌های کلان پلتفرم و رتبه‌بندی پذیرندگان..." />;
  }

  const kpis = adminData?.platform_kpis || {};
  const merchants = adminData?.merchants || [];
  const pspHealth = adminData?.platform_psp_health || [];
  const pagination = adminData?.pagination || { page: 1, total_pages: 1, total_merchants: 0 };

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-vazirmatn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-zarinpal-gold" />
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              داشبورد کلان پلتفرم زرین‌پال (SuperAdmin Portal)
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            دید ۳۶۰ درجه بر کل شبکه پذیرندگان، پایداری درگاه‌های PSP و رصد کلان‌تراکنش‌های کشور
          </p>
        </div>

        <button
          onClick={() => fetchAdminData()}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition shadow-sm"
        >
          <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
          <span>به‌روزرسانی کلان</span>
        </button>
      </div>

      {/* Platform Level KPI Widgets with SAFE NO-OVERFLOW FONT SIZING */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* GMV Card with safe truncation & text sizing */}
        <Card className="shadow-xl space-y-2 border-r-4 border-r-zarinpal-gold flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-bold">کل حجم فروش پلتفرم (GMV)</span>
            <DollarSign className="w-5 h-5 text-zarinpal-gold" />
          </div>
          <div className="text-lg sm:text-xl lg:text-2xl font-black text-slate-900 dark:text-slate-100 font-mono truncate" title={kpis.total_platform_gmv_formatted}>
            {kpis.total_platform_gmv_formatted || '۰ ریال'}
          </div>
          <span className="text-[11px] text-slate-400 truncate">
            معادل {kpis.total_platform_gmv_toman || '۰ تومان'}
          </span>
        </Card>

        <Card className="shadow-xl space-y-2 border-r-4 border-r-emerald-500 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-bold">پذیرندگان فعال شبکه</span>
            <Users className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-slate-100 font-mono">
            {kpis.active_merchants_count ? Number(kpis.active_merchants_count).toLocaleString('fa-IR') : '۰'}
          </div>
          <span className="text-[11px] text-slate-400">کسب‌وکارهای فعال با تراکنش مثبت</span>
        </Card>

        <Card className="shadow-xl space-y-2 border-r-4 border-r-zarinpal-blue flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-bold">کل سشن‌های ایجادشده شبکه</span>
            <Activity className="w-5 h-5 text-zarinpal-blue" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-slate-100 font-mono">
            {kpis.total_platform_sessions ? Number(kpis.total_platform_sessions).toLocaleString('fa-IR') : '۰'}
          </div>
          <span className="text-[11px] text-slate-400">قصد خریدهای ثبت‌شده در درگاه</span>
        </Card>

        <Card className="shadow-xl space-y-2 border-r-4 border-r-blue-600 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-bold">میانگین تبدیل کل شبکه</span>
            <CheckCircle2 className="w-5 h-5 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-slate-100 font-mono">
            {kpis.platform_conversion_rate || 0}٪
          </div>
          <span className="text-[11px] text-slate-400">نرخ نهایی موفقیت پرداخت در کشور</span>
        </Card>
      </div>

      {/* Merchant Health Index with Search, Filters and Pagination */}
      <Card className="shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Users className="w-5 h-5 text-zarinpal-blue" />
              <span>رتبه‌بندی و وضعیت سلامت پذیرندگان زرین‌پال (Merchant Health Index)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              نمایش رتبه‌بندی پذیرندگان با قابلیت جستجو در میان میلیون‌ها سابقه
            </p>
          </div>

          {/* Search & Status Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجوی شناسه یا صنف..."
                className="pr-8 pl-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:ring-2 focus:ring-zarinpal-blue outline-none"
              />
              <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            </form>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 outline-none"
            >
              <option value="ALL">همه وضعیت‌ها</option>
              <option value="healthy">وضعیت عالی (سبز)</option>
              <option value="warning">ریسک متوسط (زرد)</option>
              <option value="critical">بحرانی (قرمز)</option>
            </select>
          </div>
        </div>

        {/* Paginated Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
          <table className="w-full text-xs text-right">
            <thead className="text-[11px] text-slate-500 uppercase bg-slate-50 dark:bg-slate-800/60 font-bold">
              <tr>
                <th className="px-4 py-3">شناسه پذیرنده</th>
                <th className="px-4 py-3">صنف فعالیت</th>
                <th className="px-4 py-3">کل سشن‌ها</th>
                <th className="px-4 py-3">سشن موفق</th>
                <th className="px-4 py-3">نرخ تبدیل</th>
                <th className="px-4 py-3">حجم فروش (GMV)</th>
                <th className="px-4 py-3">شاخص سلامت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono">
              {merchants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400 font-sans">
                    پذیرنده‌ای با این مشخصات یافت نشد.
                  </td>
                </tr>
              ) : (
                merchants.map((m: any, i: number) => (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-slate-100">{m.merchant_key}</td>
                    <td className="px-4 py-3.5 text-slate-500 font-sans">{m.category_title}</td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400">{m.total_sessions ? Number(m.total_sessions).toLocaleString('fa-IR') : '۰'}</td>
                    <td className="px-4 py-3.5 text-emerald-600 dark:text-emerald-400 font-bold">{m.verified_sessions ? Number(m.verified_sessions).toLocaleString('fa-IR') : '۰'}</td>
                    <td className="px-4 py-3.5 font-bold">{m.conversion_rate}٪</td>
                    <td className="px-4 py-3.5 font-bold text-zarinpal-blue">{m.gmv_formatted}</td>
                    <td className="px-4 py-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold font-sans ${
                        m.health_color === 'emerald' ? 'bg-emerald-500/10 text-emerald-500' :
                        m.health_color === 'amber' ? 'bg-amber-500/10 text-amber-500' : 'bg-rose-500/10 text-rose-500'
                      }`}>
                        {m.health_status} ({m.health_score})
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
          <span className="text-slate-500">
            صفحه {pagination.page} از {pagination.total_pages} (مجموع: {Number(pagination.total_merchants).toLocaleString('fa-IR')} پذیرنده)
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={pagination.page <= 1}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(pagination.total_pages, p + 1))}
              disabled={pagination.page >= pagination.total_pages}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </Card>

      {/* Platform PSP Health Matrix */}
      <Card className="shadow-xl space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Server className="w-5 h-5 text-emerald-500" />
          <span>ماتریس پایداری سوئیچ درگاه‌های PSP کل شبکه</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {pspHealth.map((psp: any, i: number) => (
            <div key={i} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900 dark:text-slate-100">{psp.psp_code}</span>
                <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                  psp.success_rate >= 80 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                }`}>
                  {psp.success_rate}٪ موفقیت
                </span>
              </div>
              <div className="text-[11px] text-slate-500 space-y-1 font-mono">
                <div className="flex justify-between">
                  <span>کل تلاش‌ها:</span>
                  <span className="font-bold">{psp.total_attempts ? Number(psp.total_attempts).toLocaleString('fa-IR') : '۰'}</span>
                </div>
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>تلاش موفق:</span>
                  <span className="font-bold">{psp.verified_attempts ? Number(psp.verified_attempts).toLocaleString('fa-IR') : '۰'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
