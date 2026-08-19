'use client';

import { useState, useEffect } from 'react';
import { Bot, Settings, Send, Sparkles, Server, Key, BrainCircuit, User, RefreshCw, CheckCircle2 } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { OpportunityCard } from '../../components/cards/OpportunityCard';

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  structured_card?: any;
}

export default function AIPage() {
  const [showSettings, setShowSettings] = useState(false);
  const [provider, setProvider] = useState('gemini');
  const [apiKey, setApiKey] = useState('');
  const [modelName, setModelName] = useState('gemini-2.5-flash');
  const [configSaved, setConfigSaved] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'سلام! من دستیار هوشمند مالی و تصمیم‌گیری پذیرندگان زرین‌پال هستم. چه کمکی در تحلیل شاخص‌های کلیدی، افت فروش، پایداری درگاه‌ها یا وفاداری مشتریان از دست من برمی‌آید؟',
      timestamp: new Date().toISOString(),
    },
  ]);

  const suggestions = [
    'چرا نرخ تبدیل و فروش اخیراً افت کرده است؟',
    'وضعیت پایداری درگاه‌ها و خطاهای بانکی چگونه است؟',
    'کدام مشتریان وفادار یا در معرض خطر ریزش هستند؟',
    'مقایسه نرخ تبدیل من با هم‌صنفی‌ها در چه وضعیتی است؟',
  ];

  // Fetch initial AI config
  useEffect(() => {
    fetch('/api/ai/config')
      .then((res) => res.json())
      .then((data) => {
        if (data.provider) setProvider(data.provider);
        if (data.model_name) setModelName(data.model_name);
        if (data.api_key) setApiKey(data.api_key);
      })
      .catch(() => {});
  }, []);

  const handleSaveConfig = async () => {
    try {
      await fetch('/api/ai/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          model_name: modelName,
          api_key: apiKey,
        }),
      });
      setConfigSaved(true);
      setTimeout(() => setConfigSaved(false), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const messageText = textToSend || query;
    if (!messageText.trim() || loading) return;

    const userMessage: Message = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: messageText,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setQuery('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageText,
          merchant_key: 'M145',
        }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, data]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          sender: 'assistant',
          text: 'خطا در برقراری ارتباط با سرویس هوش مصنوعی. لطفاً مجدداً تلاش فرمایید.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto h-[calc(100vh-8rem)] flex flex-col animate-fadeIn">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Bot className="w-6 h-6 text-zarinpal-blue" />
            دستیار هوشمند و تحلیلگر تصمیم‌گیری زرین‌پال
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            پاسخ‌گویی ساختاریافته ۵ مؤلفه‌ای با استناد مستقیم به داده‌های دیتابیس بدون تخیل عدد
          </p>
        </div>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
            showSettings
              ? 'bg-zarinpal-blue text-white border-zarinpal-blue'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>تنظیمات مدل و API Key</span>
        </button>
      </div>

      {/* Settings Modal/Card */}
      {showSettings && (
        <Card className="animate-in fade-in slide-in-from-top-4 duration-300 border-zarinpal-blue/30 shadow-xl">
          <h3 className="text-base font-bold mb-4 flex items-center gap-2 text-slate-800 dark:text-slate-100">
            <BrainCircuit className="w-5 h-5 text-zarinpal-blue" />
            تنظیمات سرویس هوش مصنوعی (LLM Providers)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1">
                <Server className="w-4 h-4 text-slate-400" />
                سرویس‌دهنده (Provider)
              </label>
              <select
                value={provider}
                onChange={(e) => {
                  setProvider(e.target.value);
                  if (e.target.value === 'gemini') setModelName('gemini-2.5-flash');
                  if (e.target.value === 'openai') setModelName('gpt-4o-mini');
                  if (e.target.value === 'ollama') setModelName('llama3');
                }}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-zarinpal-blue outline-none"
              >
                <option value="gemini">Google Gemini API</option>
                <option value="openai">OpenAI API</option>
                <option value="ollama">Ollama Local (لوکال)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1">
                <Key className="w-4 h-4 text-slate-400" />
                {provider === 'ollama' ? 'آدرس سرور لوکال (Base URL)' : 'کلید دسترسی (API Key)'}
              </label>
              <input
                type={provider === 'ollama' ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={provider === 'ollama' ? 'http://localhost:11434' : 'AIzaSy... یا sk-...'}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-zarinpal-blue outline-none text-left"
                dir="ltr"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                نام مدل (Model Name)
              </label>
              <input
                type="text"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-zarinpal-blue outline-none text-left"
                dir="ltr"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-between items-center">
            {configSaved ? (
              <span className="text-xs text-emerald-500 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                تنظیمات ذخیره شد.
              </span>
            ) : (
              <span className="text-xs text-slate-400">
                در صورت خالی بودن کلید، سیستم از موتور تحلیل معنایی بدون تخیل عدد استفاده می‌کند.
              </span>
            )}
            <button
              onClick={handleSaveConfig}
              className="px-4 py-2 bg-zarinpal-blue text-white rounded-xl text-xs font-medium hover:bg-blue-600 transition-colors shadow-lg shadow-zarinpal-blue/20"
            >
              ذخیره تنظیمات
            </button>
          </div>
        </Card>
      )}

      {/* Chat Area */}
      <Card className="flex-1 flex flex-col p-0 overflow-hidden bg-white/60 dark:bg-slate-900/60 shadow-xl border-slate-200/80 dark:border-slate-800/80">
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div key={msg.id} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
                {!isUser && (
                  <div className="w-9 h-9 rounded-xl bg-zarinpal-blue/10 border border-zarinpal-blue/20 flex items-center justify-center text-zarinpal-blue flex-shrink-0">
                    <Bot className="w-5 h-5" />
                  </div>
                )}

                <div className={`max-w-2xl space-y-3 ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`p-4 rounded-2xl text-xs leading-relaxed ${
                      isUser
                        ? 'bg-zarinpal-blue text-white rounded-tl-none font-medium shadow-md'
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-tr-none whitespace-pre-wrap shadow-sm'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {/* Render Structured Opportunity Card inside chat */}
                  {!isUser && msg.structured_card && (
                    <div className="mt-3 max-w-lg">
                      <OpportunityCard opp={msg.structured_card} />
                    </div>
                  )}
                </div>

                {isUser && (
                  <div className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 flex-shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-2 text-slate-500 text-xs p-3">
              <RefreshCw className="w-4 h-4 text-zarinpal-blue animate-spin" />
              <span>دستیار در حال تحلیل داده‌های واقعی دیتابیس...</span>
            </div>
          )}
        </div>

        {/* Suggestions */}
        <div className="px-6 py-3 flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30">
          {suggestions.map((s, i) => (
            <button
              key={i}
              onClick={() => handleSendMessage(s)}
              className="text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <Sparkles className="w-3 h-3 text-zarinpal-gold" />
              {s}
            </button>
          ))}
        </div>

        {/* Input Area */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800"
        >
          <div className="relative flex items-center">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="سوال خود را درباره شاخص‌ها و تصمیم‌گیری فروشگاه بپرسید..."
              className="w-full bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-full pl-12 pr-6 py-3 text-xs focus:ring-2 focus:ring-zarinpal-blue outline-none text-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={!query.trim() || loading}
              className="absolute left-2 p-2 rounded-full bg-zarinpal-blue text-white hover:bg-blue-600 transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
