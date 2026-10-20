-- ==============================================================================
-- AI Trust & Governance Gateway (ATGG) - Production PostgreSQL Schema v1.2.0
-- Compliant with SOC2 Type II, NIST AI RMF 1.0, and OWASP Top 10
-- ==============================================================================

-- 1. User Identity & Authentication Store
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(64) NOT NULL DEFAULT 'USER',
    department VARCHAR(255) NOT NULL DEFAULT 'General',
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_login_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(LOWER(email));
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

-- 2. User Personalized Rule Books (Layer 6 Custom Guardrails)
CREATE TABLE IF NOT EXISTS user_rule_books (
    user_id VARCHAR(64) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    rules_json JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. User Rule Modification Ledgers (Audit Trail for Policy Adjustments)
CREATE TABLE IF NOT EXISTS user_rule_ledgers (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    action VARCHAR(64) NOT NULL,
    description TEXT NOT NULL,
    modified_by VARCHAR(255) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rule_ledgers_user ON user_rule_ledgers(user_id, timestamp DESC);

-- 4. Immutable AI Gateway & Proxy Audit Logs (Cryptographically Chained)
CREATE TABLE IF NOT EXISTS audit_logs (
    prompt_id VARCHAR(64) PRIMARY KEY,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    user_id VARCHAR(64),
    user_email VARCHAR(255),
    user_name VARCHAR(255),
    user_role VARCHAR(64),
    model VARCHAR(128),
    action VARCHAR(32) NOT NULL,
    trust_score INTEGER NOT NULL DEFAULT 100,
    trust_level VARCHAR(64),
    entry_hash VARCHAR(128) NOT NULL,
    previous_hash VARCHAR(128) NOT NULL,
    encrypted_data TEXT NOT NULL, -- AES-256-GCM encrypted payload envelope
    raw_prompt TEXT,              -- Scrubbed & redacted of secrets before persistence
    clean_prompt TEXT,
    decision_reason TEXT,
    decision_badge VARCHAR(64),
    latency_ms INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_email ON audit_logs(LOWER(user_email));
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_model ON audit_logs(model);

-- 5. Scoped API Key Vault (Hashed Verification Keys)
CREATE TABLE IF NOT EXISTS api_keys (
    id VARCHAR(64) PRIMARY KEY,
    label VARCHAR(255),
    key_prefix VARCHAR(64) NOT NULL,
    key_hash VARCHAR(128) UNIQUE NOT NULL,
    role VARCHAR(64) NOT NULL DEFAULT 'DEVELOPER',
    created_by VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_used_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS idx_api_keys_hash ON api_keys(key_hash);

-- 6. Continuous Learning & Dynamic Retraining Threat Store
CREATE TABLE IF NOT EXISTS learned_threats (
    id VARCHAR(64) PRIMARY KEY,
    prompt_id VARCHAR(64),
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    feedback_type VARCHAR(64) NOT NULL,
    comments TEXT,
    prompt_text TEXT,
    response_text TEXT,
    weights_adjusted JSONB
);
CREATE INDEX IF NOT EXISTS idx_learned_threats_time ON learned_threats(timestamp DESC);
