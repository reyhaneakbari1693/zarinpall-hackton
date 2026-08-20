'use client';

import { useState, useEffect } from 'react';
import { Settings, Bot, Key, Save, ShieldAlert, Cpu, Sparkles, CheckCircle2, AlertCircle, Loader2, Play, RefreshCw, Globe } from 'lucide-react';
import { Card } from '../../../components/ui/Card';

export default function AdminSettingsPage() {
  const [provider, setProvider] = useState('gemini');
  const [model, setModel] = useState('gemini-2.0-flash');
  const [modelsList, setModelsList] = useState<string[]>(['gemini-2.0-flash', 'gemini-1.5-pro', 'gemini-2.0-flash-lite']);
  const [modelsUrl, setModelsUrl] = useState('https://generativelanguage.googleapis.com/v1beta/models');
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [temperature, setTemperature] = useState(0.3);
  const [systemPrompt, setSystemPrompt] = useState('شما تحلیل‌گر هوش تجاری ارشد پلتفرم زرین‌پال هستید. پاسخ‌های دقیق، شفاف و مستند به زبان فارسی ارائه دهید.');

  const [loadingConfig, setLoadingConfig] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [modelsFetchMessage, setModelsFetchMessage] = useState<string | null>(null);

  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

  const fetchConfig = async () => {
    setLoadingConfig(true);
    try {
      const res = await fetch('/api/admin/ai/config');
      if (res.ok) {
        const data = await res.json();
        setProvider(data.provider || 'gemini');
        setModel(data.model || 'gemini-2.0-flash');
        setModelsUrl(data.models_url || 'https://generativelanguage.googleapis.com/v1beta/models');
        setApiKey(data.masked_api_key || '');
        setBaseUrl(data.base_url || '');
        setTemperature(data.temperature ?? 0.3);
        setSystemPrompt(data.system_prompt || '');
        if (data.available_models && data.available_models.length > 0) {
          setModelsList(data.available_models);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingConfig(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleProviderChange = (p: string) => {
    setProvider(p);
    setTestResult(null);
    setModelsFetchMessage(null);
    if (p === 'gemini') {
      setModel('gemini-2.0-flash');
      setModelsUrl('https://generativelanguage.googleapis.com/v1beta/models');
      setModelsList(['gemini-2.0-flash', 'gemini-1.5-pro', 'gemini-2.0-flash-lite']);
      setBaseUrl('');
    } else if (p === 'openai') {
      setModel('gpt-4o-mini');
      setModelsUrl('https://api.openai.com/v1/models');
      setModelsList(['gpt-4o-mini', 'gpt-4o', 'o1-mini', 'gpt-3.5-turbo']);
      setBaseUrl('https://api.openai.com/v1');
    } else if (p === 'ollama') {
      setModel('llama3.1:8b');
      setModelsUrl('http://localhost:11434/api/tags');
      setModelsList(['llama3.1:8b', 'mistral', 'qwen2.5:7b']);
      setBaseUrl('http://localhost:11434');
    }
  };

  // Fetch models directly from provider URL
  const handleFetchModelsFromUrl = async () => {
    setIsFetchingModels(true);
    setModelsFetchMessage(null);

    try {
      const res = await fetch('/api/admin/ai/fetch-models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          models_url: modelsUrl,
          api_key: apiKey,
        }),
      });
      const data = await res.json();
      if (res.ok && data.status === 'success' && data.models) {
        setModelsList(data.models);
        if (data.models.length > 0) {
          setModel(data.models[0]);
        }
        setModelsFetchMessage(`تعداد ${data.models.length} مدل با موفقیت از سرور دریافت و به‌روزرسانی شد.`);
      } else {
        setModelsFetchMessage(data.message || 'خطا در دریافت لیست مدل‌ها از URL');
      }
    } catch (e: any) {
      setModelsFetchMessage(`خطا در اتصال: ${e.message}`);
    } finally {
      setIsFetchingModels(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveMessage(null);

    try {
      const res = await fetch('/api/admin/ai/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          model,
          api_key: apiKey,
          models_url: modelsUrl,
          base_url: baseUrl,
          temperature,
          system_prompt: systemPrompt,
          available_models: modelsList,
        }),
      });

      if (res.ok) {
        setSaveMessage('پیکربندی هوش مصنوعی با موفقیت ذخیره شد.');
        setTimeout(() => setSaveMessage(null), 3500);
      }
    } catch (e) {
      alert('خطا در ذخیره‌سازی پیکربندی');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/admin/ai/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          model,
          api_key: apiKey.startsWith('...') ? undefined : apiKey,
          base_url: baseUrl,
        }),
      });
      const data = await res.json();
      setTestResult(data);
    } catch (e: any) {
      setTestResult({ status: 'error', message: e.message || 'خطا در ارتباط با سرور تست' });
    } finally {
      setIsTesting(false);
    }
  };

  if (loadingConfig) {
    return (
      <div className="py-16 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-zarinpal-blue" />
        <span>در حال فراخوانی تنظیمات هسته هوش مصنوعی...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-vazirmatn">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Settings className="w-6 h-6 text-zarinpal-blue" />
          <span>پیکربندی هسته هوش مصنوعی (AI Engine Production Settings)</span>
        </h1>
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
          تنظیمات ارتباطی با سرویس‌های هوش مصنوعی (Google Gemini SDK، OpenAI API و سرورهای لوکال Ollama) جهت تحلیل هوشمند داده‌های پذیرندگان
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* API Settings Form */}
        <Card className="lg:col-span-2 shadow-xl space-y-6">
          <div className="flex items-center gap-2 mb-2">
            <Cpu className="w-5 h-5 text-zarinpal-gold" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">انتخاب مدل و ارائه‌دهنده فعال</h2>
          </div>

          <form onSubmit={handleSave} className="space-y-6">
            {/* Provider Tabs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'gemini', label: 'Google Gemini SDK', desc: 'مدل استاندارد و رسمی جمینای (توصیه‌شده)' },
                { id: 'openai', label: 'OpenAI API', desc: 'مدل‌های سری GPT-4o و O1' },
                { id: 'ollama', label: 'Local Ollama', desc: 'اجرای لوکال بدون نیاز به اینترنت (Llama 3)' },
              ].map((p) => (
                <label
                  key={p.id}
                  className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                    provider === p.id
                      ? 'border-zarinpal-blue bg-blue-50/50 dark:bg-blue-900/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="provider"
                    value={p.id}
                    checked={provider === p.id}
                    onChange={() => handleProviderChange(p.id)}
                    className="sr-only"
                  />
                  <span className="block font-bold text-xs text-slate-900 dark:text-slate-100 mb-1">{p.label}</span>
                  <span className="block text-[11px] text-slate-500 leading-normal">{p.desc}</span>
                </label>
              ))}
            </div>

            {/* Models Request URL & Dynamic Fetch */}
            <div className="space-y-2 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                آدرس درخواست لیست مدل‌ها (Models Request URL):
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Globe className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={modelsUrl}
                    onChange={(e) => setModelsUrl(e.target.value)}
                    className="w-full pr-10 pl-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-left outline-none"
                    dir="ltr"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleFetchModelsFromUrl}
                  disabled={isFetchingModels}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zarinpal-blue text-white text-xs font-bold hover:bg-blue-600 transition disabled:opacity-50"
                >
                  {isFetchingModels ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  <span>دریافت لیست مدل‌ها</span>
                </button>
              </div>

              {modelsFetchMessage && (
                <p className="text-[11px] font-semibold text-zarinpal-blue pt-1">
                  {modelsFetchMessage}
                </p>
              )}
            </div>

            {/* Model Selector based on fetched models */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">انتخاب مدل (Model Identifier)</label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono outline-none"
                >
                  {modelsList.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">درجه خلاقیت (Temperature)</label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={temperature}
                    onChange={(e) => setTemperature(parseFloat(e.target.value))}
                    className="flex-1"
                  />
                  <span className="font-mono text-xs font-bold text-zarinpal-blue px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg">{temperature}</span>
                </div>
              </div>
            </div>

            {/* API Key or Base URL */}
            {provider !== 'ollama' ? (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">کلید دسترسی (API Key)</label>
                <div className="relative">
                  <Key className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={provider === 'gemini' ? 'AIzaSy...' : 'sk-...'}
                    className="w-full pr-10 pl-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-left focus:ring-2 focus:ring-zarinpal-blue outline-none"
                    dir="ltr"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">آدرس سرور لوکال Ollama (Host URL)</label>
                <input
                  type="text"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="http://localhost:11434"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-left focus:ring-2 focus:ring-zarinpal-blue outline-none"
                  dir="ltr"
                />
              </div>
            )}

            {/* System Instruction */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">دستورالعمل سیستم (System Prompt)</label>
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                rows={3}
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 outline-none leading-relaxed"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-zarinpal-blue hover:bg-blue-600 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition disabled:opacity-50"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>ذخیره پیکربندی</span>
              </button>

              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isTesting}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-300 font-bold text-xs transition disabled:opacity-50"
              >
                {isTesting ? <Loader2 className="w-4 h-4 animate-spin text-zarinpal-blue" /> : <Play className="w-4 h-4 text-emerald-500" />}
                <span>تست زنده اتصال (Test Connection)</span>
              </button>
            </div>

            {saveMessage && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4" />
                <span>{saveMessage}</span>
              </div>
            )}
          </form>
        </Card>

        {/* Live Test Results & Info Card */}
        <div className="space-y-6">
          <Card className="shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-zarinpal-gold" />
              <span>نتیجه تست زنده اتصال</span>
            </h3>

            {testResult ? (
              <div className={`p-4 rounded-2xl space-y-2 text-xs font-mono text-left ${
                testResult.status === 'success'
                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/10 border border-rose-500/20 text-rose-600'
              }`} dir="ltr">
                <div className="flex items-center gap-2 font-bold font-sans">
                  {testResult.status === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <AlertCircle className="w-4 h-4 text-rose-500" />}
                  <span>{testResult.message}</span>
                </div>
                {testResult.sample_response && (
                  <p className="text-[11px] font-sans text-slate-600 dark:text-slate-300 border-t border-emerald-500/20 pt-2">
                    پاسخ مدل: {testResult.sample_response}
                  </p>
                )}
                {testResult.latency_ms && (
                  <p className="text-[10px] text-slate-400">تاخیر پاسخگویی: {testResult.latency_ms}ms</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500 leading-relaxed">
                روی دکمه «تست زنده اتصال» کلیک کنید تا صحت API Key و پایداری شبکه با سرور ارائه‌دهنده بررسی شود.
              </p>
            )}
          </Card>

          <Card className="shadow-xl bg-slate-900 text-white border-none space-y-3">
            <h4 className="font-bold text-xs flex items-center gap-1.5 text-zarinpal-gold">
              <ShieldAlert className="w-4 h-4" />
              <span>محرمانگی و امنیت سازمانی</span>
            </h4>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              کلیدهای API در فایل‌های دیتابیس امن و انکریپت‌شده سرور ذخیره می‌شوند و هرگز به سمت کلاینت یا مرورگر پذیرنده ارسال نخواهند شد.
            </p>
          </Card>
        </div>

      </div>
    </div>
  );
}
