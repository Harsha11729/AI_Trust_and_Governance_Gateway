// Enterprise Cryptographic Security Engine
// PBKDF2 Password Hashing, HS256 JWT Token Generation/Verification, and Cryptographic Hash Chaining
import crypto from 'crypto';

// Secret key for HMAC-SHA256 JWT signing
const JWT_SECRET = process.env.ATGG_JWT_SECRET || 'atgg_super_secure_enterprise_hmac_secret_2026_!@#$';

/**
 * Hash a plaintext password with PBKDF2 and a cryptographically secure random salt
 * @param {string} password 
 * @returns {string} salt:hash
 */
export function hashPassword(password) {
  if (!password || typeof password !== 'string') {
    throw new Error('Invalid password provided for hashing');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Verify a candidate password against a stored salt:hash string using constant-time comparison
 * @param {string} password 
 * @param {string} storedCombined 
 * @returns {boolean}
 */
export function verifyPassword(password, storedCombined) {
  if (!password || !storedCombined || !storedCombined.includes(':')) {
    return false;
  }
  const [salt, originalHash] = storedCombined.split(':');
  const candidateHash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');

  const bufOriginal = Buffer.from(originalHash, 'hex');
  const bufCandidate = Buffer.from(candidateHash, 'hex');

  if (bufOriginal.length !== bufCandidate.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufOriginal, bufCandidate);
}

/**
 * Helper to encode an object to base64url string
 */
function base64urlEncode(obj) {
  const json = typeof obj === 'string' ? obj : JSON.stringify(obj);
  return Buffer.from(json).toString('base64url');
}

/**
 * Helper to decode a base64url string to JSON
 */
function base64urlDecode(str) {
  try {
    const json = Buffer.from(str, 'base64url').toString('utf8');
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * Generate a cryptographically signed JWT token (HS256)
 * @param {object} payload 
 * @param {number} expiresInMs (default 24 hours)
 * @returns {string} jwtToken
 */
export function createJwtToken(payload, expiresInMs = 24 * 60 * 60 * 1000) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const iat = Math.floor(Date.now() / 1000);
  const exp = Math.floor((Date.now() + expiresInMs) / 1000);

  const fullPayload = { ...payload, iat, exp };

  const headerB64 = base64urlEncode(header);
  const payloadB64 = base64urlEncode(fullPayload);
  const dataToSign = `${headerB64}.${payloadB64}`;

  const signature = crypto.createHmac('sha256', JWT_SECRET).update(dataToSign).digest('base64url');
  return `${dataToSign}.${signature}`;
}

/**
 * Verify a signed JWT token
 * @param {string} token 
 * @returns {{ valid: boolean, payload?: object, error?: string }}
 */
export function verifyJwtToken(token) {
  if (!token || typeof token !== 'string') {
    return { valid: false, error: 'Token missing' };
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return { valid: false, error: 'Malformed token structure' };
  }

  const [headerB64, payloadB64, signature] = parts;
  const dataToSign = `${headerB64}.${payloadB64}`;

  const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(dataToSign).digest('base64url');

  const bufExpected = Buffer.from(expectedSig);
  const bufReceived = Buffer.from(signature);

  if (bufExpected.length !== bufReceived.length || !crypto.timingSafeEqual(bufExpected, bufReceived)) {
    return { valid: false, error: 'Invalid cryptographic signature' };
  }

  const payload = base64urlDecode(payloadB64);
  if (!payload) {
    return { valid: false, error: 'Invalid token payload JSON' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < nowSec) {
    return { valid: false, error: 'Token has expired' };
  }

  return { valid: true, payload };
}

/**
 * Compute SHA-256 hash of an API key for safe storage and verification
 * @param {string} apiKey 
 * @returns {string} sha256Hex
 */
export function hashApiKey(apiKey) {
  return crypto.createHash('sha256').update(apiKey.trim()).digest('hex');
}

/**
 * Generate a new cryptographically secure scoped API key
 * @param {string} role 
 * @returns {{ rawKey: string, keyHash: string, keyPrefix: string }}
 */
export function generateScopedApiKey(role = 'DEVELOPER') {
  const roleSlug = role.toLowerCase().replace(/[^a-z0-9]/g, '');
  const entropy = crypto.randomBytes(24).toString('hex');
  const rawKey = `atgg_sec_${roleSlug}_${entropy}`;
  const keyHash = hashApiKey(rawKey);
  const keyPrefix = `atgg_sec_${roleSlug}_${entropy.substring(0, 6)}...`;
  return { rawKey, keyHash, keyPrefix };
}

/**
 * Constant-time API Key hash verification
 * @param {string} rawKey 
 * @param {string} storedHash 
 * @returns {boolean}
 */
export function verifyApiKey(rawKey, storedHash) {
  if (!rawKey || !storedHash) return false;
  const candidateHash = hashApiKey(rawKey);
  const bufCandidate = Buffer.from(candidateHash, 'hex');
  const bufStored = Buffer.from(storedHash, 'hex');
  if (bufCandidate.length !== bufStored.length) return false;
  return crypto.timingSafeEqual(bufCandidate, bufStored);
}

/**
 * Cryptographic Audit Hash Chaining (Merkle/Blockchain-style tamper evidence)
 * Computes canonical SHA-256 hash linking the previous record to the current record.
 * @param {string} previousHash 
 * @param {object} entry 
 * @returns {string} sha256Hex
 */
export function computeAuditEntryHash(previousHash, entry) {
  const prev = previousHash || 'GENESIS_ATGG_2026_SECURE_ANCHOR';
  const canonical = [
    prev,
    entry.promptId || 'no_id',
    entry.timestamp || 'no_ts',
    entry.decision?.action || 'ALLOW',
    entry.trustScore ?? 0,
    entry.model || 'model',
    entry.userContext?.role || 'user'
  ].join('|');

  return crypto.createHash('sha256').update(canonical).digest('hex');
}

/**
 * Verify complete cryptographic hash chain across an array of audit logs
 * Traverses from genesis to latest and detects any altered records or deletions.
 * @param {Array<object>} logs 
 * @returns {{ valid: boolean, chainLength: number, latestHash: string, compromisedIndex: number, reason?: string }}
 */
export function verifyAuditChain(logs = []) {
  if (!Array.isArray(logs) || logs.length === 0) {
    return { valid: true, chainLength: 0, latestHash: 'GENESIS_ATGG_2026_SECURE_ANCHOR', compromisedIndex: -1 };
  }

  // Work with chronologically sorted copy (oldest first)
  const sorted = [...logs].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  let expectedPrevHash = 'GENESIS_ATGG_2026_SECURE_ANCHOR';

  for (let i = 0; i < sorted.length; i++) {
    const entry = sorted[i];

    // If entry doesn't have an entryHash yet (e.g. legacy entry before hash chaining),
    // calculate what it should be and anchor forward
    const actualEntryHash = entry.entryHash;
    const computedHash = computeAuditEntryHash(expectedPrevHash, entry);

    if (actualEntryHash && actualEntryHash !== computedHash) {
      return {
        valid: false,
        chainLength: sorted.length,
        compromisedIndex: i,
        compromisedPromptId: entry.promptId,
        latestHash: actualEntryHash,
        reason: `Cryptographic mismatch at log index ${i} (Prompt ID: ${entry.promptId}). Expected hash ${computedHash}, got ${actualEntryHash}. Log file was manually modified or corrupted!`
      };
    }

    expectedPrevHash = actualEntryHash || computedHash;
  }

  return {
    valid: true,
    chainLength: sorted.length,
    latestHash: expectedPrevHash,
    compromisedIndex: -1,
    verifiedAt: new Date().toISOString()
  };
}

// ---------------- Data Encryption at Rest (AES-256-GCM) ----------------
const STORAGE_SECRET = process.env.ATGG_STORAGE_SECRET || process.env.ATGG_JWT_SECRET || 'atgg_storage_encryption_secret_2026_aes256gcm!';

/**
 * Derive a 256-bit (32 byte) key for AES-256-GCM using PBKDF2
 */
function getStorageKey(secret = STORAGE_SECRET) {
  return crypto.pbkdf2Sync(secret, 'atgg_storage_salt_2026', 10000, 32, 'sha256');
}

/**
 * Encrypt arbitrary string or JSON object at rest using AES-256-GCM authenticated encryption
 * Returns an envelope string: enc:v1:<ivHex>:<tagHex>:<cipherHex>
 * @param {string|object} data 
 * @param {string} [secret]
 * @returns {string} encryptedEnvelope
 */
export function encryptAtRest(data, secret = STORAGE_SECRET) {
  if (data === null || data === undefined) return '';
  const plaintext = typeof data === 'object' ? JSON.stringify(data) : String(data);
  const key = getStorageKey(secret);
  const iv = crypto.randomBytes(12); // 96-bit standard IV for GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag().toString('hex');

  return `enc:v1:${iv.toString('hex')}:${tag}:${encrypted}`;
}

/**
 * Decrypt an AES-256-GCM storage envelope at rest
 * Gracefully handles unencrypted strings/JSON for smooth backward compatibility
 * @param {string} envelope 
 * @param {string} [secret]
 * @returns {any} decryptedData
 */
export function decryptAtRest(envelope, secret = STORAGE_SECRET) {
  if (!envelope || typeof envelope !== 'string') return envelope;

  const trimmed = envelope.trim();
  // If not encrypted envelope format, return raw content or parsed JSON
  if (!trimmed.startsWith('enc:v1:')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed;
    }
  }

  const parts = trimmed.split(':');
  if (parts.length !== 5) {
    throw new Error('Invalid AES-256-GCM storage envelope structure');
  }

  const [, , ivHex, tagHex, cipherHex] = parts;
  const key = getStorageKey(secret);
  const iv = Buffer.from(ivHex, 'hex');
  const tag = Buffer.from(tagHex, 'hex');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);

  let decrypted = decipher.update(cipherHex, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  try {
    return JSON.parse(decrypted);
  } catch {
    return decrypted;
  }
}

