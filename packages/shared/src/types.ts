// SHARED TYPES AND UTILITIES FOR ZARINPAL MERCHANT INTELLIGENCE PLATFORM

export type SessionStatus = 'Verified' | 'Failed' | 'Paid' | 'Reversed';
export type TryStatus = 'Verified' | 'InBank' | 'Failed' | 'NoAttempt' | 'Paid' | 'Reversed';
export type OpportunitySeverity = 'CRITICAL' | 'WARNING' | 'INFO' | 'SUCCESS';
export type OpportunityType =
  | 'PSP_FAILOVER_RISK'
  | 'GOLDEN_HOURS_CAMPAIGN'
  | 'PEER_CATEGORY_GAP'
  | 'WEEKLY_SALES_DYNAMICS'
  | 'CUSTOMER_RETENTION_RFM';

export interface RawTransactionRecord {
  session_key: number;
  try_seq: number;
  terminal_key: string;
  merchant_key: string;
  category_id: string;
  category_title: string;
  amount: number; // IRR
  adjusted_fee: number;
  session_status: SessionStatus;
  try_status: TryStatus;
  switch_response_code?: string;
  psp_code?: string;
  issuer_bank_code?: string;
  payer_card_key?: string;
  verify_type?: string;
  init_time_ms?: number;
  verify_time_ms?: number;
  created_at: string;
  try_created_at?: string;
  verified_at?: string;
  settled_at?: string;
  expire_in?: string;
}

export interface TraceabilityEvidence {
  query_id: string;
  formula: string;
  affected_rows_count: number;
  time_window?: string;
  filters_applied?: Record<string, any>;
  sample_records?: Partial<RawTransactionRecord>[];
}

export interface OpportunityCard {
  opportunity_id: string;
  type: OpportunityType;
  severity: OpportunitySeverity;
  title: string;
  observation: string;
  evidence: Record<string, any>;
  financial_impact_irr: number;
  financial_impact_formatted: string;
  recommended_action: string;
  traceability: TraceabilityEvidence;
}

export interface FunnelStage {
  stage: 'SessionCreated' | 'GatewayEntered' | 'InBank' | 'Verified' | 'Settled';
  stage_name_fa: string;
  count: number;
  conversion_rate: number; // percentage 0-100
  dropoff_rate: number; // percentage 0-100
  lost_amount_irr: number;
}

export interface RFMCustomerGroup {
  segment_id: 'champions' | 'loyal' | 'at_risk' | 'one_timers';
  segment_name_fa: string;
  customer_count: number;
  total_revenue_irr: number;
  avg_recency_days: number;
  avg_frequency: number;
  recommended_action_fa: string;
}

export interface PeerBenchmarkData {
  category_id: string;
  category_title: string;
  cohort_merchant_count: number; // Must be >= 10 for privacy isolation
  merchant_conversion_rate: number;
  category_median_conversion_rate: number;
  category_top_quartile_conversion_rate: number;
  recoverable_amount_irr: number;
  is_eligible_for_benchmark: boolean; // false if cohort < 10
}

export interface RetryIntelligenceData {
  try_seq: number;
  attempt_count: number;
  success_count: number;
  success_rate: number;
  cumulative_recovery_rate: number;
  best_psp?: string;
}

export interface IngestJobStatus {
  job_id: string;
  file_name: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  total_lines: number;
  last_processed_line: number;
  processed_count: number;
  speed_rows_per_sec: number;
  estimated_remaining_sec: number;
  started_at: string;
  updated_at: string;
  error_message?: string;
}

/**
 * Converts numbers to Persian digits string.
 */
export function toPersianDigits(num: number | string): string {
  if (num === null || num === undefined) return '';
  const str = String(num);
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return str.replace(/\d/g, (d) => persianDigits[parseInt(d, 10)]);
}

/**
 * Formats an IRR amount to Persian formatted currency string.
 * Example: 1250000 -> "۱,۲۵۰,۰۰۰ ریال"
 */
export function formatIRR(amountIrr: number): string {
  const rounded = Math.round(amountIrr || 0);
  const formattedEn = rounded.toLocaleString('en-US');
  return `${toPersianDigits(formattedEn)} ریال`;
}

/**
 * Formats IRR amount to Persian Toman string (for UI user convenience).
 * Example: 1250000 -> "۱۲۵,۰۰۰ تومان"
 */
export function formatToman(amountIrr: number): string {
  const toman = Math.round((amountIrr || 0) / 10);
  const formattedEn = toman.toLocaleString('en-US');
  return `${toPersianDigits(formattedEn)} تومان`;
}
