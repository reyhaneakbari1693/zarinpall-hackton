import { GoogleGenAI } from '@google/genai';
import { getMerchantOpportunities } from '@analytics/opportunity_engine';
import { getMerchantPeerBenchmark, getMerchantRFMSegments } from '@analytics/deep_analytics';

export interface AIChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  structured_card?: unknown;
}

function response(text: string, structuredCard?: unknown): AIChatMessage {
  return {
    id: `msg_${Date.now()}`,
    sender: 'assistant',
    text,
    timestamp: new Date().toISOString(),
    structured_card: structuredCard,
  };
}

/**
 * مسیر سازگاری TypeScript برای دستیار. منبع هر عدد فقط خروجی موتور تحلیل دیتابیس است.
 * API اصلی پروژه FastAPI است، اما این تابع نیز برای جلوگیری از رفتار متفاوت امن نگه داشته می‌شود.
 */
export async function processAIChatRequest(userPrompt: string, merchantKey: string): Promise<AIChatMessage> {
  const opportunities = getMerchantOpportunities(merchantKey);
  const rfm = getMerchantRFMSegments(merchantKey);
  const benchmark = getMerchantPeerBenchmark(merchantKey);

  if (!opportunities.length && !rfm.length && !benchmark.is_eligible_for_benchmark) {
    return response('داده‌ای برای این پذیرنده در پایگاه‌داده وجود ندارد. ابتدا دیتاست را وارد کنید؛ تا آن زمان هیچ عدد یا تحلیلی تولید نمی‌کنم.');
  }

  const context = { opportunities: opportunities.slice(0, 3), rfm, benchmark };
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const result = await ai.models.generateContent({
        model: process.env.AI_MODEL || 'gemini-3.7-flash',
        contents: `نقش: تحلیل‌گر فارسی زرین‌پال.\nتنها منبع عددی مجاز JSON زیر است. عددی را نساز، تخمین نزن و باز‌محاسبه نکن. پاسخ دقیقاً پنج بخش «عنوان رخداد، شواهد عددی، اثر مالی، اقدام اجرایی، ردیابی‌پذیری» داشته باشد. اگر داده کافی نیست صریح اعلام کن.\n<DATA>${JSON.stringify(context)}</DATA>\n<USER_QUESTION>${userPrompt}</USER_QUESTION>`,
      });
      if (result.text) return response(result.text, opportunities[0]);
    } catch (error) {
      console.warn('[AI Assistant] Gemini unavailable; using database-only response.', error);
    }
  }

  const top = opportunities[0];
  if (!top) {
    return response('برای پاسخ دقیق به این پرسش، داده محاسبه‌شده‌ی کافی وجود ندارد. هیچ عدد جایگزین یا تخمینی نمایش داده نمی‌شود.');
  }
  return response(
    `۱. عنوان رخداد: ${top.title}\n۲. شواهد عددی: ${top.observation}\n۳. اثر مالی: ${top.financial_impact_formatted}\n۴. اقدام اجرایی پیشنهادی: ${top.recommended_action}\n۵. ردیابی‌پذیری: ${top.traceability.query_id} — ${top.traceability.formula}`,
    top,
  );
}
