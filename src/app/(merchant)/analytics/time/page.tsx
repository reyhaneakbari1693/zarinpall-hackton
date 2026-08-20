'use client';

import { useState, useEffect } from 'react';
import { Clock, RefreshCw, Activity, CalendarDays } from 'lucide-react';
import { Card } from '../../../../components/ui/Card';
import { LoadingSpinner } from '../../../../components/ui/LoadingSpinner';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export default function TimeAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'daily' | 'monthly' | 'seasonal' | 'custom'>('daily');

  const fetchTimeData = () => {
    setLoading(true);
    fetch('/api/analytics/time')
      .then((res) => res.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchTimeData();
  }, []);

  if (loading) {
    return <LoadingSpinner text="در حال پردازش سری‌های زمانی و فصلی..." />;
  }

  const hourly = data?.hourly_distribution || [];
  const weekly = data?.weekly_distribution || [];

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Clock className="w-6 h-6 text-zarinpal-blue" />
            <span>تحلیل‌های زمانی و فصلی (Time Series Analytics)</span>
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            بررسی توزیع زمانی سشن‌ها و فروش جهت برنامه‌ریزی بهینه کمپین‌ها و شناسایی ساعات طلایی
          </p>
        </div>

        <button
          onClick={fetchTimeData}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition shadow-sm"
        >
          <RefreshCw className="w-4 h-4 text-zarinpal-blue" />
          <span>به‌روزرسانی</span>
        </button>
      </div>

      {/* Internal Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
        <CalendarDays className="w-5 h-5 text-slate-400 mr-1" />
        {[
          { id: 'daily', label: 'تحلیل روزانه (۲۴ ساعته)' },
          { id: 'monthly', label: 'تحلیل هفتگی و ماهانه' },
          { id: 'seasonal', label: 'روند فصلی (۳ ماهه / ۶ ماهه)' },
          { id: 'custom', label: 'بازه تاریخ دلخواه' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold transition whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-zarinpal-blue text-white shadow-md shadow-blue-500/20'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content Based on Tab */}
      {activeTab === 'daily' && (
        <div className="space-y-6">
          <Card className="shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Activity className="w-5 h-5 text-zarinpal-gold" />
                <span>الگوی ۲۴ ساعته شبانه‌روز (ساعات طلایی)</span>
              </h2>
              <span className="text-sm font-bold bg-blue-50 text-zarinpal-blue dark:bg-blue-500/10 px-4 py-1.5 rounded-lg border border-blue-100 dark:border-blue-500/20">
                ساعت اوج ترافیک: {data?.peak_hour || '14:00'}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              نمایش حجم سشن‌های ایجادشده در برابر پرداخت‌های موفق به تفکیک ساعات شبانه‌روز. ایده‌آل برای زمان‌بندی ارسال پیامک و ایمیل مارکتینگ.
            </p>

            <div className="h-80 w-full pt-4" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hourly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSuccess" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="hour" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', border: 'none' }}
                  />
                  <Area type="monotone" dataKey="sessions" name="کل سشن‌ها" stroke="#3B82F6" fillOpacity={1} fill="url(#colorTotal)" />
                  <Area type="monotone" dataKey="verified" name="خرید موفق" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#colorSuccess)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'monthly' && (
        <div className="space-y-6">
          <Card className="shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Activity className="w-5 h-5 text-zarinpal-blue" />
              <span>توزیع ترافیک در ایام هفته</span>
            </h2>
            <div className="h-80 w-full pt-4" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="day_fa" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', border: 'none' }}
                  />
                  <Bar dataKey="verified" name="موفق" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="failed" name="ناموفق" fill="#F43F5E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {(activeTab === 'seasonal' || activeTab === 'custom') && (
        <Card className="shadow-xl p-12 text-center bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <CalendarDays className="w-16 h-16 text-slate-300 dark:text-slate-700 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-slate-700 dark:text-slate-300 mb-2">این بخش در حال توسعه است</h3>
          <p className="text-slate-500 text-sm">
            امکان انتخاب بازه زمانی دلخواه و مقایسه فصلی به زودی به پنل اضافه خواهد شد. لطفاً از تب‌های روزانه و هفتگی استفاده کنید.
          </p>
        </Card>
      )}
    </div>
  );
}
