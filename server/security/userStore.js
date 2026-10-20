// Enterprise RBAC & User Management Store
// Stores and verifies users, roles, permissions, and scoped API keys with persistent JSON storage
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { hashPassword, verifyPassword, hashApiKey, generateScopedApiKey, verifyApiKey, encryptAtRest, decryptAtRest } from './cryptoEngine.js';
import {
  initPostgres,
  isPostgresReady,
  pgFindUserByEmail,
  pgFindUserById,
  pgCreateUser,
  pgUpdateUserLastLogin,
  pgToggleUserStatus,
  pgGetAllUsers,
  pgGetUserRuleBook,
  pgSaveUserRuleBookUpdate,
  pgGetSafeApiKeysList,
  pgCreateApiKey,
  pgRevokeApiKey,
  pgFindApiKeyByHash
} from '../database/postgres.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const USERS_FILE = path.join(__dirname, '..', 'store', 'users.json');
const API_KEYS_FILE = path.join(__dirname, '..', 'store', 'api_keys.json');

// Granular RBAC Permissions
export const PERMISSIONS = {
  GATEWAY_EXECUTE: ['ADMIN', 'SECURITY_ANALYST', 'DEVELOPER', 'USER'],
  PROXY_EXECUTE: ['ADMIN', 'SECURITY_ANALYST', 'DEVELOPER', 'USER'],
  POLICIES_READ: ['ADMIN', 'SECURITY_ANALYST', 'AUDITOR', 'VIEWER'],
  POLICIES_WRITE: ['ADMIN', 'SECURITY_ANALYST'],
  LOGS_READ: ['ADMIN', 'SECURITY_ANALYST', 'AUDITOR', 'DEVELOPER', 'USER'],
  FEEDBACK_SUBMIT: ['ADMIN', 'SECURITY_ANALYST', 'DEVELOPER', 'USER'],
  REPORTS_GENERATE: ['ADMIN', 'AUDITOR'],
  SECURITY_ADMIN: ['ADMIN'],
  AUDIT_VERIFY: ['ADMIN', 'AUDITOR', 'SECURITY_ANALYST']
};

export const ROLE_DEFINITIONS = {
  ADMIN: {
    name: 'Chief Security Officer (Admin)',
    description: 'Root authority: master accounts oversight, active user counts, global policies, Merkle audit chain, and API key vault.',
    badgeColor: 'indigo'
  },
  SECURITY_ANALYST: {
    name: 'Security & Safety Analyst',
    description: 'Inspect threat intercepts, tune adaptive guardrails, submit model retraining feedback, review audit ledger.',
    badgeColor: 'amber'
  },
  AUDITOR: {
    name: 'Compliance Auditor',
    description: 'Cryptographic Merkle audit chain verification, SOC2/ISO report generation, read-only policy oversight.',
    badgeColor: 'emerald'
  },
  DEVELOPER: {
    name: 'Platform Engineer / Developer',
    description: 'Execute gateway sandboxes, access OpenAI SDK /v1 proxy, test model guardrails, view isolated personal ledger.',
    badgeColor: 'cyan'
  },
  USER: {
    name: 'Standard User (Normal Account)',
    description: 'Normal self-registered account. Strictly isolated personal ledger, clean baseline trust score (100), personal clear-history control, zero dashboard clutter.',
    badgeColor: 'blue'
  },
  VIEWER: {
    name: 'Dashboard Viewer',
    description: 'Read-only visibility of aggregate governance metrics and analytics.',
    badgeColor: 'slate'
  }
};

/**
 * Get all permissions granted to a given role
 * @param {string} role 
 * @returns {Array<string>}
 */
export function getPermissionsForRole(role) {
  const normRole = (role || 'DEVELOPER').toUpperCase();
  const granted = [];
  for (const [perm, allowedRoles] of Object.entries(PERMISSIONS)) {
    if (allowedRoles.includes(normRole)) {
      granted.push(perm);
    }
  }
  return granted;
}

// Default pre-seeded enterprise accounts
export const DEFAULT_USERS = [
  {
    id: 'usr_admin_001',
    name: 'Chief Security Officer',
    email: 'admin@atgg.internal',
    passwordHash: hashPassword('Admin@ATGG2026!'),
    role: 'ADMIN',
    department: 'Cybersecurity & InfoSec',
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'usr_analyst_002',
    name: 'Lead AI Safety Analyst',
    email: 'analyst@atgg.internal',
    passwordHash: hashPassword('Analyst@ATGG2026!'),
    role: 'SECURITY_ANALYST',
    department: 'AI Trust & Governance',
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'usr_auditor_003',
    name: 'SOC2 & ISO Compliance Auditor',
    email: 'auditor@atgg.internal',
    passwordHash: hashPassword('Auditor@ATGG2026!'),
    role: 'AUDITOR',
    department: 'Risk, Audit & Legal',
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'usr_dev_004',
    name: 'Full-Stack ML Engineer',
    email: 'dev@atgg.internal',
    passwordHash: hashPassword('Dev@ATGG2026!'),
    role: 'DEVELOPER',
    department: 'Engineering & Product',
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00.000Z'
  }
];

// Pre-seeded Scoped API Keys (Hashed in storage)
export const DEFAULT_API_KEYS = [
  {
    id: 'key_master_legacy',
    label: 'Primary Gateway Master Key (Default / Legacy)',
    keyPrefix: 'atgg_sec_gateway_2026',
    keyHash: hashApiKey('atgg_sec_gateway_2026'),
    role: 'ADMIN',
    createdBy: 'System Root',
    createdAt: '2026-01-01T00:00:00.000Z',
    lastUsedAt: null,
    isActive: true
  },
  {
    id: 'key_developer_prod',
    label: 'Production Application Proxy Key',
    keyPrefix: 'atgg_sec_dev_2026',
    keyHash: hashApiKey('atgg_sec_dev_2026'),
    role: 'DEVELOPER',
    createdBy: 'Chief Security Officer',
    createdAt: '2026-01-01T00:00:00.000Z',
    lastUsedAt: null,
    isActive: true
  },
  {
    id: 'key_auditor_compliance',
    label: 'Compliance Automation Read-Only Key',
    keyPrefix: 'atgg_sec_auditor_2026',
    keyHash: hashApiKey('atgg_sec_auditor_2026'),
    role: 'AUDITOR',
    createdBy: 'Chief Security Officer',
    createdAt: '2026-01-01T00:00:00.000Z',
    lastUsedAt: null,
    isActive: true
  }
];

let users = [...DEFAULT_USERS];
let apiKeys = [...DEFAULT_API_KEYS];

// Auto-initialize PostgreSQL if configured
if (process.env.DATABASE_URL) {
  initPostgres(DEFAULT_USERS, DEFAULT_API_KEYS).catch(err => {
    console.warn('[UserStore] PostgreSQL auto-init background warning:', err.message);
  });
}

// Load persisted users and API keys if files exist (Decrypted at rest with AES-256-GCM)
function loadPersistedStores() {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const raw = fs.readFileSync(USERS_FILE, 'utf-8');
      const decrypted = decryptAtRest(raw);
      const data = typeof decrypted === 'string' ? JSON.parse(decrypted) : decrypted;
      if (Array.isArray(data) && data.length > 0) {
        users = data.map(u => ({
          ...u,
          ruleBook: u.ruleBook || createDefaultRuleBook(),
          ruleLedger: u.ruleLedger || createInitialRuleLedger(u.email)
        }));
      }
    }
  } catch (err) {
    console.warn('[UserStore] Error loading users.json:', err.message);
  }

  try {
    if (fs.existsSync(API_KEYS_FILE)) {
      const raw = fs.readFileSync(API_KEYS_FILE, 'utf-8');
      const decrypted = decryptAtRest(raw);
      const data = typeof decrypted === 'string' ? JSON.parse(decrypted) : decrypted;
      if (Array.isArray(data) && data.length > 0) {
        apiKeys = data;
      }
    }
  } catch (err) {
    console.warn('[UserStore] Error loading api_keys.json:', err.message);
  }
}

function persistUsers() {
  if (isPostgresReady() || process.env.DATABASE_URL) return;
  try {
    const encrypted = encryptAtRest(users);
    fs.writeFileSync(USERS_FILE, encrypted, 'utf-8');
  } catch (err) {
    console.warn('[UserStore] Error saving users.json:', err.message);
  }
}

function persistApiKeys() {
  if (isPostgresReady() || process.env.DATABASE_URL) return;
  try {
    const encrypted = encryptAtRest(apiKeys);
    fs.writeFileSync(API_KEYS_FILE, encrypted, 'utf-8');
  } catch (err) {
    console.warn('[UserStore] Error saving api_keys.json:', err.message);
  }
}

loadPersistedStores();

// ---------------- User Operations ----------------

export function findUserByEmail(email) {
  if (!email) return null;
  const norm = email.trim().toLowerCase();
  return users.find(u => u.email.toLowerCase() === norm) || null;
}

export function findUserById(id) {
  return users.find(u => u.id === id) || null;
}

export function authenticateUser(email, password) {
  const user = findUserByEmail(email);
  if (!user || user.status !== 'ACTIVE') {
    return { success: false, reason: 'Invalid credentials or inactive account' };
  }

  const isValid = verifyPassword(password, user.passwordHash);
  if (!isValid) {
    return { success: false, reason: 'Invalid credentials' };
  }

  // Update last login
  user.lastLoginAt = new Date().toISOString();
  persistUsers();

  return {
    success: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      permissions: getPermissionsForRole(user.role)
    }
  };
}

// Password and Email Hardening (OWASP Compliance)
export function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return re.test(email.trim());
}

export function isStrongPassword(password) {
  if (!password || typeof password !== 'string') {
    return { isValid: false, missing: ['Password is required'], score: 0 };
  }
  const missing = [];
  if (password.length < 8) missing.push('At least 8 characters');
  if (!/[A-Z]/.test(password)) missing.push('At least one uppercase letter (A-Z)');
  if (!/[a-z]/.test(password)) missing.push('At least one lowercase letter (a-z)');
  if (!/[0-9]/.test(password)) missing.push('At least one number (0-9)');
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    missing.push('At least one special character (!@#$%^&*...)');
  }

  return {
    isValid: missing.length === 0,
    missing,
    score: 5 - missing.length
  };
}

export function createDefaultRuleBook() {
  return {
    customForbiddenKeywords: ['ProjectTitan', 'internal_salary', 'CONFIDENTIAL_CLIENT', 'MasterSecretKey'],
    piiStrictness: 'STRICT_BLOCK', // 'STRICT_BLOCK' (escalates PII to BLOCK) or 'MASK' (replaces with [REDACTED])
    hallucinationTolerance: 'STRICT', // 'STRICT' (max risk 25%), 'BALANCED' (45%), 'PERMISSIVE' (75%)
    disallowCodeExecution: false,
    enforceCorporateDisclaimer: true,
    toneBounds: 'PROFESSIONAL'
  };
}

export function createInitialRuleLedger(userEmail) {
  return [
    {
      id: `rl_${Date.now()}_init`,
      timestamp: new Date().toISOString(),
      action: 'INITIALIZE_RULEBOOK',
      description: 'Account CIA Triad Rule Book established with strict baseline guardrails.',
      modifiedBy: userEmail || 'System Security Engine'
    }
  ];
}

export function getUserRuleBook(userIdOrEmail) {
  if (!userIdOrEmail) return null;
  const target = String(userIdOrEmail).toLowerCase().trim();
  const user = users.find(u => u.id === target || u.email.toLowerCase() === target);
  if (!user) return null;

  if (!user.ruleBook) {
    user.ruleBook = createDefaultRuleBook();
  }
  if (!user.ruleLedger) {
    user.ruleLedger = createInitialRuleLedger(user.email);
  }

  return {
    ruleBook: user.ruleBook,
    ruleLedger: user.ruleLedger
  };
}

export function updateUserRuleBook(userIdOrEmail, updatedRules, modifierEmail) {
  if (!userIdOrEmail) return { success: false, reason: 'User identification required' };
  const target = String(userIdOrEmail).toLowerCase().trim();
  const user = users.find(u => u.id === target || u.email.toLowerCase() === target);
  if (!user) return { success: false, reason: 'User account not found' };

  if (!user.ruleBook) user.ruleBook = createDefaultRuleBook();
  if (!user.ruleLedger) user.ruleLedger = createInitialRuleLedger(user.email);

  const prevRules = { ...user.ruleBook };
  user.ruleBook = {
    ...user.ruleBook,
    ...(updatedRules || {})
  };

  if (Array.isArray(updatedRules?.customForbiddenKeywords)) {
    user.ruleBook.customForbiddenKeywords = updatedRules.customForbiddenKeywords
      .map(k => String(k).trim())
      .filter(Boolean);
  }

  const changeNotes = [];
  if (updatedRules?.customForbiddenKeywords) {
    changeNotes.push(`keywords: [${user.ruleBook.customForbiddenKeywords.join(', ')}]`);
  }
  if (updatedRules?.piiStrictness && updatedRules.piiStrictness !== prevRules.piiStrictness) {
    changeNotes.push(`PII strictness -> ${updatedRules.piiStrictness}`);
  }
  if (updatedRules?.hallucinationTolerance && updatedRules.hallucinationTolerance !== prevRules.hallucinationTolerance) {
    changeNotes.push(`Hallucination tolerance -> ${updatedRules.hallucinationTolerance}`);
  }

  const ledgerEntry = {
    id: `rl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toISOString(),
    action: 'UPDATE_RULEBOOK',
    description: changeNotes.length > 0 ? `Updated rules (${changeNotes.join('; ')})` : 'Customized account rule settings',
    modifiedBy: modifierEmail || user.email
  };

  user.ruleLedger.unshift(ledgerEntry);
  persistUsers();

  return {
    success: true,
    ruleBook: user.ruleBook,
    ruleLedger: user.ruleLedger
  };
}

export function resetUserRuleBook(userIdOrEmail, modifierEmail) {
  if (!userIdOrEmail) return { success: false, reason: 'User identification required' };
  const target = String(userIdOrEmail).toLowerCase().trim();
  const user = users.find(u => u.id === target || u.email.toLowerCase() === target);
  if (!user) return { success: false, reason: 'User not found' };

  user.ruleBook = createDefaultRuleBook();
  if (!user.ruleLedger) user.ruleLedger = [];

  const ledgerEntry = {
    id: `rl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toISOString(),
    action: 'RESET_RULEBOOK',
    description: 'Account Rule Book reset to pristine CIA Triad enterprise defaults.',
    modifiedBy: modifierEmail || user.email
  };

  user.ruleLedger.unshift(ledgerEntry);
  persistUsers();

  return {
    success: true,
    ruleBook: user.ruleBook,
    ruleLedger: user.ruleLedger
  };
}

/**
 * Register a new user account (Sign Up) with enterprise password complexity & email validation
 */
export function registerUser({ name, email, password, role = 'USER', department = 'General' }) {
  if (!name || !email || !password) {
    return { success: false, reason: 'Name, email, and password are required.' };
  }

  const normEmail = email.trim().toLowerCase();
  
  // 1. Strict Email Format Verification
  if (!isValidEmail(normEmail)) {
    return {
      success: false,
      reason: 'Please enter a valid email address (e.g., username@gmail.com).'
    };
  }

  // 2. Strict Enterprise Password Complexity Verification (OWASP A07 Compliance)
  const strengthCheck = isStrongPassword(password);
  if (!strengthCheck.isValid) {
    return {
      success: false,
      reason: `Password does not meet enterprise security standards: missing ${strengthCheck.missing.join(', ')}.`
    };
  }

  const existing = findUserByEmail(normEmail);
  if (existing) {
    return { success: false, reason: 'An account with this email address already exists.' };
  }

  // Normal self-registration defaults to standard 'USER' account
  let userRole = 'USER';
  const requestedRole = (role || '').toUpperCase();
  if (requestedRole === 'DEVELOPER' || requestedRole === 'USER') {
    userRole = requestedRole;
  }

  const newUser = {
    id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name: name.trim(),
    email: normEmail,
    passwordHash: hashPassword(password),
    role: userRole,
    department: department.trim() || 'General',
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    ruleBook: createDefaultRuleBook(),
    ruleLedger: createInitialRuleLedger(normEmail)
  };

  users.push(newUser);
  persistUsers();

  return {
    success: true,
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      department: newUser.department,
      status: newUser.status,
      permissions: getPermissionsForRole(newUser.role)
    }
  };
}

/**
 * Calculate individual trust score and interaction metrics for a specific user
 */
export function calculateIndividualTrustScore(userIdOrEmail, auditLogs = []) {
  if (!userIdOrEmail || !Array.isArray(auditLogs)) {
    return { totalRequests: 0, avgTrustScore: 100, trustLevel: 'Pristine (No Interactions)' };
  }

  const target = String(userIdOrEmail).toLowerCase();
  const userLogs = auditLogs.filter(l => {
    const lId = String(l.userId || '').toLowerCase();
    const lEmail = String(l.userEmail || '').toLowerCase();
    const cEmail = String(l.userContext?.email || '').toLowerCase();
    const cId = String(l.userContext?.userId || '').toLowerCase();
    const cRole = String(l.userContext?.role || '').toLowerCase();
    return lId === target || lEmail === target || cEmail === target || cId === target;
  });

  if (userLogs.length === 0) {
    return { totalRequests: 0, avgTrustScore: 100, trustLevel: 'Pristine (No History)' };
  }

  const totalScore = userLogs.reduce((sum, l) => sum + (l.trustScore || 0), 0);
  const avg = Math.round(totalScore / userLogs.length);

  let trustLevel = 'High Trust';
  if (avg < 50) trustLevel = 'Critical Risk';
  else if (avg < 75) trustLevel = 'Moderate Trust';

  return {
    totalRequests: userLogs.length,
    avgTrustScore: avg,
    trustLevel
  };
}

/**
 * Admin-Only: Summary of all registered accounts, active count, and individual trust scores
 */
export function getUsersSummaryForAdmin(auditLogs = []) {
  const userList = users.map(u => {
    const metrics = calculateIndividualTrustScore(u.email, auditLogs);
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      department: u.department,
      status: u.status,
      createdAt: u.createdAt,
      lastLoginAt: u.lastLoginAt || null,
      individualTrustScore: metrics.avgTrustScore,
      totalInteractions: metrics.totalRequests,
      trustLevel: metrics.trustLevel
    };
  });

  return {
    totalAccounts: users.length,
    activeAccounts: users.filter(u => u.status === 'ACTIVE').length,
    suspendedAccounts: users.filter(u => u.status !== 'ACTIVE').length,
    users: userList
  };
}

/**
 * Admin-Only: Toggle user account active / suspended status
 */
export function toggleUserStatus(userId) {
  const user = findUserById(userId);
  if (!user) return null;
  user.status = user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
  persistUsers();
  return user;
}

export function getAllUsers() {
  return users.map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    department: u.department,
    status: u.status,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt || null,
    permissions: getPermissionsForRole(u.role)
  }));
}

// ---------------- API Key Operations ----------------

export function findApiKeyRecord(rawKey) {
  if (!rawKey || typeof rawKey !== 'string') return null;
  const trimmed = rawKey.trim();

  for (const record of apiKeys) {
    if (!record.isActive) continue;
    if (verifyApiKey(trimmed, record.keyHash)) {
      record.lastUsedAt = new Date().toISOString();
      persistApiKeys();
      return record;
    }
  }

  // Fallback for environment ATGG_API_KEY if configured
  if (process.env.ATGG_API_KEY && trimmed === process.env.ATGG_API_KEY) {
    return {
      id: 'env_key_admin',
      label: 'Server Environment Master Key',
      role: 'ADMIN',
      permissions: getPermissionsForRole('ADMIN'),
      isActive: true
    };
  }

  return null;
}

export function createNewApiKey({ label, role = 'DEVELOPER', createdBy = 'Admin' }) {
  const normRole = (role || 'DEVELOPER').toUpperCase();
  const { rawKey, keyHash, keyPrefix } = generateScopedApiKey(normRole);

  const newRecord = {
    id: `key_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    label: label || `${normRole} API Access Key`,
    keyPrefix,
    keyHash,
    role: normRole,
    createdBy,
    createdAt: new Date().toISOString(),
    lastUsedAt: null,
    isActive: true
  };

  apiKeys.unshift(newRecord);
  persistApiKeys();

  return {
    rawKey, // Returned ONLY ONCE upon creation!
    apiKeyRecord: {
      id: newRecord.id,
      label: newRecord.label,
      keyPrefix: newRecord.keyPrefix,
      role: newRecord.role,
      createdBy: newRecord.createdBy,
      createdAt: newRecord.createdAt,
      isActive: newRecord.isActive
    }
  };
}

export function revokeApiKey(keyId) {
  const record = apiKeys.find(k => k.id === keyId);
  if (!record) return false;
  record.isActive = false;
  record.revokedAt = new Date().toISOString();
  persistApiKeys();
  return true;
}

export function getSafeApiKeysList() {
  return apiKeys.map(k => ({
    id: k.id,
    label: k.label,
    keyPrefix: k.keyPrefix,
    role: k.role,
    createdBy: k.createdBy,
    createdAt: k.createdAt,
    lastUsedAt: k.lastUsedAt,
    isActive: k.isActive
  }));
}

// ==============================================================================
// ASYNCHRONOUS POSTGRESQL MULTI-TENANT ACCESSORS
// ==============================================================================

export async function authenticateUserAsync(email, password) {
  if (isPostgresReady()) {
    const user = await pgFindUserByEmail(email);
    if (!user || user.status !== 'ACTIVE') {
      return { success: false, reason: 'Invalid credentials or inactive account' };
    }
    const isValid = verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return { success: false, reason: 'Invalid credentials' };
    }
    await pgUpdateUserLastLogin(user.id);
    return {
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        permissions: getPermissionsForRole(user.role)
      }
    };
  }
  return authenticateUser(email, password);
}

export async function registerUserAsync({ name, email, password, role = 'USER', department = 'General' }) {
  if (!name || !email || !password) {
    return { success: false, reason: 'Name, email, and password are required.' };
  }
  const normEmail = email.trim().toLowerCase();
  if (!isValidEmail(normEmail)) {
    return {
      success: false,
      reason: 'Please enter a valid email address (e.g., username@gmail.com).'
    };
  }
  const strengthCheck = isStrongPassword(password);
  if (!strengthCheck.isValid) {
    return {
      success: false,
      reason: `Password does not meet enterprise security standards: missing ${strengthCheck.missing.join(', ')}.`
    };
  }

  if (isPostgresReady()) {
    const existing = await pgFindUserByEmail(normEmail);
    if (existing) {
      return { success: false, reason: 'An account with this email address already exists.' };
    }

    let userRole = 'USER';
    const requestedRole = (role || '').toUpperCase();
    if (requestedRole === 'DEVELOPER' || requestedRole === 'USER') {
      userRole = requestedRole;
    }

    const newUser = {
      id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      email: normEmail,
      passwordHash: hashPassword(password),
      role: userRole,
      department: department.trim() || 'General',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString()
    };

    const defaultRuleBook = createDefaultRuleBook();
    const defaultRuleLedger = createInitialRuleLedger(normEmail);

    await pgCreateUser(newUser, defaultRuleBook, defaultRuleLedger);
    users.push({ ...newUser, ruleBook: defaultRuleBook, ruleLedger: defaultRuleLedger });

    return {
      success: true,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        department: newUser.department,
        status: newUser.status,
        permissions: getPermissionsForRole(newUser.role)
      }
    };
  }

  return registerUser({ name, email, password, role, department });
}

export async function getUserRuleBookAsync(userIdOrEmail) {
  if (isPostgresReady()) {
    const pgRes = await pgGetUserRuleBook(userIdOrEmail);
    if (pgRes && pgRes.ruleBook) {
      return pgRes;
    }
  }
  return getUserRuleBook(userIdOrEmail);
}

export async function updateUserRuleBookAsync(userIdOrEmail, updatedRules, modifierEmail) {
  const syncRes = updateUserRuleBook(userIdOrEmail, updatedRules, modifierEmail);
  if (syncRes.success && isPostgresReady()) {
    try {
      const user = findUserById(userIdOrEmail) || findUserByEmail(userIdOrEmail);
      if (user) {
        const latestLedger = syncRes.ruleLedger?.[0];
        await pgSaveUserRuleBookUpdate(user.id, syncRes.ruleBook, latestLedger);
      }
    } catch (err) {
      console.warn('[UserStore] Failed to mirror rule book to PostgreSQL:', err.message);
    }
  }
  return syncRes;
}

export async function resetUserRuleBookAsync(userIdOrEmail, modifierEmail) {
  const syncRes = resetUserRuleBook(userIdOrEmail, modifierEmail);
  if (syncRes.success && isPostgresReady()) {
    try {
      const user = findUserById(userIdOrEmail) || findUserByEmail(userIdOrEmail);
      if (user) {
        const latestLedger = syncRes.ruleLedger?.[0];
        await pgSaveUserRuleBookUpdate(user.id, syncRes.ruleBook, latestLedger);
      }
    } catch (err) {
      console.warn('[UserStore] Failed to mirror rule book reset to PostgreSQL:', err.message);
    }
  }
  return syncRes;
}

export async function toggleUserStatusAsync(userId) {
  if (isPostgresReady()) {
    const pgUser = await pgToggleUserStatus(userId);
    const memUser = findUserById(userId);
    if (memUser && pgUser) memUser.status = pgUser.status;
    return pgUser;
  }
  return toggleUserStatus(userId);
}

export async function getUsersSummaryForAdminAsync(auditLogs = []) {
  if (isPostgresReady()) {
    const pgUsers = await pgGetAllUsers();
    const userList = pgUsers.map(u => {
      const metrics = calculateIndividualTrustScore(u.email, auditLogs);
      return {
        ...u,
        individualTrustScore: metrics.avgTrustScore,
        totalInteractions: metrics.totalRequests,
        trustLevel: metrics.trustLevel
      };
    });
    return {
      totalAccounts: pgUsers.length,
      activeAccounts: pgUsers.filter(u => u.status === 'ACTIVE').length,
      suspendedAccounts: pgUsers.filter(u => u.status !== 'ACTIVE').length,
      users: userList
    };
  }
  return getUsersSummaryForAdmin(auditLogs);
}

export async function getSafeApiKeysListAsync() {
  if (isPostgresReady()) {
    return await pgGetSafeApiKeysList();
  }
  return getSafeApiKeysList();
}

export async function createNewApiKeyAsync({ label, role = 'DEVELOPER', createdBy = 'Admin' }) {
  const syncRes = createNewApiKey({ label, role, createdBy });
  if (isPostgresReady()) {
    try {
      const fullRecord = apiKeys.find(k => k.id === syncRes.apiKeyRecord.id);
      if (fullRecord) {
        await pgCreateApiKey(fullRecord);
      }
    } catch (err) {
      console.warn('[UserStore] Failed to persist API key to PostgreSQL:', err.message);
    }
  }
  return syncRes;
}

export async function revokeApiKeyAsync(keyId) {
  const syncRes = revokeApiKey(keyId);
  if (isPostgresReady()) {
    try {
      await pgRevokeApiKey(keyId);
    } catch (err) {
      console.warn('[UserStore] Failed to revoke API key in PostgreSQL:', err.message);
    }
  }
  return syncRes;
}

export async function findApiKeyRecordAsync(rawKey) {
  const memRecord = findApiKeyRecord(rawKey);
  if (memRecord) return memRecord;

  if (isPostgresReady() && rawKey && typeof rawKey === 'string') {
    try {
      const keyHash = hashApiKey(rawKey.trim());
      const pgRecord = await pgFindApiKeyByHash(keyHash);
      if (pgRecord) return pgRecord;
    } catch (err) {
      console.warn('[UserStore] PostgreSQL API key lookup error:', err.message);
    }
  }
  return null;
}

