'use client';

import { FormEvent, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Filter, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { apiJson } from '../../lib/api';
import { Card } from '../ui/Card';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { toPersianDigits } from '../../lib/utils';

const statusLabel: Record<string, string> = { Verified: 'تأییدشده', Failed: 'ناموفق', Paid: 'پرداخت‌شده/تأییدنهایی‌نشده', Reversed: 'برگشت‌خورده', InBank: 'در بانک', NoAttempt: 'بدون تلاش' };

export function TransactionsView({ admin = false }: { admin?: boolean }) {
  const [data, setData] = useState<any>({ items: [], pagination: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [merchantKey, setMerchantKey] = useState('');
  const [status, setStatus] = useState('');
  const [psp, setPsp] = useState('');
  const [page, setPage] = useState(1);

  const load = async (targetPage = page) => {
    setLoading(true);
    setError('');
    const query = new URLSearchParams({ page: String(targetPage), limit: '25' });
    if (search.trim()) query.set('search', search.trim());
    if (admin && merchantKey.trim()) query.set('merchant_key', merchantKey.trim());
    if (status) query.set('status', status);
    if (psp.trim()) query.set('psp_code', psp.trim());
    try {
      const response = await apiJson(`${admin ? '/api/admin/transactions' : '/api/transactions'}?${query}`);
      setData(response);
      setPage(targetPage);
    } catch (reason: any) {
      setError(reason.message || 'دریافت تراکنش‌ها ناموفق بود.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(1); }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    load(1);
  };

  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, total_pages: 1, total: 0 };
  const badge = (value: string) => value === 'Verified'
    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    : 'bg-rose-500/10 text-rose-700 dark:text-rose-300';

  return (
    <div className="space-y-6 pb-12 font-vazirmatn">
      <div className="flex flex-col gap-2 border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="text-xl font-black text-slate-900 dark:text-white sm:text-2xl">{admin ? 'تمام تراکنش‌های پلتفرم' : 'تراکنش‌های پذیرنده'}</h1>
        <p className="text-xs leading-6 text-slate-500">هر ردیف یک سشن خرید مستقل است؛ تعداد تلاش‌های بانکی جداگانه نمایش داده می‌شود.</p>
      </div>

      <Card className="p-4 sm:p-5">
        <form onSubmit={submit} className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          <label className="xl:col-span-2">
            <span className="mb-1.5 block text-[11px] font-bold text-slate-600 dark:text-slate-300">شماره پیگیری سشن یا ترمینال</span>
            <div className="relative">
              <Search className="absolute right-3 top-3.5 h-4 w-4 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} inputMode="search" placeholder="مثال: ۱۳۷۱۸۲۳" className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-10 pl-3 text-sm outline-none focus:ring-2 focus:ring-zarinpal-blue dark:border-slate-700 dark:bg-slate-900" />
            </div>
          </label>
          {admin && <label>
            <span className="mb-1.5 block text-[11px] font-bold text-slate-600 dark:text-slate-300">شناسه پذیرنده</span>
            <input value={merchantKey} onChange={(e) => setMerchantKey(e.target.value)} placeholder="M145" dir="ltr" className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-zarinpal-blue dark:border-slate-700 dark:bg-slate-900" />
          </label>}
          <label>
            <span className="mb-1.5 block text-[11px] font-bold text-slate-600 dark:text-slate-300">وضعیت سشن</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900">
              <option value="">همه وضعیت‌ها</option><option value="Verified">تأییدشده</option><option value="Failed">ناموفق</option><option value="Paid">پرداخت‌شده</option><option value="Reversed">برگشت‌خورده</option>
            </select>
          </label>
          <label>
            <span className="mb-1.5 block text-[11px] font-bold text-slate-600 dark:text-slate-300">کد PSP</span>
            <input value={psp} onChange={(e) => setPsp(e.target.value)} placeholder="PSP-05" dir="ltr" className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-zarinpal-blue dark:border-slate-700 dark:bg-slate-900" />
          </label>
          <button type="submit" className="flex h-11 items-center justify-center gap-2 self-end rounded-xl bg-zarinpal-blue px-4 text-sm font-bold text-white hover:bg-blue-600">
            <Filter className="h-4 w-4" />اعمال فیلتر
          </button>
        </form>
      </Card>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">{error}</div>}
      {loading ? <LoadingSpinner text="در حال واکشی امن تراکنش‌ها..." /> : items.length === 0 ? (
        <Card className="py-12 text-center"><p className="font-bold text-slate-700 dark:text-slate-200">تراکنشی مطابق فیلترها یافت نشد.</p><p className="mt-2 text-xs text-slate-500">در نصب تازه، این حالت تا زمان ورود دیتاست طبیعی است.</p></Card>
      ) : <>
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 md:block">
          <table className="w-full min-w-[980px] text-right text-xs">
            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800/70"><tr>
              <th className="p-3">شماره پیگیری</th>{admin && <th className="p-3">پذیرنده</th>}<th className="p-3">زمان</th><th className="p-3">مبلغ</th><th className="p-3">وضعیت</th><th className="p-3">تلاش‌ها</th><th className="p-3">آخرین PSP</th><th className="p-3">کد پاسخ</th><th className="p-3">کارت رمز‌شده</th>
            </tr></thead>
            <tbody>{items.map((item: any) => <tr key={`${item.merchant_key}-${item.session_key}`} className="border-t border-slate-100 dark:border-slate-800">
              <td className="p-3 font-mono font-bold" dir="ltr">{Number(item.session_key).toLocaleString('fa-IR')}</td>{admin && <td className="p-3 font-mono" dir="ltr">{item.merchant_key}</td>}<td className="p-3 whitespace-nowrap" dir="ltr">{toPersianDigits(item.created_at)}</td><td className="p-3 whitespace-nowrap font-bold">{item.amount_formatted}</td><td className="p-3"><span className={`rounded-full px-2 py-1 font-bold ${badge(item.session_status)}`}>{statusLabel[item.session_status]}</span></td><td className="p-3">{Number(item.attempts_count).toLocaleString('fa-IR')}</td><td className="p-3 font-mono">{item.psp_code || '—'}</td><td className="p-3 font-mono">{item.switch_response_code || '—'}</td><td className="p-3 font-mono">{item.payer_card_key_masked || '—'}</td>
            </tr>)}</tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 gap-3 md:hidden">{items.map((item: any) => <Card key={`${item.merchant_key}-${item.session_key}`} className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-3"><div><span className="text-[10px] text-slate-500">شماره پیگیری</span><p className="font-mono text-base font-black" dir="ltr">{Number(item.session_key).toLocaleString('fa-IR')}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${badge(item.session_status)}`}>{statusLabel[item.session_status]}</span></div>
          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800"><div><span className="text-slate-500">مبلغ</span><p className="mt-1 font-bold">{item.amount_formatted}</p></div><div><span className="text-slate-500">تعداد تلاش</span><p className="mt-1 font-bold">{Number(item.attempts_count).toLocaleString('fa-IR')}</p></div><div><span className="text-slate-500">PSP آخر</span><p className="mt-1 font-mono">{item.psp_code || '—'}</p></div><div><span className="text-slate-500">زمان</span><p className="mt-1 text-[11px]" dir="ltr">{toPersianDigits(item.created_at)}</p></div></div>
          {admin && <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-2 text-xs dark:bg-slate-800"><ShieldCheck className="h-4 w-4 text-zarinpal-blue" />پذیرنده <span dir="ltr" className="font-mono font-bold">{item.merchant_key}</span></div>}
        </Card>)}</div>
      </>}

      <div className="flex flex-col items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-900 sm:flex-row">
        <span>مجموع {Number(pagination.total || 0).toLocaleString('fa-IR')} سشن مستقل</span>
        <div className="flex items-center gap-2"><button aria-label="صفحه قبل" disabled={page <= 1 || loading} onClick={() => load(page - 1)} className="grid h-11 w-11 place-items-center rounded-xl border disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button><span>صفحه {page.toLocaleString('fa-IR')} از {Number(pagination.total_pages || 1).toLocaleString('fa-IR')}</span><button aria-label="صفحه بعد" disabled={page >= pagination.total_pages || loading} onClick={() => load(page + 1)} className="grid h-11 w-11 place-items-center rounded-xl border disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button><button aria-label="به‌روزرسانی" onClick={() => load(page)} className="grid h-11 w-11 place-items-center rounded-xl border"><RefreshCw className="h-4 w-4" /></button></div>
      </div>
    </div>
  );
}
