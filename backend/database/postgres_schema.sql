-- ====================================================================
-- ZARINPAL MERCHANT INTELLIGENCE PLATFORM - ENTERPRISE POSTGRESQL DDL
-- ====================================================================

-- 1. FACT TABLE: PAYMENT ATTEMPTS (Granularity: Try Level)
CREATE TABLE IF NOT EXISTS fact_payment_attempts (
    session_key BIGINT NOT NULL,
    try_seq INT NOT NULL,
    terminal_key VARCHAR(64),
    merchant_key VARCHAR(64) NOT NULL,
    category_id VARCHAR(64),
    category_title VARCHAR(128),
    amount BIGINT NOT NULL, -- IRR
    adjusted_fee BIGINT,
    session_status VARCHAR(32) NOT NULL,
    try_status VARCHAR(32) NOT NULL,
    switch_response_code VARCHAR(32),
    psp_code VARCHAR(32),
    issuer_bank_code VARCHAR(32),
    payer_card_key VARCHAR(128),
    verify_type VARCHAR(32),
    init_time_ms INT,
    verify_time_ms INT,
    created_at TIMESTAMP NOT NULL,
    try_created_at TIMESTAMP,
    verified_at TIMESTAMP,
    settled_at TIMESTAMP,
    expire_in TIMESTAMP,
    PRIMARY KEY (session_key, try_seq)
);

CREATE INDEX IF NOT EXISTS idx_pg_attempts_merchant ON fact_payment_attempts(merchant_key, created_at, session_status);
CREATE INDEX IF NOT EXISTS idx_pg_attempts_psp ON fact_payment_attempts(merchant_key, psp_code, issuer_bank_code);
CREATE INDEX IF NOT EXISTS idx_pg_attempts_card ON fact_payment_attempts(merchant_key, payer_card_key);

-- 2. FACT TABLE: PAYMENT SESSIONS (Granularity: Intent / Session Level)
CREATE TABLE IF NOT EXISTS fact_payment_sessions (
    session_key BIGINT PRIMARY KEY,
    terminal_key VARCHAR(64),
    merchant_key VARCHAR(64) NOT NULL,
    category_id VARCHAR(64),
    category_title VARCHAR(128),
    amount BIGINT NOT NULL,
    adjusted_fee BIGINT,
    session_status VARCHAR(32) NOT NULL,
    total_attempts INT DEFAULT 1,
    has_verified_attempt INT DEFAULT 0,
    created_at TIMESTAMP NOT NULL,
    verified_at TIMESTAMP,
    first_psp VARCHAR(32),
    first_issuer_bank VARCHAR(32),
    payer_card_key VARCHAR(128)
);

CREATE INDEX IF NOT EXISTS idx_pg_sessions_merchant ON fact_payment_sessions(merchant_key, created_at, session_status);
CREATE INDEX IF NOT EXISTS idx_pg_sessions_category ON fact_payment_sessions(category_id, merchant_key);

-- 3. PRE-AGGREGATED ROLLUP TABLES (Sub-millisecond query latency)
CREATE TABLE IF NOT EXISTS agg_merchant_hourly (
    merchant_key VARCHAR(64) NOT NULL,
    day_of_week INT NOT NULL, -- 0=Sunday, 6=Saturday
    hour_of_day INT NOT NULL, -- 0..23
    total_sessions INT DEFAULT 0,
    verified_sessions INT DEFAULT 0,
    total_amount_irr BIGINT DEFAULT 0,
    verified_amount_irr BIGINT DEFAULT 0,
    PRIMARY KEY (merchant_key, day_of_week, hour_of_day)
);

CREATE TABLE IF NOT EXISTS agg_merchant_daily (
    merchant_key VARCHAR(64) NOT NULL,
    date_str DATE NOT NULL,
    total_sessions INT DEFAULT 0,
    verified_sessions INT DEFAULT 0,
    total_amount_irr BIGINT DEFAULT 0,
    verified_amount_irr BIGINT DEFAULT 0,
    adjusted_fee_sum BIGINT DEFAULT 0,
    PRIMARY KEY (merchant_key, date_str)
);

CREATE TABLE IF NOT EXISTS agg_merchant_psp_performance (
    merchant_key VARCHAR(64) NOT NULL,
    psp_code VARCHAR(32) NOT NULL,
    issuer_bank_code VARCHAR(32) NOT NULL,
    total_attempts INT DEFAULT 0,
    verified_attempts INT DEFAULT 0,
    failed_attempts INT DEFAULT 0,
    inbank_attempts INT DEFAULT 0,
    avg_init_time_ms REAL DEFAULT 0,
    total_failed_amount_irr BIGINT DEFAULT 0,
    PRIMARY KEY (merchant_key, psp_code, issuer_bank_code)
);

-- 4. RESUMABLE ETL CHECKPOINTS TABLE
CREATE TABLE IF NOT EXISTS import_checkpoints (
    job_id VARCHAR(128) PRIMARY KEY,
    file_name VARCHAR(256) NOT NULL,
    status VARCHAR(32) NOT NULL,
    total_lines BIGINT DEFAULT 0,
    last_processed_line BIGINT DEFAULT 0,
    processed_count BIGINT DEFAULT 0,
    speed_rows_per_sec REAL DEFAULT 0,
    started_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    error_message TEXT
);
