import Database from 'better-sqlite3';
import duckdb from 'duckdb';
import path from 'path';
import fs from 'fs';
import { RawTransactionRecord, IngestJobStatus } from '@shared/types';

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'zarinpal_analytics.db');

// Ensure data directory exists
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new Database(DB_PATH);

// Enable WAL mode & busy timeout for high-concurrency production read/writes
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('temp_store = MEMORY');
db.pragma('busy_timeout = 5000');

// Initialize DuckDB Production OLAP Columnar Engine
export const duckDbInstance = new duckdb.Database(':memory:');

export function initDatabaseSchema() {
  db.exec(`
    -- FACT TABLE FOR PAYMENT ATTEMPTS
    CREATE TABLE IF NOT EXISTS fact_payment_attempts (
      session_key INTEGER NOT NULL,
      try_seq INTEGER NOT NULL,
      terminal_key TEXT,
      merchant_key TEXT NOT NULL,
      category_id TEXT,
      category_title TEXT,
      amount INTEGER NOT NULL,
      adjusted_fee INTEGER,
      session_status TEXT NOT NULL,
      try_status TEXT NOT NULL,
      switch_response_code TEXT,
      psp_code TEXT,
      issuer_bank_code TEXT,
      payer_card_key TEXT,
      verify_type TEXT,
      init_time_ms INTEGER,
      verify_time_ms INTEGER,
      created_at TEXT NOT NULL,
      try_created_at TEXT,
      verified_at TEXT,
      settled_at TEXT,
      expire_in TEXT,
      PRIMARY KEY (session_key, try_seq)
    );

    -- FACT TABLE FOR PAYMENT SESSIONS
    CREATE TABLE IF NOT EXISTS fact_payment_sessions (
      session_key INTEGER PRIMARY KEY,
      terminal_key TEXT,
      merchant_key TEXT NOT NULL,
      category_id TEXT,
      category_title TEXT,
      amount INTEGER NOT NULL,
      adjusted_fee INTEGER,
      session_status TEXT NOT NULL,
      total_attempts INTEGER DEFAULT 0,
      has_verified_attempt INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      verified_at TEXT,
      first_psp TEXT,
      first_issuer_bank TEXT,
      payer_card_key TEXT
    );

    -- INDEXES FOR INSTANT AGGREGATION
    CREATE INDEX IF NOT EXISTS idx_attempts_merchant_date ON fact_payment_attempts(merchant_key, created_at, session_status);
    CREATE INDEX IF NOT EXISTS idx_attempts_psp_bank ON fact_payment_attempts(merchant_key, psp_code, issuer_bank_code);
    CREATE INDEX IF NOT EXISTS idx_attempts_card ON fact_payment_attempts(merchant_key, payer_card_key);
    CREATE INDEX IF NOT EXISTS idx_sessions_merchant ON fact_payment_sessions(merchant_key, created_at, session_status);
    CREATE INDEX IF NOT EXISTS idx_sessions_category ON fact_payment_sessions(category_id, merchant_key);

    -- RESUMABLE ETL CHECKPOINTS TABLE
    CREATE TABLE IF NOT EXISTS import_checkpoints (
      job_id TEXT PRIMARY KEY,
      file_name TEXT NOT NULL,
      status TEXT NOT NULL,
      total_lines INTEGER DEFAULT 0,
      last_processed_line INTEGER DEFAULT 0,
      processed_count INTEGER DEFAULT 0,
      speed_rows_per_sec REAL DEFAULT 0,
      started_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      error_message TEXT
    );

    -- PRE-AGGREGATED HOURLY TABLE
    CREATE TABLE IF NOT EXISTS agg_merchant_hourly (
      merchant_key TEXT NOT NULL,
      hour_of_day INTEGER NOT NULL,
      day_of_week INTEGER NOT NULL,
      total_sessions INTEGER DEFAULT 0,
      verified_sessions INTEGER DEFAULT 0,
      total_amount_irr INTEGER DEFAULT 0,
      verified_amount_irr INTEGER DEFAULT 0,
      PRIMARY KEY (merchant_key, day_of_week, hour_of_day)
    );

    -- PRE-AGGREGATED DAILY TABLE
    CREATE TABLE IF NOT EXISTS agg_merchant_daily (
      merchant_key TEXT NOT NULL,
      date_str TEXT NOT NULL,
      total_sessions INTEGER DEFAULT 0,
      verified_sessions INTEGER DEFAULT 0,
      total_amount_irr INTEGER DEFAULT 0,
      verified_amount_irr INTEGER DEFAULT 0,
      adjusted_fee_sum INTEGER DEFAULT 0,
      PRIMARY KEY (merchant_key, date_str)
    );

    -- PRE-AGGREGATED PSP PERFORMANCE TABLE
    CREATE TABLE IF NOT EXISTS agg_merchant_psp_performance (
      merchant_key TEXT NOT NULL,
      psp_code TEXT NOT NULL,
      issuer_bank_code TEXT NOT NULL,
      total_attempts INTEGER DEFAULT 0,
      verified_attempts INTEGER DEFAULT 0,
      failed_attempts INTEGER DEFAULT 0,
      inbank_attempts INTEGER DEFAULT 0,
      avg_init_time_ms REAL DEFAULT 0,
      total_failed_amount_irr INTEGER DEFAULT 0,
      PRIMARY KEY (merchant_key, psp_code, issuer_bank_code)
    );
  `);
}

// Ensure schema initialized on module import
initDatabaseSchema();

/**
 * Bulk inserts batch of RawTransactionRecord into SQLite idempotently.
 */
export const insertAttemptsBatch = db.transaction((records: RawTransactionRecord[]) => {
  const insertAttemptStmt = db.prepare(`
    INSERT OR IGNORE INTO fact_payment_attempts (
      session_key, try_seq, terminal_key, merchant_key, category_id, category_title,
      amount, adjusted_fee, session_status, try_status, switch_response_code,
      psp_code, issuer_bank_code, payer_card_key, verify_type, init_time_ms, verify_time_ms,
      created_at, try_created_at, verified_at, settled_at, expire_in
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
    )
  `);

  const upsertSessionStmt = db.prepare(`
    INSERT INTO fact_payment_sessions (
      session_key, terminal_key, merchant_key, category_id, category_title,
      amount, adjusted_fee, session_status, total_attempts, has_verified_attempt,
      created_at, verified_at, first_psp, first_issuer_bank, payer_card_key
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(session_key) DO UPDATE SET
      total_attempts = (SELECT COUNT(*) FROM fact_payment_attempts a WHERE a.session_key = excluded.session_key AND a.try_seq > 0),
      has_verified_attempt = CASE WHEN excluded.has_verified_attempt = 1 THEN 1 ELSE has_verified_attempt END,
      session_status = CASE WHEN excluded.session_status = 'Verified' THEN 'Verified' ELSE session_status END,
      verified_at = COALESCE(verified_at, excluded.verified_at),
      payer_card_key = COALESCE(payer_card_key, excluded.payer_card_key)
  `);

  for (const rec of records) {
    insertAttemptStmt.run(
      rec.session_key,
      rec.try_seq,
      rec.terminal_key,
      rec.merchant_key,
      rec.category_id,
      rec.category_title,
      rec.amount,
      rec.adjusted_fee || 0,
      rec.session_status,
      rec.try_status,
      rec.switch_response_code || null,
      rec.psp_code || null,
      rec.issuer_bank_code || null,
      rec.payer_card_key || null,
      rec.verify_type || null,
      rec.init_time_ms || null,
      rec.verify_time_ms || null,
      rec.created_at,
      rec.try_created_at || null,
      rec.verified_at || null,
      rec.settled_at || null,
      rec.expire_in || null
    );

    const isVerified = rec.session_status === 'Verified' || rec.try_status === 'Verified' ? 1 : 0;
    upsertSessionStmt.run(
      rec.session_key,
      rec.terminal_key,
      rec.merchant_key,
      rec.category_id,
      rec.category_title,
      rec.amount,
      rec.adjusted_fee || 0,
      rec.session_status,
      rec.try_seq > 0 ? 1 : 0,
      isVerified,
      rec.created_at,
      rec.verified_at || null,
      rec.psp_code || null,
      rec.issuer_bank_code || null,
      rec.payer_card_key || null
    );
  }
});

/**
 * Rebuilds aggregated rollup tables for fast API query response.
 */
export function rebuildAggregations(merchantKey?: string) {
  const whereClause = merchantKey ? `WHERE merchant_key = ?` : '';
  const params = merchantKey ? [merchantKey] : [];

  db.transaction(() => {
    // 1. Hourly Rollup
    db.prepare(`DELETE FROM agg_merchant_hourly ${whereClause}`).run(...params);
    db.prepare(`
      INSERT INTO agg_merchant_hourly (merchant_key, day_of_week, hour_of_day, total_sessions, verified_sessions, total_amount_irr, verified_amount_irr)
      SELECT 
        merchant_key,
        CAST(strftime('%w', created_at) AS INTEGER) as day_of_week,
        CAST(strftime('%H', created_at) AS INTEGER) as hour_of_day,
        COUNT(DISTINCT session_key) as total_sessions,
        COUNT(DISTINCT CASE WHEN session_status = 'Verified' THEN session_key END) as verified_sessions,
        SUM(amount) as total_amount_irr,
        SUM(CASE WHEN session_status = 'Verified' THEN amount ELSE 0 END) as verified_amount_irr
      FROM fact_payment_sessions
      ${whereClause}
      GROUP BY merchant_key, day_of_week, hour_of_day
    `).run(...params);

    // 2. Daily Rollup
    db.prepare(`DELETE FROM agg_merchant_daily ${whereClause}`).run(...params);
    db.prepare(`
      INSERT INTO agg_merchant_daily (merchant_key, date_str, total_sessions, verified_sessions, total_amount_irr, verified_amount_irr, adjusted_fee_sum)
      SELECT 
        merchant_key,
        DATE(created_at) as date_str,
        COUNT(DISTINCT session_key) as total_sessions,
        COUNT(DISTINCT CASE WHEN session_status = 'Verified' THEN session_key END) as verified_sessions,
        SUM(amount) as total_amount_irr,
        SUM(CASE WHEN session_status = 'Verified' THEN amount ELSE 0 END) as verified_amount_irr,
        SUM(adjusted_fee) as adjusted_fee_sum
      FROM fact_payment_sessions
      ${whereClause}
      GROUP BY merchant_key, date_str
    `).run(...params);

    // 3. PSP Performance Rollup
    db.prepare(`DELETE FROM agg_merchant_psp_performance ${whereClause}`).run(...params);
    db.prepare(`
      INSERT INTO agg_merchant_psp_performance (
        merchant_key, psp_code, issuer_bank_code, total_attempts, verified_attempts, failed_attempts, inbank_attempts, avg_init_time_ms, total_failed_amount_irr
      )
      SELECT 
        merchant_key,
        COALESCE(psp_code, 'UNKNOWN_PSP') as psp_code,
        COALESCE(issuer_bank_code, 'UNKNOWN_BANK') as issuer_bank_code,
        COUNT(*) as total_attempts,
        SUM(CASE WHEN try_status = 'Verified' THEN 1 ELSE 0 END) as verified_attempts,
        SUM(CASE WHEN try_status = 'Failed' THEN 1 ELSE 0 END) as failed_attempts,
        SUM(CASE WHEN try_status = 'InBank' THEN 1 ELSE 0 END) as inbank_attempts,
        AVG(init_time_ms) as avg_init_time_ms,
        SUM(CASE WHEN try_status != 'Verified' THEN amount ELSE 0 END) as total_failed_amount_irr
      FROM fact_payment_attempts
      ${whereClause ? whereClause + " AND try_seq > 0 AND psp_code IS NOT NULL" : "WHERE try_seq > 0 AND psp_code IS NOT NULL"}
      GROUP BY merchant_key, psp_code, issuer_bank_code
    `).run(...params);
  })();
}

// CHECKPOINT MANAGEMENT FUNCTIONS FOR RESUMABLE ETL
export function getCheckpoint(jobId: string): IngestJobStatus | null {
  const row = db.prepare(`SELECT * FROM import_checkpoints WHERE job_id = ?`).get(jobId) as any;
  if (!row) return null;
  return {
    job_id: row.job_id,
    file_name: row.file_name,
    status: row.status,
    total_lines: row.total_lines,
    last_processed_line: row.last_processed_line,
    processed_count: row.processed_count,
    speed_rows_per_sec: row.speed_rows_per_sec,
    estimated_remaining_sec: 0,
    started_at: row.started_at,
    updated_at: row.updated_at,
    error_message: row.error_message,
  };
}

export function updateCheckpoint(status: Partial<IngestJobStatus> & { job_id: string }) {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO import_checkpoints (
      job_id, file_name, status, total_lines, last_processed_line, processed_count, speed_rows_per_sec, started_at, updated_at, error_message
    ) VALUES (
      @job_id, @file_name, @status, @total_lines, @last_processed_line, @processed_count, @speed_rows_per_sec, @started_at, '${now}', @error_message
    )
    ON CONFLICT(job_id) DO UPDATE SET
      status = COALESCE(excluded.status, status),
      total_lines = COALESCE(excluded.total_lines, total_lines),
      last_processed_line = COALESCE(excluded.last_processed_line, last_processed_line),
      processed_count = COALESCE(excluded.processed_count, processed_count),
      speed_rows_per_sec = COALESCE(excluded.speed_rows_per_sec, speed_rows_per_sec),
      updated_at = '${now}',
      error_message = COALESCE(excluded.error_message, error_message)
  `).run({
    job_id: status.job_id,
    file_name: status.file_name || 'unknown.csv',
    status: status.status || 'RUNNING',
    total_lines: status.total_lines || 0,
    last_processed_line: status.last_processed_line || 0,
    processed_count: status.processed_count || 0,
    speed_rows_per_sec: status.speed_rows_per_sec || 0,
    started_at: status.started_at || now,
    error_message: status.error_message || null,
  });
}
