'use client';

import { useState, useEffect } from 'react';
import { Plug, Key, Copy, CheckCircle2, Code2, Terminal, RefreshCw, Cpu, ExternalLink } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

export default function AgentIntegrationPage() {
  const [snippets, setSnippets] = useState<any>(null);
  const [toolsSchema, setToolsSchema] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedLang, setSelectedLang] = useState<'python' | 'typescript' | 'curl'>('python');
  const [copied, setCopied] = useState(false);
  const [apiLiveResponse, setApiLiveResponse] = useState<any>(null);
  const [testingApi, setTestingApi] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch('/api/v1/agent/code-snippets?merchant_key=M145').then((r) => r.json()),
      fetch('/api/v1/agent/tools').then((r) => r.json()),
    ])
      .then(([snipData, toolData]) => {
        setSnippets(snipData);
        setToolsSchema(toolData.tools || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const handleCopySnippet = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleTestLiveAgentAPI = async () => {
    setTestingApi(true);
    try {
      const res = await fetch('/api/v1/agent/intelligence?merchant_key=M145');
      const data = await res.json();
      setApiLiveResponse(data);
    } catch (err) {
      console.error(err);
    } finally {
      setTestingApi(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="در حال دریافت مشخصات اتصال ایجنت و ابزارهای Function Calling..." />;
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Plug className="w-6 h-6 text-zarinpal-blue" />
          <span>مرکز یکپارچه‌سازی و اتصال به ایجنت‌های هوش مصنوعی (Agent SDK Hub)</span>
        </h1>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          قابلیت فراخوانی مستقیم هوش تجاری زرین‌پال در ایجنت‌های اختصاصی پذیرنده (LangChain, CrewAI, AutoGen, OpenAI, Gemini)
        </p>
      </div>

      {/* Integration Methods Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card className="shadow-xl space-y-2 border-r-4 border-r-zarinpal-blue">
          <div className="flex items-center gap-2 text-zarinpal-blue font-bold text-sm">
            <Cpu className="w-4 h-4" />
            <span>OpenAPI Function Calling</span>
          </div>
          <p className="text-xs text-slate-500">
            طرحواره ساختاریافته JSON Tool Calling برای تعبیه مستقیم در متغیر `tools` مدل‌های زبانی.
          </p>
        </Card>

        <Card className="shadow-xl space-y-2 border-r-4 border-r-emerald-500">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
            <Key className="w-4 h-4" />
            <span>REST API Endpoint</span>
          </div>
          <p className="text-xs text-slate-500">
            فید لحظه‌ای JSON با خروجی‌های ساختاریافته ۵ مؤلفه‌ای و بدون تخیل عدد.
          </p>
        </Card>

        <Card className="shadow-xl space-y-2 border-r-4 border-r-zarinpal-gold">
          <div className="flex items-center gap-2 text-zarinpal-gold font-bold text-sm">
            <Code2 className="w-4 h-4" />
            <span>کدهای آماده Python & JS</span>
          </div>
          <p className="text-xs text-slate-500">
            نمونه کدهای آماده کپی جهت راه‌اندازی در کمتر از ۲ دقیقه بر روی سیستم پذیرنده.
          </p>
        </Card>
      </div>

      {/* Code Snippets Box */}
      <Card className="shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-zarinpal-blue" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              نمونه کدهای اتصال ایجنت (SDK & Tool Wrappers)
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs">
              <button
                onClick={() => setSelectedLang('python')}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  selectedLang === 'python' ? 'bg-zarinpal-blue text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Python (LangChain)
              </button>
              <button
                onClick={() => setSelectedLang('typescript')}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  selectedLang === 'typescript' ? 'bg-zarinpal-blue text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                TypeScript / Node
              </button>
              <button
                onClick={() => setSelectedLang('curl')}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  selectedLang === 'curl' ? 'bg-zarinpal-blue text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                cURL
              </button>
            </div>

            <button
              onClick={() => handleCopySnippet(snippets?.[selectedLang] || '')}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'کپی شد!' : 'کپی کد'}</span>
            </button>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950 text-slate-200 font-mono text-xs overflow-x-auto border border-slate-800 dir-ltr text-left">
          <pre>{snippets?.[selectedLang] || '// Loading code snippets...'}</pre>
        </div>
      </Card>

      {/* Function Calling Tools Schema */}
      <Card className="shadow-xl space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Cpu className="w-5 h-5 text-zarinpal-blue" />
          <span>ابزارهای ساختاریافته در دسترس (Available Agent Tools)</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {toolsSchema.map((tool: any, idx: number) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2 text-xs"
            >
              <div className="flex justify-between items-center">
                <span className="font-mono font-bold text-zarinpal-blue dir-ltr">{tool.name}</span>
                <span className="px-2 py-0.5 rounded bg-blue-500/10 text-zarinpal-blue text-[10px] font-mono">
                  GET
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{tool.description}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Live API Tester */}
      <Card className="shadow-xl space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              تست زنده وب‌سرویس ایجنت (Live Agent Response Tester)
            </h2>
            <p className="text-xs text-slate-500">ارسال درخواست زنده به `/api/v1/agent/intelligence`</p>
          </div>

          <button
            onClick={handleTestLiveAgentAPI}
            disabled={testingApi}
            className="flex items-center gap-2 px-4 py-2 bg-zarinpal-blue text-white rounded-xl text-xs font-semibold hover:bg-blue-600 transition disabled:opacity-50"
          >
            {testingApi ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
            <span>ارسال درخواست تست</span>
          </button>
        </div>

        {apiLiveResponse && (
          <div className="p-4 rounded-2xl bg-slate-950 text-emerald-400 font-mono text-xs overflow-x-auto max-h-80 border border-slate-800 dir-ltr text-left">
            <pre>{JSON.stringify(apiLiveResponse, null, 2)}</pre>
          </div>
        )}
      </Card>
    </div>
  );
}
