'use client';

import { useState, useEffect } from 'react';
import { Settings, Bot, Key, Save, ShieldAlert, Cpu, Sparkles, CheckCircle2, AlertCircle, Loader2, Play, RefreshCw, Globe, Layers, ArrowRightLeft, ShieldCheck, Copy, Check } from 'lucide-react';
import { Card } from '../../../components/ui/Card';

export default function AdminSettingsPage() {
  // Primary Agent State
  const [provider, setProvider] = useState('gemini');
  const [model, setModel] = useState('gemini-2.0-flash');
  const [modelsList, setModelsList] = useState<string[]>(['gemini-2.0-flash', 'gemini-1.5-pro', 'gemini-2.0-flash-lite']);
  const [modelsUrl, setModelsUrl] = useState('https://generativelanguage.googleapis.com/v1beta/models');
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [temperature, setTemperature] = useState(0.3);
  const [systemPrompt, setSystemPrompt] = useState('شما تحلیل‌گر هوش تجاری ارشد پلتفرم زرین‌پال هستید. پاسخ‌های دقیق، شفاف و مستند به زبان فارسی ارائه دهید.');

  // Backup Agent State (Failover)
  const [backupProvider, setBackupProvider] = useState('openai');
  const [backupModel, setBackupModel] = useState('gpt-4o-mini');
  const [backupApiKey, setBackupApiKey] = useState('');
  const [autoFailoverEnabled, setAutoFailoverEnabled] = useState(true);

  // Custom Admin Login URL State
  const [customLoginPath, setCustomLoginPath] = useState('/admin/login');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [saveUrlMessage, setSaveUrlMessage] = useState<string | null>(null);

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
      const [aiRes, secRes] = await Promise.all([
        fetch('/api/admin/ai/config'),
        fetch('/api/auth/admin-login-url'),
      ]);

      if (aiRes.ok) {
        const data = await aiRes.json();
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

        if (data.backup_agent) {
          setBackupProvider(data.backup_agent.provider || 'openai');
          setBackupModel(data.backup_agent.model || 'gpt-4o-mini');
          setBackupApiKey(data.backup_agent.masked_api_key || '');
        }
        setAutoFailoverEnabled(data.auto_failover_on_token_limit ?? true);
      }

      if (secRes.ok) {
        const secData = await secRes.json();
        setCustomLoginPath(secData.custom_admin_login_path || '/admin/login');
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

  const handleSaveAI = async (e: React.FormEvent) => {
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
          backup_provider: backupProvider,
          backup_model: backupModel,
          backup_api_key: backupApiKey,
          auto_failover_enabled: autoFailoverEnabled,
        }),
      });

      if (res.ok) {
        setSaveMessage('پیکربندی هوش مصنوعی و ایجنت پشتیبان با موفقیت ذخیره شد.');
        setTimeout(() => setSaveMessage(null), 3500);
      }
    } catch (e) {
      alert('خطا در ذخیره‌سازی پیکربندی');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveCustomLoginUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveUrlMessage(null);
    try {
      const res = await fetch('/api/auth/admin-login-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ custom_path: customLoginPath }),
      });
      if (res.ok) {
        setSaveUrlMessage('آدرس اختصاصی ورود ادمین با موفقیت ذخیره شد.');
        setTimeout(() => setSaveUrlMessage(null), 3500);
      }
    } catch (e) {
      alert('خطا در ذخیره آدرس ورود');
    }
  };

  const handleCopyLoginUrl = () => {
    const fullUrl = `${window.location.origin}${customLoginPath}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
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
        <span>در حال فراخوانی تنظیمات هسته هوش مصنوعی و امنیت...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-vazirmatn">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Settings className="w-6 h-6 text-zarinpal-blue" />
          <span>پیکربندی هوش مصنوعی و امنیت دسترسی مدیران</span>
        </h1>
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
          تنظیم ارائه‌دهنده اصلی و پشتیبان هوش مصنوعی (Google Gemini، OpenAI و Ollama)، آدرس‌های اختصاصی ورود ادمین و امنیت پلتفرم
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Settings Form */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* 1. Custom Admin Login URL Card */}
          <Card className="shadow-xl space-y-4 border-r-4 border-r-zarinpal-gold">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-zarinpal-gold" />
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  تنظیم URL اختصاصی ورود ادمین (Custom Admin Login Path)
                </h2>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              جهت ارتقای امنیت و پنهان‌سازی صفحه لاگین ادمین، می‌توانید یک مسیر اختصاصی و مبهم (مانند <code className="font-mono text-zarinpal-gold">/admin/secure-portal-99</code>) تعریف کنید:
            </p>

            <form onSubmit={handleSaveCustomLoginUrl} className="flex flex-col sm:flex-row gap-3 items-center">
              <div className="relative flex-1 w-full">
                <input
                  type="text"
                  value={customLoginPath}
                  onChange={(e) => setCustomLoginPath(e.target.value)}
                  placeholder="/admin/secure-portal"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-left outline-none focus:ring-2 focus:ring-zarinpal-gold"
                  dir="ltr"
                />
              </div>

              <div className="flex gap-2 w-full sm:w-auto">
                <button
                  type="submit"
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-zarinpal-gold text-slate-950 font-bold text-xs hover:bg-yellow-500 transition shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره آدرس</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyLoginUrl}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold text-xs transition"
                  title="کپی لینک کامل"
                >
                  {copiedUrl ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </form>

            {saveUrlMessage && (
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 animate-fadeIn">
                {saveUrlMessage}
              </p>
            )}
          </Card>

          {/* 2. AI Multi-Agent Settings Form */}
          <Card className="shadow-xl space-y-6">
            <div className="flex items-center gap-2 mb-2">
              <Cpu className="w-5 h-5 text-zarinpal-blue" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">۱. ایجنت اصلی (Primary AI Agent)</h2>
            </div>

            <form onSubmit={handleSaveAI} className="space-y-6">
              {/* Provider Tabs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'gemini', label: 'Google Gemini SDK', desc: 'مدل استاندارد و رسمی جمینای (اصلی)' },
                  { id: 'openai', label: 'OpenAI API', desc: 'مدل‌های سری GPT-4o و O1' },
                  { id: 'ollama', label: 'Local Ollama', desc: 'اجرای لوکال بدون نیاز به اینترنت' },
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

              {/* Model Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">انتخاب مدل ایجنت اصلی</label>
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
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">کلید دسترسی ایجنت اصلی (API Key)</label>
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

              {/* Backup Agent Section (Failover) */}
              <div className="p-5 rounded-3xl bg-amber-500/5 border border-amber-500/20 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ArrowRightLeft className="w-5 h-5 text-zarinpal-gold" />
                    <h3 className="font-extrabold text-xs text-slate-900 dark:text-slate-100">
                      ۲. ایجنت بکاپ و پشتیبان اضطراری (Backup Agent Failover)
                    </h3>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={autoFailoverEnabled}
                      onChange={(e) => setAutoFailoverEnabled(e.target.checked)}
                      className="rounded text-zarinpal-gold focus:ring-zarinpal-gold"
                    />
                    <span>سوئیچ خودکار در صورت اتمام توکن</span>
                  </label>
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  در صورتی که توکن‌های ایجنت اول به پایان برسد یا خطای محدودیت کوئری (HTTP 429) دریافت شود، سیستم بلافاصله و بدون وقفه پردازش را به ایجنت بکاپ زیر واگذار می‌کند.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">سرویس بکاپ:</label>
                    <select
                      value={backupProvider}
                      onChange={(e) => setBackupProvider(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      <option value="openai">OpenAI</option>
                      <option value="gemini">Google Gemini (کلید دوم)</option>
                      <option value="ollama">Ollama لوکال</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">مدل بکاپ:</label>
                    <input
                      type="text"
                      value={backupModel}
                      onChange={(e) => setBackupModel(e.target.value)}
                      placeholder="gpt-4o-mini"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-left"
                      dir="ltr"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">کلید API بکاپ:</label>
                    <input
                      type="password"
                      value={backupApiKey}
                      onChange={(e) => setBackupApiKey(e.target.value)}
                      placeholder="sk-..."
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-left"
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-zarinpal-blue hover:bg-blue-600 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>ذخیره پیکربندی ایجنت‌ها</span>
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
        </div>

        {/* Live Test Results & Checkpointing Info Card */}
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

          {/* Checkpoint & Resumability Feature Card */}
          <Card className="shadow-xl bg-slate-900 text-white border-none space-y-3">
            <h4 className="font-bold text-xs flex items-center gap-1.5 text-emerald-400">
              <Layers className="w-4 h-4" />
              <span>مکانیزم ذخیره وضعیت و ادامه کار (Zero Token Waste)</span>
            </h4>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              تمامی گام‌های تحلیلی ایجنت دارای مکانیزم Checkpointing هستند. در صورت قطعی اتصال در میانه تحلیل، پس از برقراری مجدد اتصال، پردازش دقیقاً از همان گام قطع‌شده ادامه می‌یابد و هیچ توکن اضافی برای مراحل تکمیل‌شده قبلی مصرف نخواهد شد.
            </p>
          </Card>
        </div>

      </div>
    </div>
  );
}
