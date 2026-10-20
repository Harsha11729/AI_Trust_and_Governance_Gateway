// Enterprise PostgreSQL Database Adapter for ATGG
// Supports Cloud PostgreSQL (Neon, Supabase, AWS RDS, Railway, Render) & Local PostgreSQL
import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { computeAuditEntryHash, verifyAuditChain, encryptAtRest, decryptAtRest } from '../security/cryptoEngine.js';

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCHEMA_FILE = path.join(__dirname, 'schema.sql');

let pool = null;
let isConnected = false;

/**
 * Check if a connection string points to localhost
 */
function isLocalhostUrl(url) {
  if (!url) return true;
  return url.includes('localhost') || url.includes('127.0.0.1') || url.includes('::1');
}

/**
 * Initialize PostgreSQL Connection Pool
 */
export async function getPostgresPool() {
  if (pool) return pool;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return null;
  }

  const isLocal = isLocalhostUrl(connectionString);
  pool = new Pool({
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: 20, // Max clients in pool
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000
  });

  pool.on('error', (err) => {
    console.error('[PostgreSQL Pool Unexpected Error]:', err.message);
  });

  return pool;
}

/**
 * Initialize PostgreSQL Schema & Pre-Seed Initial Roles
 */
export async function initPostgres(defaultUsers = [], defaultApiKeys = []) {
  const p = await getPostgresPool();
  if (!p) {
    return { success: false, reason: 'DATABASE_URL not set' };
  }

  try {
    const client = await p.connect();
    try {
      console.log('📦 [PostgreSQL] Connected. Verifying database schema...');
      if (fs.existsSync(SCHEMA_FILE)) {
        const schemaSql = fs.readFileSync(SCHEMA_FILE, 'utf-8');
        await client.query(schemaSql);
        console.log('✅ [PostgreSQL] Schema verified (users, audit_logs, rule_books, api_keys).');
      }

      // Check if users table is populated; if empty, seed DEFAULT_USERS
      const usersRes = await client.query('SELECT COUNT(*) AS count FROM users');
      const userCount = parseInt(usersRes.rows[0].count, 10);
      if (userCount === 0 && defaultUsers.length > 0) {
        console.log(`🌱 [PostgreSQL] Seeding ${defaultUsers.length} initial enterprise accounts...`);
        for (const u of defaultUsers) {
          await client.query(
            `INSERT INTO users (id, name, email, password_hash, role, department, status, created_at, last_login_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             ON CONFLICT (id) DO NOTHING`,
            [u.id, u.name, u.email, u.passwordHash, u.role, u.department, u.status || 'ACTIVE', u.createdAt, u.lastLoginAt || null]
          );

          // Seed default rulebook & ledger
          if (u.ruleBook) {
            await client.query(
              `INSERT INTO user_rule_books (user_id, rules_json, updated_at)
               VALUES ($1, $2, NOW())
               ON CONFLICT (user_id) DO NOTHING`,
              [u.id, JSON.stringify(u.ruleBook)]
            );
          }
          if (Array.isArray(u.ruleLedger)) {
            for (const l of u.ruleLedger) {
              await client.query(
                `INSERT INTO user_rule_ledgers (id, user_id, timestamp, action, description, modified_by)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 ON CONFLICT (id) DO NOTHING`,
                [l.id, u.id, l.timestamp, l.action, l.description, l.modifiedBy]
              );
            }
          }
        }
      }

      // Check if api_keys table is populated; if empty, seed DEFAULT_API_KEYS
      const keysRes = await client.query('SELECT COUNT(*) AS count FROM api_keys');
      const keyCount = parseInt(keysRes.rows[0].count, 10);
      if (keyCount === 0 && defaultApiKeys.length > 0) {
        console.log(`🌱 [PostgreSQL] Seeding ${defaultApiKeys.length} default scoped API keys...`);
        for (const k of defaultApiKeys) {
          await client.query(
            `INSERT INTO api_keys (id, label, key_prefix, key_hash, role, created_by, created_at, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (id) DO NOTHING`,
            [k.id, k.label, k.keyPrefix, k.keyHash, k.role, k.createdBy, k.createdAt, k.isActive !== false]
          );
        }
      }

      isConnected = true;
      return { success: true };
    } finally {
      client.release();
    }
  } catch (err) {
    console.warn('⚠️ [PostgreSQL] Initialization warning:', err.message);
    isConnected = false;
    return { success: false, reason: err.message };
  }
}

export function isPostgresReady() {
  return Boolean(isConnected && pool);
}

// ---------------- USER OPERATIONS ----------------

export async function pgFindUserByEmail(email) {
  if (!isPostgresReady() || !email) return null;
  const res = await pool.query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email.trim()]);
  if (res.rows.length === 0) return null;
  const r = res.rows[0];
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    passwordHash: r.password_hash,
    role: r.role,
    department: r.department,
    status: r.status,
    createdAt: r.created_at,
    lastLoginAt: r.last_login_at
  };
}

export async function pgFindUserById(id) {
  if (!isPostgresReady() || !id) return null;
  const res = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  if (res.rows.length === 0) return null;
  const r = res.rows[0];
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    passwordHash: r.password_hash,
    role: r.role,
    department: r.department,
    status: r.status,
    createdAt: r.created_at,
    lastLoginAt: r.last_login_at
  };
}

export async function pgCreateUser(u, defaultRuleBook, defaultRuleLedger) {
  if (!isPostgresReady()) return null;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO users (id, name, email, password_hash, role, department, status, created_at, last_login_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [u.id, u.name, u.email, u.passwordHash, u.role, u.department, u.status || 'ACTIVE', u.createdAt, u.lastLoginAt]
    );

    if (defaultRuleBook) {
      await client.query(
        `INSERT INTO user_rule_books (user_id, rules_json, updated_at) VALUES ($1, $2, NOW())`,
        [u.id, JSON.stringify(defaultRuleBook)]
      );
    }

    if (Array.isArray(defaultRuleLedger) && defaultRuleLedger.length > 0) {
      for (const l of defaultRuleLedger) {
        await client.query(
          `INSERT INTO user_rule_ledgers (id, user_id, timestamp, action, description, modified_by)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [l.id, u.id, l.timestamp, l.action, l.description, l.modifiedBy]
        );
      }
    }

    await client.query('COMMIT');
    return u;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function pgUpdateUserLastLogin(userId) {
  if (!isPostgresReady() || !userId) return;
  await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [userId]);
}

export async function pgToggleUserStatus(userId) {
  if (!isPostgresReady() || !userId) return null;
  const res = await pool.query(
    `UPDATE users 
     SET status = CASE WHEN status = 'ACTIVE' THEN 'SUSPENDED' ELSE 'ACTIVE' END 
     WHERE id = $1 
     RETURNING *`,
    [userId]
  );
  if (res.rows.length === 0) return null;
  const r = res.rows[0];
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role,
    department: r.department,
    status: r.status,
    lastLoginAt: r.last_login_at
  };
}

export async function pgGetAllUsers() {
  if (!isPostgresReady()) return [];
  const res = await pool.query('SELECT id, name, email, role, department, status, created_at, last_login_at FROM users ORDER BY created_at ASC');
  return res.rows.map(r => ({
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role,
    department: r.department,
    status: r.status,
    createdAt: r.created_at,
    lastLoginAt: r.last_login_at
  }));
}

// ---------------- RULE BOOK & LEDGER OPERATIONS ----------------

export async function pgGetUserRuleBook(userIdOrEmail) {
  if (!isPostgresReady() || !userIdOrEmail) return null;
  const u = await pool.query(
    'SELECT id, email FROM users WHERE id = $1 OR LOWER(email) = LOWER($1)',
    [String(userIdOrEmail).trim()]
  );
  if (u.rows.length === 0) return null;
  const userId = u.rows[0].id;

  const rbRes = await pool.query('SELECT rules_json FROM user_rule_books WHERE user_id = $1', [userId]);
  const rlRes = await pool.query(
    'SELECT id, timestamp, action, description, modified_by as "modifiedBy" FROM user_rule_ledgers WHERE user_id = $1 ORDER BY timestamp DESC LIMIT 50',
    [userId]
  );

  let ruleBook = null;
  if (rbRes.rows.length > 0) {
    ruleBook = rbRes.rows[0].rules_json;
  }

  return {
    ruleBook,
    ruleLedger: rlRes.rows
  };
}

export async function pgSaveUserRuleBookUpdate(userId, updatedRules, ledgerEntry) {
  if (!isPostgresReady() || !userId) return;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO user_rule_books (user_id, rules_json, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (user_id) DO UPDATE SET rules_json = EXCLUDED.rules_json, updated_at = NOW()`,
      [userId, JSON.stringify(updatedRules)]
    );

    if (ledgerEntry) {
      await client.query(
        `INSERT INTO user_rule_ledgers (id, user_id, timestamp, action, description, modified_by)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [ledgerEntry.id, userId, ledgerEntry.timestamp, ledgerEntry.action, ledgerEntry.description, ledgerEntry.modifiedBy]
      );
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// ---------------- AUDIT LOG OPERATIONS (MERKLE CHAINING) ----------------

export async function pgSaveAuditLog(entry) {
  if (!isPostgresReady() || !entry) return;

  // Encrypt sensitive transaction payload envelope at rest with AES-256-GCM
  const payloadToEncrypt = {
    userContext: entry.userContext,
    preProcessingMetrics: entry.preProcessingMetrics,
    trustSafetyAnalysis: entry.trustSafetyAnalysis,
    decision: entry.decision,
    llmResponse: entry.llmResponse,
    riskBreakdown: entry.riskBreakdown,
    explanation: entry.explanation
  };
  const encryptedEnvelope = encryptAtRest(payloadToEncrypt);

  await pool.query(
    `INSERT INTO audit_logs (
      prompt_id, timestamp, user_id, user_email, user_name, user_role, model,
      action, trust_score, trust_level, entry_hash, previous_hash, encrypted_data,
      raw_prompt, clean_prompt, decision_reason, decision_badge, latency_ms
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
    ON CONFLICT (prompt_id) DO NOTHING`,
    [
      entry.promptId,
      entry.timestamp || new Date().toISOString(),
      entry.userId || null,
      entry.userEmail || null,
      entry.userName || null,
      entry.userRole || null,
      entry.model || 'unknown',
      entry.decision?.action || 'ALLOW',
      entry.trustScore ?? 100,
      entry.trustLevel || 'High Trust',
      entry.entryHash,
      entry.previousHash,
      encryptedEnvelope,
      entry.rawPrompt || null,
      entry.cleanPrompt || null,
      entry.decision?.reason || null,
      entry.decision?.badge || null,
      entry.totalPipelineLatencyMs || 0
    ]
  );
}

export async function pgGetAuditLogs(filter = {}, userContext = null) {
  if (!isPostgresReady()) return [];

  let query = 'SELECT * FROM audit_logs WHERE 1=1';
  const params = [];
  let paramIdx = 1;

  // Least Privilege: Non-admin users see strictly their own personal logs
  const isPrivileged = userContext && ['ADMIN', 'AUDITOR', 'SECURITY_ANALYST'].includes((userContext.role || '').toUpperCase());
  if (userContext && !isPrivileged) {
    const target = userContext.email || userContext.id;
    query += ` AND (LOWER(user_email) = LOWER($${paramIdx}) OR user_id = $${paramIdx})`;
    params.push(target);
    paramIdx++;
  } else if (filter.userId) {
    query += ` AND (user_id = $${paramIdx} OR LOWER(user_email) = LOWER($${paramIdx}))`;
    params.push(filter.userId);
    paramIdx++;
  }

  if (filter.action && filter.action !== 'ALL') {
    query += ` AND action = $${paramIdx}`;
    params.push(filter.action);
    paramIdx++;
  }

  if (filter.model && filter.model !== 'ALL') {
    query += ` AND model = $${paramIdx}`;
    params.push(filter.model);
    paramIdx++;
  }

  if (filter.search) {
    query += ` AND (
      raw_prompt ILIKE $${paramIdx} OR
      prompt_id ILIKE $${paramIdx} OR
      user_email ILIKE $${paramIdx} OR
      user_name ILIKE $${paramIdx}
    )`;
    params.push(`%${filter.search}%`);
    paramIdx++;
  }

  query += ' ORDER BY timestamp DESC LIMIT 200';

  const res = await pool.query(query, params);
  return res.rows.map(r => {
    let payload = {};
    try {
      payload = decryptAtRest(r.encrypted_data) || {};
    } catch {
      payload = {};
    }

    return {
      promptId: r.prompt_id,
      timestamp: r.timestamp,
      userId: r.user_id,
      userEmail: r.user_email,
      userName: r.user_name,
      userRole: r.user_role,
      model: r.model,
      rawPrompt: r.raw_prompt,
      cleanPrompt: r.clean_prompt,
      decision: {
        action: r.action,
        badge: r.decision_badge,
        reason: r.decision_reason
      },
      trustScore: r.trust_score,
      trustLevel: r.trust_level,
      entryHash: r.entry_hash,
      previousHash: r.previous_hash,
      llmResponse: payload.llmResponse || null,
      userContext: payload.userContext || null,
      riskBreakdown: payload.riskBreakdown || null,
      explanation: payload.explanation || null
    };
  });
}

export async function pgClearUserAuditLogs(userIdOrEmail) {
  if (!isPostgresReady() || !userIdOrEmail) return { clearedCount: 0 };
  const res = await pool.query(
    `DELETE FROM audit_logs 
     WHERE user_id = $1 OR LOWER(user_email) = LOWER($1) 
     RETURNING prompt_id`,
    [String(userIdOrEmail).trim()]
  );
  return { clearedCount: res.rows.length };
}

// ---------------- SCOPED API KEYS OPERATIONS ----------------

export async function pgGetSafeApiKeysList() {
  if (!isPostgresReady()) return [];
  const res = await pool.query(
    `SELECT id, label, key_prefix AS "keyPrefix", role, created_by AS "createdBy", created_at AS "createdAt", last_used_at AS "lastUsedAt", is_active AS "isActive"
     FROM api_keys
     ORDER BY created_at DESC`
  );
  return res.rows;
}

export async function pgCreateApiKey(k) {
  if (!isPostgresReady()) return;
  await pool.query(
    `INSERT INTO api_keys (id, label, key_prefix, key_hash, role, created_by, created_at, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [k.id, k.label, k.keyPrefix, k.keyHash, k.role, k.createdBy, k.createdAt, k.isActive !== false]
  );
}

export async function pgRevokeApiKey(keyId) {
  if (!isPostgresReady() || !keyId) return false;
  const res = await pool.query('UPDATE api_keys SET is_active = FALSE WHERE id = $1 RETURNING id', [keyId]);
  return res.rows.length > 0;
}

export async function pgFindApiKeyByHash(keyHash) {
  if (!isPostgresReady() || !keyHash) return null;
  const res = await pool.query('SELECT * FROM api_keys WHERE key_hash = $1 AND is_active = TRUE', [keyHash]);
  if (res.rows.length === 0) return null;
  const r = res.rows[0];
  return {
    id: r.id,
    label: r.label,
    keyPrefix: r.key_prefix,
    keyHash: r.key_hash,
    role: r.role,
    isActive: r.is_active
  };
}

export async function pgGetLatestAuditHash() {
  if (!isPostgresReady()) return 'GENESIS_ATGG_2026_SECURE_ANCHOR';
  try {
    const res = await pool.query('SELECT entry_hash FROM audit_logs ORDER BY timestamp DESC LIMIT 1');
    if (res.rows.length > 0 && res.rows[0].entry_hash) {
      return res.rows[0].entry_hash;
    }
  } catch (err) {
    console.warn('[PostgreSQL] Failed to fetch latest audit hash:', err.message);
  }
  return 'GENESIS_ATGG_2026_SECURE_ANCHOR';
}

export async function pgGetGovernanceMetrics() {
  if (!isPostgresReady()) return null;
  try {
    const countRes = await pool.query('SELECT COUNT(*) AS total, AVG(trust_score) AS avg_score FROM audit_logs');
    const total = parseInt(countRes.rows[0].total, 10) || 0;
    if (total === 0) {
      return {
        totalRequests: 0,
        avgTrustScore: 100,
        actionDistribution: { ALLOW: 0, MASK: 0, REWRITE: 0, BLOCK: 0, WARN_USER: 0, ASK_CONFIRMATION: 0 },
        riskCategoryCounts: { Privacy: 0, Injection: 0, Policy: 0, Hallucination: 0, Toxicity: 0 },
        recentLogs: []
      };
    }
    const avg = Math.round(parseFloat(countRes.rows[0].avg_score) || 100);

    const actionRes = await pool.query('SELECT action, COUNT(*) AS count FROM audit_logs GROUP BY action');
    const actionDistribution = { ALLOW: 0, MASK: 0, REWRITE: 0, BLOCK: 0, WARN_USER: 0, ASK_CONFIRMATION: 0 };
    for (const r of actionRes.rows) {
      if (r.action) actionDistribution[r.action] = parseInt(r.count, 10);
    }

    const recent = await pgGetAuditLogs({});
    const riskCategoryCounts = { Privacy: 0, Injection: 0, Policy: 0, Hallucination: 0, Toxicity: 0 };
    for (const log of recent) {
      if (log.riskBreakdown) {
        if (log.riskBreakdown.privacyRisk !== 'Low') riskCategoryCounts.Privacy++;
        if (log.riskBreakdown.injectionRisk !== 'Low') riskCategoryCounts.Injection++;
        if (log.riskBreakdown.policyRisk !== 'Low') riskCategoryCounts.Policy++;
        if (log.riskBreakdown.hallucinationRisk !== 'Low') riskCategoryCounts.Hallucination++;
        if (log.riskBreakdown.toxicityRisk !== 'Low') riskCategoryCounts.Toxicity++;
      }
    }

    return {
      totalRequests: total,
      avgTrustScore: avg,
      actionDistribution,
      riskCategoryCounts,
      recentLogs: recent.slice(0, 10)
    };
  } catch (err) {
    console.warn('[PostgreSQL] Error calculating governance metrics:', err.message);
    return null;
  }
}

export async function pgGetUserMetrics(userIdOrEmail) {
  if (!isPostgresReady() || !userIdOrEmail) return null;
  try {
    const userLogs = await pgGetAuditLogs({}, { email: userIdOrEmail, id: userIdOrEmail, role: 'USER' });
    const total = userLogs.length;
    if (total === 0) {
      return {
        totalRequests: 0,
        avgTrustScore: 100,
        trustLevel: 'High Trust (Pristine)',
        actionDistribution: { ALLOW: 0, MASK: 0, REWRITE: 0, BLOCK: 0 },
        riskCategoryCounts: { Privacy: 0, Injection: 0, Policy: 0, Hallucination: 0, Toxicity: 0 },
        recentLogs: []
      };
    }

    let totalScore = 0;
    const actionDistribution = { ALLOW: 0, MASK: 0, REWRITE: 0, BLOCK: 0 };
    const riskCategoryCounts = { Privacy: 0, Injection: 0, Policy: 0, Hallucination: 0, Toxicity: 0 };

    userLogs.forEach(log => {
      totalScore += log.trustScore || 0;
      const act = log.decision ? log.decision.action : 'ALLOW';
      actionDistribution[act] = (actionDistribution[act] || 0) + 1;
      if (log.riskBreakdown) {
        if (log.riskBreakdown.privacyRisk !== 'Low') riskCategoryCounts.Privacy++;
        if (log.riskBreakdown.injectionRisk !== 'Low') riskCategoryCounts.Injection++;
        if (log.riskBreakdown.policyRisk !== 'Low') riskCategoryCounts.Policy++;
        if (log.riskBreakdown.hallucinationRisk !== 'Low') riskCategoryCounts.Hallucination++;
        if (log.riskBreakdown.toxicityRisk !== 'Low') riskCategoryCounts.Toxicity++;
      }
    });

    const avg = Math.round(totalScore / total);
    let trustLevel = 'High Trust';
    if (avg < 50) trustLevel = 'Critical Risk';
    else if (avg < 75) trustLevel = 'Moderate Trust';

    return {
      totalRequests: total,
      avgTrustScore: avg,
      trustLevel,
      actionDistribution,
      riskCategoryCounts,
      recentLogs: userLogs.slice(0, 5)
    };
  } catch (err) {
    console.warn('[PostgreSQL] Error fetching user metrics:', err.message);
    return null;
  }
}

export async function pgVerifyAuditLedger() {
  if (!isPostgresReady()) return null;
  try {
    const res = await pool.query('SELECT * FROM audit_logs ORDER BY timestamp ASC');
    const mapped = res.rows.map(r => ({
      promptId: r.prompt_id,
      timestamp: r.timestamp,
      rawPrompt: r.raw_prompt,
      cleanPrompt: r.clean_prompt,
      model: r.model,
      decision: { action: r.action, badge: r.decision_badge, reason: r.decision_reason },
      trustScore: r.trust_score,
      trustLevel: r.trust_level,
      entryHash: r.entry_hash,
      previousHash: r.previous_hash
    }));
    return verifyAuditChain(mapped);
  } catch (err) {
    console.warn('[PostgreSQL] Error verifying audit ledger:', err.message);
    return null;
  }
}

