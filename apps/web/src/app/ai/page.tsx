'use client';

import { useState } from 'react';
import { Bot, Send, User, Sparkles } from 'lucide-react';
import { AIChatMessage } from '@ai/assistant';
import { OpportunityCardItem } from '../../components/common/OpportunityCardItem';

export default function AIPage() {
  const [messages, setMessages] = useState<AIChatMessage[]>([
    {
      id: 'init_msg',
      sender: 'assistant',
      text: 'سلام! من دستیار هوشمند مالی و تحلیلی پذیرندگان زرین‌پال هستم. چه کمکی در مورد تراکنش‌ها، افت فروش، پایداری درگاه‌ها یا مشتریان از دست من برمی‌آید؟',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [loading, setLoading] = useState(false);

  const sampleQuestions = [
    'چرا فروش من افت کرده؟',
    'وضعیت پایداری درگاه‌ها و خطاهای بانکی چطوره؟',
    'کدام مشتریان من وفادار یا در معرض ریزش هستند؟',
    'مقایسه نرخ تبدیل من با هم‌صنفی‌ها چگونه است؟',
  ];

  const sendMessage = async (textToSend?: string) => {
    const query = textToSend || inputPrompt;
    if (!query.trim()) return;

    const userMsg: AIChatMessage = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputPrompt('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, data]);
    } catch {
      // Fallback response if offline
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          sender: 'assistant',
          text: 'خطا در ارتباط با سرور هوش مصنوعی. لطفاً دوباره تلاش فرمایید.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 h-[calc(100vh-6rem)] flex flex-col justify-between animate-fadeIn">
      {/* Header */}
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-xl font-extrabold text-slate-100 flex items-center gap-3">
          <Bot className="w-6 h-6 text-blue-400" />
          <span>دستیار هوش مصنوعی تحلیلگر کسب‌وکار (AI Business Analyst)</span>
        </h1>
        <p className="text-slate-400 text-xs mt-1">
          پرسش و پاسخ تعاملی به زبان فارسی با قابلیت استخراج دقیق اطلاعات از دیتابیس و فرمت ۵ مؤلفه‌ای
        </p>
      </div>

      {/* Suggested Quick Questions */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <span className="text-slate-500 font-medium flex items-center gap-1 shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-yellow-500" />
          <span>سوالات پیشنهادی:</span>
        </span>
        {sampleQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => sendMessage(q)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white shrink-0 transition"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Messages Stream */}
      <div className="flex-1 overflow-y-auto space-y-4 p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';

          return (
            <div key={msg.id} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
              {!isUser && (
                <div className="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div className={`max-w-2xl space-y-3 ${isUser ? 'items-end' : 'items-start'}`}>
                <div
                  className={`p-4 rounded-2xl text-xs leading-relaxed ${
                    isUser
                      ? 'bg-blue-600 text-white rounded-tl-none font-medium'
                      : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tr-none whitespace-pre-wrap'
                  }`}
                >
                  {msg.text}
                </div>

                {/* Render Structured Opportunity Card if returned */}
                {!isUser && msg.structured_card && (
                  <div className="mt-3 max-w-lg">
                    <OpportunityCardItem card={msg.structured_card} />
                  </div>
                )}
              </div>

              {isUser && (
                <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300 shrink-0">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-slate-400 text-xs p-3">
            <Bot className="w-4 h-4 text-blue-400 animate-spin" />
            <span>دستیار در حال دریافت شواهد از لایه معنایی دیتابیس...</span>
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex items-center gap-3 bg-slate-900 border border-slate-800 p-2 rounded-2xl"
      >
        <input
          type="text"
          value={inputPrompt}
          onChange={(e) => setInputPrompt(e.target.value)}
          placeholder="سوال خود را به زبان فارسی مطرح فرمایید (مثلاً: علت افت فروش دیشب چه بود؟)"
          className="flex-1 bg-transparent px-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!inputPrompt.trim() || loading}
          className="p-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
