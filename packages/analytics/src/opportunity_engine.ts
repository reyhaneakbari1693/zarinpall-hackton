import { db } from '@database/db';
import { OpportunityCard, formatIRR } from '@shared/types';
import { getMerchantPeerBenchmark } from './deep_analytics';

export function getMerchantOpportunities(merchantKey: string): OpportunityCard[] {
  const opportunities: OpportunityCard[] = [];
  try {
    const culprit = db.prepare(`
      WITH ranked AS (
        SELECT a.session_key, a.psp_code, a.issuer_bank_code,
               ROW_NUMBER() OVER (PARTITION BY a.session_key ORDER BY a.try_seq DESC) AS rn
        FROM fact_payment_attempts a JOIN fact_payment_sessions s USING(session_key)
        WHERE s.merchant_key=? AND s.session_status='Failed' AND a.try_seq>0)
      SELECT r.psp_code, r.issuer_bank_code, COUNT(*) AS sessions, SUM(s.amount) AS lost
      FROM ranked r JOIN fact_payment_sessions s USING(session_key)
      WHERE r.rn=1 AND r.psp_code IS NOT NULL
      GROUP BY r.psp_code,r.issuer_bank_code ORDER BY lost DESC LIMIT 1`).get(merchantKey) as any;
    if (culprit?.sessions) {
      opportunities.push({
        opportunity_id: `opp_psp_${merchantKey}`, type: 'PSP_FAILOVER_RISK', severity: 'CRITICAL',
        title: `تمرکز شکست نهایی روی ${culprit.psp_code}`,
        observation: `آخرین تلاش ${culprit.sessions} سشن ناموفق از ${culprit.psp_code} عبور کرده است.`,
        evidence: { failed_sessions: culprit.sessions, culprit_psp: culprit.psp_code, culprit_bank: culprit.issuer_bank_code },
        financial_impact_irr: culprit.lost || 0, financial_impact_formatted: formatIRR(culprit.lost || 0),
        recommended_action: `عملکرد ${culprit.psp_code} را برای بانک ${culprit.issuer_bank_code || 'نامشخص'} با سایر PSPها مقایسه و اولویت مسیریابی را بازبینی کنید.`,
        traceability: { query_id: 'QRY_FAILED_SESSION_LAST_PSP', formula: 'SUM(session amount) grouped by last real PSP attempt', affected_rows_count: culprit.sessions, time_window: 'کل داده', filters_applied: { merchant_key: merchantKey } },
      });
    }

    const peak = db.prepare(`
      SELECT CAST(strftime('%H',created_at) AS INTEGER) AS hour, COUNT(*) AS sessions,
             SUM(CASE WHEN session_status='Verified' THEN amount ELSE 0 END) AS revenue,
             SUM(CASE WHEN session_status='Failed' THEN amount ELSE 0 END) AS lost
      FROM fact_payment_sessions WHERE merchant_key=? GROUP BY hour ORDER BY revenue DESC LIMIT 1`).get(merchantKey) as any;
    if (peak?.sessions) {
      opportunities.push({
        opportunity_id: `opp_peak_${merchantKey}`, type: 'GOLDEN_HOURS_CAMPAIGN', severity: 'SUCCESS',
        title: `ساعت اوج واقعی فروش: ${String(peak.hour).padStart(2, '0')}:۰۰`,
        observation: `بیشترین فروش موفق ثبت‌شده در ساعت ${String(peak.hour).padStart(2, '0')}:۰۰ رخ داده است.`,
        evidence: { sessions: peak.sessions, verified_revenue_irr: peak.revenue || 0 },
        financial_impact_irr: peak.lost || 0, financial_impact_formatted: formatIRR(peak.lost || 0),
        recommended_action: 'ظرفیت سرویس و سلامت PSPها را در این ساعت پایش کنید؛ اثر کمپین باید جداگانه آزمون A/B شود.',
        traceability: { query_id: 'QRY_PEAK_HOUR_ACTUAL', formula: 'SUM(verified session amount) GROUP BY created hour', affected_rows_count: peak.sessions, time_window: 'کل داده', filters_applied: { merchant_key: merchantKey, hour: peak.hour } },
      });
    }

    const benchmark = getMerchantPeerBenchmark(merchantKey);
    if (benchmark.is_eligible_for_benchmark && benchmark.recoverable_amount_irr > 0) {
      opportunities.push({
        opportunity_id: `opp_peer_${merchantKey}`, type: 'PEER_CATEGORY_GAP', severity: 'WARNING',
        title: `فاصله واقعی تا چارک بالای صنف`,
        observation: `نرخ تبدیل شما ${benchmark.merchant_conversion_rate}٪ و چارک بالای کوهورت ${benchmark.category_top_quartile_conversion_rate}٪ است.`,
        evidence: { cohort_merchant_count: benchmark.cohort_merchant_count, category_id: benchmark.category_id },
        financial_impact_irr: benchmark.recoverable_amount_irr,
        financial_impact_formatted: formatIRR(benchmark.recoverable_amount_irr),
        recommended_action: 'ابتدا گلوگاه‌های قابل مشاهده در فانل و PSP را بررسی کنید؛ این عدد سناریوی رسیدن به چارک بالاست، نه تضمین رشد.',
        traceability: { query_id: 'QRY_PEER_BENCHMARK', formula: '(peer Q3 rate - merchant rate) * merchant session volume', affected_rows_count: benchmark.cohort_merchant_count, time_window: 'کل داده', filters_applied: { category_id: benchmark.category_id } },
      });
    }

    const repeat = db.prepare(`
      WITH customer AS (
        SELECT payer_card_key, COUNT(*) AS purchases, SUM(amount) AS revenue
        FROM fact_payment_sessions WHERE merchant_key=? AND session_status='Verified' AND payer_card_key IS NOT NULL
        GROUP BY payer_card_key)
      SELECT COUNT(*) AS customers, SUM(purchases>1) AS repeat_customers,
             SUM(CASE WHEN purchases>1 THEN revenue ELSE 0 END) AS repeat_revenue FROM customer`).get(merchantKey) as any;
    if (repeat?.customers) {
      const share = Number(((repeat.repeat_customers || 0) / repeat.customers * 100).toFixed(1));
      opportunities.push({
        opportunity_id: `opp_retention_${merchantKey}`, type: 'CUSTOMER_RETENTION_RFM', severity: 'INFO',
        title: `سهم ${share}٪ خریداران بازگشتی`, observation: `${repeat.repeat_customers || 0} خریدار بیش از یک خرید موفق داشته‌اند.`,
        evidence: { total_customers: repeat.customers, repeat_customers: repeat.repeat_customers || 0, repeat_share_percent: share },
        financial_impact_irr: repeat.repeat_revenue || 0, financial_impact_formatted: formatIRR(repeat.repeat_revenue || 0),
        recommended_action: 'نرخ بازگشت این گروه را پایش و اثر برنامه وفاداری را با گروه کنترل اندازه‌گیری کنید.',
        traceability: { query_id: 'QRY_REPEAT_CUSTOMERS', formula: 'successful customers with purchase count > 1', affected_rows_count: repeat.customers, time_window: 'کل داده', filters_applied: { merchant_key: merchantKey } },
      });
    }
  } catch (error) {
    console.error('[Analytics Error] Opportunity Engine:', error);
  }
  return opportunities;
}
