import { db } from '@database/db';
import { FunnelStage, PeerBenchmarkData, RFMCustomerGroup, RetryIntelligenceData } from '@shared/types';

const percentile = (values: number[], fraction: number) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * fraction;
  const low = Math.floor(index), high = Math.min(low + 1, sorted.length - 1);
  return sorted[low] + (sorted[high] - sorted[low]) * (index - low);
};

export function getMerchantPaymentFunnel(merchantKey: string): FunnelStage[] {
  try {
    const row = db.prepare(`WITH flags AS (
      SELECT s.session_key,s.amount,s.session_status,
             MAX(CASE WHEN a.try_seq>0 THEN 1 ELSE 0 END) entered,
             MAX(CASE WHEN a.try_seq>0 AND a.try_status IN ('InBank','Failed','Verified','Paid','Reversed') THEN 1 ELSE 0 END) bank,
             MAX(CASE WHEN a.settled_at IS NOT NULL THEN 1 ELSE 0 END) settled
      FROM fact_payment_sessions s LEFT JOIN fact_payment_attempts a USING(session_key)
      WHERE s.merchant_key=? GROUP BY s.session_key,s.amount,s.session_status)
      SELECT COUNT(*) total,SUM(entered) entered,SUM(bank) bank,SUM(session_status='Verified') verified,SUM(settled) settled,
             SUM(amount) amount,SUM(CASE WHEN entered THEN amount ELSE 0 END) entered_amount,
             SUM(CASE WHEN bank THEN amount ELSE 0 END) bank_amount,
             SUM(CASE WHEN session_status='Verified' THEN amount ELSE 0 END) verified_amount,
             SUM(CASE WHEN settled THEN amount ELSE 0 END) settled_amount FROM flags`).get(merchantKey) as any;
    const total = row?.total || 0;
    if (!total) return [];
    const values = [
      ['SessionCreated', 'ایجاد سشن', total, row.amount || 0],
      ['GatewayEntered', 'ورود به درگاه', row.entered || 0, row.entered_amount || 0],
      ['InBank', 'ارسال به بانک', row.bank || 0, row.bank_amount || 0],
      ['Verified', 'تأیید نهایی', row.verified || 0, row.verified_amount || 0],
      ['Settled', 'ثبت تسویه', row.settled || 0, row.settled_amount || 0],
    ] as const;
    let previousCount = total, previousAmount = row.amount || 0;
    return values.map(([stage, name, count, amount], index) => {
      const result: FunnelStage = {
        stage, stage_name_fa: name, count, conversion_rate: Number((count / total * 100).toFixed(2)),
        dropoff_rate: index ? Number(((previousCount - count) / Math.max(previousCount, 1) * 100).toFixed(2)) : 0,
        lost_amount_irr: index ? Math.max(0, previousAmount - amount) : 0,
      };
      previousCount = count; previousAmount = amount;
      return result;
    });
  } catch { return []; }
}

export function getMerchantRFMSegments(merchantKey: string): RFMCustomerGroup[] {
  try {
    const maxDate = (db.prepare(`SELECT MAX(date(created_at)) d FROM fact_payment_sessions WHERE merchant_key=? AND session_status='Verified'`).get(merchantKey) as any)?.d;
    if (!maxDate) return [];
    const rows = db.prepare(`SELECT payer_card_key,COUNT(*) frequency,SUM(amount) monetary,
      CAST(julianday(?) - julianday(MAX(date(created_at))) AS INTEGER) recency
      FROM fact_payment_sessions WHERE merchant_key=? AND session_status='Verified' AND payer_card_key IS NOT NULL GROUP BY payer_card_key`).all(maxDate, merchantKey) as any[];
    if (!rows.length) return [];
    const recencyMedian = percentile(rows.map(r => r.recency), .5);
    const frequencyQ3 = percentile(rows.map(r => r.frequency), .75);
    const monetaryQ3 = percentile(rows.map(r => r.monetary), .75);
    const groups: Record<string, any> = {
      champions: { count: 0, revenue: 0, recency: 0, frequency: 0 }, loyal: { count: 0, revenue: 0, recency: 0, frequency: 0 },
      at_risk: { count: 0, revenue: 0, recency: 0, frequency: 0 }, one_timers: { count: 0, revenue: 0, recency: 0, frequency: 0 },
    };
    for (const row of rows) {
      const id = row.recency <= recencyMedian && row.frequency >= frequencyQ3 && row.monetary >= monetaryQ3 ? 'champions'
        : row.recency > recencyMedian && row.frequency > 1 ? 'at_risk' : row.frequency > 1 ? 'loyal' : 'one_timers';
      groups[id].count++; groups[id].revenue += row.monetary; groups[id].recency += row.recency; groups[id].frequency += row.frequency;
    }
    const meta: Record<string, [string, string]> = {
      champions: ['مشتریان طلایی', 'حفظ تجربه خرید و پایش بازگشت'], loyal: ['مشتریان وفادار', 'اندازه‌گیری اثر برنامه وفاداری'],
      at_risk: ['مشتریان در معرض ریزش', 'آزمون کمپین بازگشت با گروه کنترل'], one_timers: ['خریداران تک‌باره', 'بررسی اصطکاک خرید دوم'],
    };
    return Object.entries(groups).map(([id, group]) => ({
      segment_id: id as RFMCustomerGroup['segment_id'], segment_name_fa: meta[id][0], customer_count: group.count,
      total_revenue_irr: group.revenue, avg_recency_days: group.count ? Number((group.recency / group.count).toFixed(1)) : 0,
      avg_frequency: group.count ? Number((group.frequency / group.count).toFixed(1)) : 0, recommended_action_fa: meta[id][1],
    }));
  } catch { return []; }
}

export function getMerchantPeerBenchmark(merchantKey: string): PeerBenchmarkData {
  const empty: PeerBenchmarkData = { category_id: '', category_title: '', cohort_merchant_count: 0, merchant_conversion_rate: 0, category_median_conversion_rate: 0, category_top_quartile_conversion_rate: 0, recoverable_amount_irr: 0, is_eligible_for_benchmark: false };
  try {
    const target = db.prepare(`SELECT category_id,category_title FROM fact_payment_sessions WHERE merchant_key=? LIMIT 1`).get(merchantKey) as any;
    if (!target) return empty;
    const rows = db.prepare(`SELECT merchant_key,COUNT(*) total,SUM(session_status='Verified') verified,SUM(amount) volume
      FROM fact_payment_sessions WHERE category_id=? GROUP BY merchant_key`).all(target.category_id) as any[];
    if (rows.length < 10) return { ...empty, category_id: target.category_id, category_title: target.category_title || '', cohort_merchant_count: rows.length };
    const rates = rows.map(r => r.verified / r.total * 100);
    const current = rows.find(r => r.merchant_key === merchantKey);
    if (!current) return empty;
    const merchantRate = current.verified / current.total * 100;
    const medianRate = percentile(rates, .5), topRate = percentile(rates, .75);
    return { category_id: target.category_id, category_title: target.category_title || '', cohort_merchant_count: rows.length,
      merchant_conversion_rate: Number(merchantRate.toFixed(2)), category_median_conversion_rate: Number(medianRate.toFixed(2)),
      category_top_quartile_conversion_rate: Number(topRate.toFixed(2)),
      recoverable_amount_irr: Math.max(0, Math.round((topRate - merchantRate) / 100 * current.volume)), is_eligible_for_benchmark: true };
  } catch { return empty; }
}

export function getMerchantRetryIntelligence(merchantKey: string): RetryIntelligenceData[] {
  try {
    const rows = db.prepare(`SELECT try_seq,COUNT(*) attempts,SUM(try_status='Verified') successes
      FROM fact_payment_attempts WHERE merchant_key=? AND try_seq>0 GROUP BY try_seq ORDER BY try_seq LIMIT 10`).all(merchantKey) as any[];
    const total = (db.prepare(`SELECT COUNT(DISTINCT session_key) total FROM fact_payment_attempts WHERE merchant_key=? AND try_seq>0`).get(merchantKey) as any)?.total || 0;
    let cumulative = 0;
    return rows.map(row => { cumulative += row.successes || 0; return { try_seq: row.try_seq, attempt_count: row.attempts,
      success_count: row.successes || 0, success_rate: row.attempts ? Number(((row.successes || 0) / row.attempts * 100).toFixed(2)) : 0,
      cumulative_recovery_rate: total ? Number((cumulative / total * 100).toFixed(2)) : 0 }; });
  } catch { return []; }
}
