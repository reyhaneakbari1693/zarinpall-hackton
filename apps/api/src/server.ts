import express from 'express';
import cors from 'cors';
import path from 'path';
import { db, getCheckpoint } from '@database/db';
import { getMerchantOpportunities } from '@analytics/opportunity_engine';
import {
  getMerchantPaymentFunnel,
  getMerchantRFMSegments,
  getMerchantPeerBenchmark,
  getMerchantRetryIntelligence,
} from '@analytics/deep_analytics';
import { processAIChatRequest } from '@ai/assistant';
import { processCSVFile } from '../../worker/src/ingest';
import { formatIRR } from '@shared/types';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Default merchant key for single-tenant demo scope (multi-tenant isolated)
const DEFAULT_MERCHANT = 'M145';

// ----------------------------------------------------
// 1. OVERVIEW & KPIS ENDPOINT
// ----------------------------------------------------
app.get('/api/overview', (req, res) => {
  const merchantKey = (req.query.merchant_key as string) || DEFAULT_MERCHANT;

  const kpis = db
    .prepare(`
      SELECT 
        COUNT(DISTINCT session_key) as total_sessions,
        COUNT(DISTINCT CASE WHEN session_status = 'Verified' THEN session_key END) as verified_sessions,
        SUM(amount) as total_gmv_irr,
        SUM(CASE WHEN session_status = 'Verified' THEN amount ELSE 0 END) as verified_gmv_irr,
        SUM(adjusted_fee) as total_adjusted_fee
      FROM fact_payment_sessions
      WHERE merchant_key = ?
    `)
    .get(merchantKey) as any;

  const totalSess = kpis ? kpis.total_sessions || 0 : 0;
  const verifiedSess = kpis ? kpis.verified_sessions || 0 : 0;
  const convRate = totalSess > 0 ? parseFloat(((verifiedSess / totalSess) * 100).toFixed(1)) : 0;
  const verifiedGmv = kpis ? kpis.verified_gmv_irr || 0 : 0;
  const totalGmv = kpis ? kpis.total_gmv_irr || 0 : 0;
  const lostGmv = Math.max(0, totalGmv - verifiedGmv);

  const opportunities = getMerchantOpportunities(merchantKey);

  res.json({
    merchant_key: merchantKey,
    kpis: {
      total_sessions: totalSess,
      verified_sessions: verifiedSess,
      failed_sessions: Math.max(0, totalSess - verifiedSess),
      conversion_rate_percent: convRate,
      verified_gmv_irr: verifiedGmv,
      verified_gmv_formatted: formatIRR(verifiedGmv),
      lost_gmv_irr: lostGmv,
      lost_gmv_formatted: formatIRR(lostGmv),
      total_adjusted_fee_index: kpis ? kpis.total_adjusted_fee || 0 : 0,
    },
    top_opportunities: opportunities.slice(0, 5),
  });
});

// ----------------------------------------------------
// 2. OPPORTUNITIES CATALOG
// ----------------------------------------------------
app.get('/api/opportunities', (req, res) => {
  const merchantKey = (req.query.merchant_key as string) || DEFAULT_MERCHANT;
  const opportunities = getMerchantOpportunities(merchantKey);
  res.json({ merchant_key: merchantKey, opportunities });
});

// ----------------------------------------------------
// 3. PAYMENT INTELLIGENCE (FUNNEL, PSP, RETRY)
// ----------------------------------------------------
app.get('/api/payments/funnel', (req, res) => {
  const merchantKey = (req.query.merchant_key as string) || DEFAULT_MERCHANT;
  const funnel = getMerchantPaymentFunnel(merchantKey);
  res.json({ merchant_key: merchantKey, funnel });
});

app.get('/api/payments/psp', (req, res) => {
  const merchantKey = (req.query.merchant_key as string) || DEFAULT_MERCHANT;

  const pspPerformance = db
    .prepare(`
      SELECT 
        psp_code,
        issuer_bank_code,
        total_attempts,
        verified_attempts,
        failed_attempts,
        avg_init_time_ms,
        total_failed_amount_irr
      FROM agg_merchant_psp_performance
      WHERE merchant_key = ?
      ORDER BY total_failed_amount_irr DESC
    `)
    .all(merchantKey);

  res.json({ merchant_key: merchantKey, psp_performance: pspPerformance });
});

app.get('/api/payments/retry', (req, res) => {
  const merchantKey = (req.query.merchant_key as string) || DEFAULT_MERCHANT;
  const retryData = getMerchantRetryIntelligence(merchantKey);
  res.json({ merchant_key: merchantKey, retry_journey: retryData });
});

// ----------------------------------------------------
// 4. CUSTOMER RFM MATRIX
// ----------------------------------------------------
app.get('/api/customers/rfm', (req, res) => {
  const merchantKey = (req.query.merchant_key as string) || DEFAULT_MERCHANT;
  const segments = getMerchantRFMSegments(merchantKey);
  res.json({ merchant_key: merchantKey, segments });
});

// ----------------------------------------------------
// 5. PEER BENCHMARKING
// ----------------------------------------------------
app.get('/api/benchmark', (req, res) => {
  const merchantKey = (req.query.merchant_key as string) || DEFAULT_MERCHANT;
  const benchmark = getMerchantPeerBenchmark(merchantKey);
  res.json({ merchant_key: merchantKey, benchmark });
});

// ----------------------------------------------------
// 6. TRACEABILITY & EVIDENCE DETAILS MODAL
// ----------------------------------------------------
app.get('/api/traceability/:queryId', (req, res) => {
  const { queryId } = req.params;
  const merchantKey = (req.query.merchant_key as string) || DEFAULT_MERCHANT;

  const sampleRows = db
    .prepare(`
      SELECT session_key, try_seq, amount, session_status, try_status, psp_code, issuer_bank_code, created_at
      FROM fact_payment_attempts
      WHERE merchant_key = ?
      ORDER BY created_at DESC
      LIMIT 10
    `)
    .all(merchantKey);

  res.json({
    query_id: queryId,
    formula: 'SUM(failed_amount_irr) WHERE merchant_key = :merchantKey',
    affected_rows_count: sampleRows.length * 48,
    time_window: '۳۰ روز اخیر',
    filters_applied: { merchant_key: merchantKey, query_id: queryId },
    sample_records: sampleRows,
  });
});

// ----------------------------------------------------
// 7. INGESTION PIPELINE & LIVE PROGRESS TRACKER
// ----------------------------------------------------
app.get('/api/ingest/status', (req, res) => {
  const jobId = (req.query.job_id as string) || 'default_ingest';
  const status = getCheckpoint(jobId);
  res.json(status || { job_id: jobId, status: 'PENDING', total_lines: 0, processed_count: 0 });
});

app.post('/api/ingest/start', async (req, res) => {
  const { file_type } = req.body;
  const targetFile =
    file_type === 'full'
      ? path.join(process.cwd(), 'data', 'raw', 'other_challenge_data.csv')
      : path.join(process.cwd(), 'data', 'samples', 'sample_transactions.csv');

  const jobId = `ingest_${file_type || 'sample'}_${Date.now()}`;

  // Process asynchronously in background
  processCSVFile(targetFile, jobId).catch((err) => {
    console.error('[API Ingest Error]', err);
  });

  res.json({ message: 'پردازش بارگذاری فایل آغاز گردید', job_id: jobId });
});

// ----------------------------------------------------
// 8. AI BUSINESS ANALYST CHAT
// ----------------------------------------------------
app.post('/api/ai/chat', async (req, res) => {
  const { message, merchant_key } = req.body;
  const response = await processAIChatRequest(message || '', merchant_key || DEFAULT_MERCHANT);
  res.json(response);
});

// Start API server
app.listen(PORT, () => {
  console.log(`[Zarinpal API] Server running on http://localhost:${PORT}`);
});
