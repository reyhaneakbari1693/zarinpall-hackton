'use client';

import { useState } from 'react';
import { Settings, Bot, Key, Save, ShieldAlert, Cpu } from 'lucide-react';
import { Card } from '../../../components/ui/Card';

export default function AdminSettingsPage() {
  const [provider, setProvider] = useState('gemini');
  const [apiKey, setApiKey] = useState('AIzaSyB...mock...');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setTimeout(() => setIsSaving(false), 1000);
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Settings className="w-6 h-6 text-zarinpal-blue" />
          <span>پیکربندی هسته هوش مصنوعی (AI Engine Settings)</span>
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          تنظیمات زیر ساختاری ایجنت‌های هوشمند که در داشبورد تمامی پذیرندگان سرویس‌دهی می‌کنند. این بخش منحصراً در دسترس ادمین‌های سیستم است.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* API Settings Form */}
        <Card className="lg:col-span-2 shadow-xl space-y-6">
          <div className="flex items-center gap-2 mb-2">
            <Cpu className="w-5 h-5 text-zarinpal-gold" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">انتخاب ارائه‌دهنده (Provider)</h2>
          </div>

          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { id: 'gemini', label: 'Google Gemini', desc: 'مدل پیش‌فرض (Gemini 2.0 Flash)' },
                { id: 'openai', label: 'OpenAI', desc: 'GPT-4o (نیاز به پراکسی)' },
                { id: 'ollama', label: 'Local Ollama', desc: 'مدل‌های متن‌باز (Llama 3, Mistral)' },
              ].map((p) => (
                <label
                  key={p.id}
                  className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    provider === p.id
                      ? 'border-zarinpal-blue bg-blue-50 dark:bg-blue-900/10'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="provider"
                    value={p.id}
                    checked={provider === p.id}
                    onChange={() => setProvider(p.id)}
                    className="sr-only"
                  />
                  <span className="block font-bold text-sm text-slate-900 dark:text-slate-100 mb-1">{p.label}</span>
                  <span className="block text-[11px] text-slate-500">{p.desc}</span>
                </label>
              ))}
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">کلید دسترسی (API Key)</label>
              <div className="relative">
                <Key className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full pl-4 pr-12 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-zarinpal-blue outline-none transition text-left"
                  dir="ltr"
                />
              </div>
              <p className="text-[11px] text-slate-500">توجه: کلید امنیتی پس از ذخیره‌سازی رمزنگاری (Encrypt) می‌شود.</p>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto px-8 py-3 rounded-xl bg-zarinpal-blue text-white font-bold text-sm shadow-lg shadow-blue-500/30 hover:scale-105 transition-all flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'در حال ذخیره‌سازی...' : 'ذخیره پیکربندی'}</span>
            </button>
          </form>
        </Card>

        {/* Info & Warnings */}
        <div className="space-y-6">
          <Card className="shadow-xl bg-slate-900 text-white border-none relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Bot className="w-32 h-32" />
            </div>
            <div className="relative z-10">
              <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-yellow-500" />
                حریم خصوصی پذیرندگان
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                طبق پروتکل‌های امنیتی سیستم، ایجنت هوشمند هرگز به داده‌های حساس خام دسترسی ندارد. فقط جداول تجمیع‌شده (Aggregated) و بدون نام افراد جهت تحلیل در اختیار موتور LLM قرار می‌گیرند.
              </p>
            </div>
          </Card>
        </div>

      </div>
    </div>
  );
}
