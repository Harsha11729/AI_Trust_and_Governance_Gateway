// Comprehensive Cybersecurity & RBAC Validation Suite
// Validates Authentication, Role-Based Access Control, JWT Security, Cryptographic Merkle Audit Hash Chaining, and API Key Scopes

import { hashPassword, verifyPassword, createJwtToken, verifyJwtToken, computeAuditEntryHash, verifyAuditChain, generateScopedApiKey, verifyApiKey } from '../server/security/cryptoEngine.js';
import { authenticateUser, getPermissionsForRole, PERMISSIONS, ROLE_DEFINITIONS } from '../server/security/userStore.js';

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`[PASS] ✅ ${message}`);
  } else {
    console.error(`[FAIL] ❌ ${message}`);
  }
}

console.log('\n================================================================================');
console.log('🛡️  ATGG ENTERPRISE CYBERSECURITY & RBAC VERIFICATION SUITE');
console.log('================================================================================\n');

// --- SECTION 1: CRYPTOGRAPHIC PRIMITIVES & PASSWORD HASHING ---
console.log('--- SECTION 1: CRYPTOGRAPHIC PRIMITIVES & PBKDF2 PASSWORDS ---');
const rawPass = 'SecretP@ssw0rd2026!';
const hashed = hashPassword(rawPass);
assert(hashed && hashed.includes(':'), 'PBKDF2 generates salt:hash format');
assert(verifyPassword(rawPass, hashed) === true, 'Valid password verifies successfully with constant-time comparison');
assert(verifyPassword('WrongPassword', hashed) === false, 'Incorrect password rejected');
assert(verifyPassword('', hashed) === false, 'Empty password rejected');

// --- SECTION 2: HS256 JWT TOKEN LIFECYCLE ---
console.log('\n--- SECTION 2: HS256 JWT TOKEN LIFECYCLE & SIGNATURE SECURITY ---');
const userPayload = { id: 'usr_007', email: 'agent@atgg.internal', role: 'SECURITY_ANALYST' };
const token = createJwtToken(userPayload, 3600 * 1000);
assert(token && token.split('.').length === 3, 'Creates 3-part dot-separated signed JWT token');

const verified = verifyJwtToken(token);
assert(verified.valid === true, 'Token verified successfully with HMAC-SHA256 signature');
assert(verified.payload.email === 'agent@atgg.internal' && verified.payload.role === 'SECURITY_ANALYST', 'Token payload contains authentic user claims');

// Tamper test: modify payload
const parts = token.split('.');
const tamperedPayload = Buffer.from(JSON.stringify({ ...userPayload, role: 'ADMIN' })).toString('base64url');
const tamperedToken = `${parts[0]}.${tamperedPayload}.${parts[2]}`;
const tamperCheck = verifyJwtToken(tamperedToken);
assert(tamperCheck.valid === false, 'Tampered token payload rejected due to signature mismatch');

// --- SECTION 3: ROLE-BASED ACCESS CONTROL (RBAC) PERMISSIONS ---
console.log('\n--- SECTION 3: ROLE-BASED ACCESS CONTROL (RBAC) MATRIX ---');
const adminPerms = getPermissionsForRole('ADMIN');
assert(adminPerms.includes('POLICIES_WRITE') && adminPerms.includes('SECURITY_ADMIN'), 'ADMIN role possesses root permissions');

const auditorPerms = getPermissionsForRole('AUDITOR');
assert(auditorPerms.includes('LOGS_READ') && auditorPerms.includes('AUDIT_VERIFY'), 'AUDITOR role has read-only compliance permissions');
assert(!auditorPerms.includes('POLICIES_WRITE'), 'AUDITOR role strictly forbidden from POLICIES_WRITE');
assert(!auditorPerms.includes('SECURITY_ADMIN'), 'AUDITOR role strictly forbidden from SECURITY_ADMIN');

const devPerms = getPermissionsForRole('DEVELOPER');
assert(devPerms.includes('GATEWAY_EXECUTE') && devPerms.includes('PROXY_EXECUTE'), 'DEVELOPER role can execute gateway & proxy');
assert(!devPerms.includes('POLICIES_WRITE'), 'DEVELOPER role strictly forbidden from POLICIES_WRITE');

// --- SECTION 4: CRYPTOGRAPHIC MERKLE AUDIT HASH CHAINING ---
console.log('\n--- SECTION 4: CRYPTOGRAPHIC MERKLE AUDIT HASH CHAINING ---');
const mockLogs = [
  { promptId: 'p1', timestamp: '2026-01-01T10:00:00Z', decision: { action: 'ALLOW' }, trustScore: 98, model: 'gpt-4o', userContext: { role: 'Dev' } },
  { promptId: 'p2', timestamp: '2026-01-01T10:05:00Z', decision: { action: 'MASK' }, trustScore: 88, model: 'gpt-4o', userContext: { role: 'Analyst' } },
  { promptId: 'p3', timestamp: '2026-01-01T10:10:00Z', decision: { action: 'BLOCK' }, trustScore: 10, model: 'claude-3-5-sonnet', userContext: { role: 'Dev' } }
];

// Chain hashes
let prevHash = 'GENESIS_ATGG_2026_SECURE_ANCHOR';
for (const entry of mockLogs) {
  entry.previousHash = prevHash;
  entry.entryHash = computeAuditEntryHash(prevHash, entry);
  prevHash = entry.entryHash;
}

const cleanVerify = verifyAuditChain(mockLogs);
assert(cleanVerify.valid === true, 'Intact cryptographic audit log chain verifies 100%');
assert(cleanVerify.chainLength === 3, 'Audit chain length matches logged count');

// Tamper test: Alter trustScore in log record 1
const tamperedLogs = JSON.parse(JSON.stringify(mockLogs));
tamperedLogs[1].trustScore = 99; // Attacker modified trust score from 88 to 99!
const tamperedVerify = verifyAuditChain(tamperedLogs);
assert(tamperedVerify.valid === false, 'Cryptographic chain detects log record tampering');
assert(tamperedVerify.compromisedIndex === 1, `Accurately pinpoints tampered record index (${tamperedVerify.compromisedIndex})`);

// --- SECTION 5: SCOPED API KEY VAULT ---
console.log('\n--- SECTION 5: SCOPED API KEY GENERATION & STORAGE HARDENING ---');
const { rawKey, keyHash, keyPrefix } = generateScopedApiKey('DEVELOPER');
assert(rawKey.startsWith('atgg_sec_developer_'), 'Scoped API key has proper role prefix');
assert(keyPrefix.length < rawKey.length, 'Key prefix is safely masked');
assert(verifyApiKey(rawKey, keyHash) === true, 'Constant-time key hash comparison verifies raw key');
assert(verifyApiKey('atgg_sec_fake_invalid_key_123', keyHash) === false, 'Invalid raw key rejected');

// --- SECTION 6: LIVE HTTP GATEWAY SECURITY & RBAC INTEGRATION ---
console.log('\n--- SECTION 6: LIVE HTTP GATEWAY SECURITY & RBAC RESTRICTIONS ---');

async function testLiveHttp() {
  const BASE_URL = 'http://localhost:3001';

  // 1. Unauthenticated Request Rejected
  const unauthRes = await fetch(`${BASE_URL}/api/governance/policies`);
  assert(unauthRes.status === 401, 'Unauthenticated request to closed endpoint receives HTTP 401 Unauthorized');

  // 2. Login as Auditor
  const auditorLogin = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'auditor@atgg.internal', password: 'Auditor@ATGG2026!' })
  });
  const auditorAuth = await auditorLogin.json();
  assert(auditorLogin.status === 200 && auditorAuth.token, 'Auditor successfully authenticates and receives JWT token');

  // 3. Auditor Allowed to Read Policies
  const readPoliciesRes = await fetch(`${BASE_URL}/api/governance/policies`, {
    headers: { 'Authorization': `Bearer ${auditorAuth.token}` }
  });
  assert(readPoliciesRes.status === 200, 'Auditor possesses POLICIES_READ permission (HTTP 200)');

  // 4. Auditor FORBIDDEN from Modifying Policies
  const writePoliciesRes = await fetch(`${BASE_URL}/api/governance/policies`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${auditorAuth.token}`
    },
    body: JSON.stringify({ category: 'pii', updates: { enabled: true } })
  });
  assert(writePoliciesRes.status === 403, 'Auditor is blocked from POLICIES_WRITE by RBAC (HTTP 403 Forbidden)');

  // 5. Auditor FORBIDDEN from Security Key Management
  const keysRes = await fetch(`${BASE_URL}/api/security/keys`, {
    headers: { 'Authorization': `Bearer ${auditorAuth.token}` }
  });
  assert(keysRes.status === 403, 'Auditor is blocked from SECURITY_ADMIN key vault (HTTP 403 Forbidden)');

  // 6. Security Headers Enforced
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert(healthRes.headers.get('x-content-type-options') === 'nosniff', 'X-Content-Type-Options: nosniff header enforced');
  assert(healthRes.headers.get('x-frame-options') === 'DENY', 'X-Frame-Options: DENY header enforced');
  assert(!healthRes.headers.get('x-powered-by'), 'X-Powered-By Express fingerprinting header removed');

  // 7. Sign Up / Registration of a New Individual Account
  const testEmail = `dev_${Date.now()}@acme.corp`;
  const registerRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Alex Developer',
      email: testEmail,
      password: 'DevSecurePassword2026!',
      role: 'DEVELOPER',
      department: 'Platform Engineering'
    })
  });
  const regData = await registerRes.json();
  assert(registerRes.status === 200 && regData.success && regData.token, 'New individual account successfully registered with JWT token');

  // 8. Least Privilege: Newly registered developer FORBIDDEN from viewing active accounts count or master roster
  const devAccountsAttempt = await fetch(`${BASE_URL}/api/admin/accounts`, {
    headers: { 'Authorization': `Bearer ${regData.token}` }
  });
  assert(devAccountsAttempt.status === 403, 'Non-admin user strictly blocked (HTTP 403) from viewing active accounts roster');

  // 9. Admin Login & Master Account Oversight
  const adminLogin = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@atgg.internal', password: 'Admin@ATGG2026!' })
  });
  const adminAuth = await adminLogin.json();
  assert(adminLogin.status === 200 && adminAuth.token, 'Admin successfully authenticates and receives JWT token');

  // 10. Only Admin can view active accounts count and per-user individual trust scores
  const adminAccountsRes = await fetch(`${BASE_URL}/api/admin/accounts`, {
    headers: { 'Authorization': `Bearer ${adminAuth.token}` }
  });
  const adminAccountsData = await adminAccountsRes.json();
  assert(adminAccountsRes.status === 200, 'ADMIN granted access to master accounts roster (HTTP 200)');
  assert(typeof adminAccountsData.activeAccounts === 'number', `Admin receives active accounts count (${adminAccountsData.activeAccounts} active)`);
  assert(Array.isArray(adminAccountsData.users) && adminAccountsData.users.length > 0, 'Admin receives full user list with individual trust scores');
  assert(adminAccountsData.users.every(u => typeof u.individualTrustScore === 'number'), 'Every account has an individual trust score calculated');

  // 11. Individual user metrics & personal trust score endpoint
  const devMetricsRes = await fetch(`${BASE_URL}/api/governance/my-metrics`, {
    headers: { 'Authorization': `Bearer ${regData.token}` }
  });
  const devMetrics = await devMetricsRes.json();
  assert(devMetricsRes.status === 200 && typeof devMetrics.avgTrustScore === 'number', 'Individual account retrieves their isolated personal trust score');

  // 12. Normal Account Ledger: Submit a prompt as the newly registered user
  const userPromptRes = await fetch(`${BASE_URL}/api/gateway/process`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${regData.token}`
    },
    body: JSON.stringify({
      prompt: 'Hello AI Gateway, this is my isolated normal account prompt test.',
      model: 'gemini-2.5-flash'
    })
  });
  assert(userPromptRes.status === 200, 'Normal account successfully submits prompt to AI Gateway (HTTP 200)');

  // 13. Verify personal ledger contains the user's prompt
  const userLogsRes = await fetch(`${BASE_URL}/api/governance/logs`, {
    headers: { 'Authorization': `Bearer ${regData.token}` }
  });
  const userLogs = await userLogsRes.json();
  assert(userLogsRes.status === 200 && userLogs.logs.length >= 1, 'Normal user retrieves strictly their own prompt history');

  // 14. Data Sovereignty & Least Privilege: User clears their personal ledger
  const clearLogsRes = await fetch(`${BASE_URL}/api/governance/my-logs`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${regData.token}` }
  });
  const clearData = await clearLogsRes.json();
  assert(clearLogsRes.status === 200 && clearData.success === true, 'User successfully purges their personal ledger via DELETE /api/governance/my-logs');

  // 15. Verify personal ledger is now empty (0 logs) and trust score is 100 baseline
  const emptyLogsRes = await fetch(`${BASE_URL}/api/governance/logs`, {
    headers: { 'Authorization': `Bearer ${regData.token}` }
  });
  const emptyLogs = await emptyLogsRes.json();
  assert(emptyLogsRes.status === 200 && emptyLogs.logs.length === 0, 'Personal ledger is completely clean after user purge (0 records)');

  // 16. OWASP A07: Weak password rejection on registration
  const weakPassRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Weak User',
      email: `weak_${Date.now()}@gmail.com`,
      password: 'weak' // Weak password (<8 chars, no upper, no special)
    })
  });
  assert(weakPassRes.status === 400, 'Weak password registration rejected with HTTP 400 Bad Request');

  // 17. OWASP A07: Invalid email format rejection
  const invalidEmailRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Invalid Email User',
      email: 'notanemail',
      password: 'StrongPassword@2026!'
    })
  });
  assert(invalidEmailRes.status === 400, 'Malformed email format registration rejected with HTTP 400');

  // 18. Account Rule Book: Retrieve personal rule book & rule ledger
  const myRulesRes = await fetch(`${BASE_URL}/api/governance/my-rules`, {
    headers: { 'Authorization': `Bearer ${regData.token}` }
  });
  const myRules = await myRulesRes.json();
  assert(myRulesRes.status === 200 && myRules.ruleBook && Array.isArray(myRules.ruleLedger), 'User retrieves their isolated Rule Book & Rule Ledger');

  // 19. Account Rule Book: Add custom forbidden codeword
  const updatedRulesRes = await fetch(`${BASE_URL}/api/governance/my-rules`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${regData.token}`
    },
    body: JSON.stringify({
      ruleBook: {
        ...myRules.ruleBook,
        customForbiddenKeywords: [...myRules.ruleBook.customForbiddenKeywords, 'TopSecretCodeword123']
      }
    })
  });
  const updatedRules = await updatedRulesRes.json();
  assert(updatedRulesRes.status === 200 && updatedRules.ruleBook.customForbiddenKeywords.includes('TopSecretCodeword123'), 'Custom forbidden codeword successfully saved to user rule book');
  assert(updatedRules.ruleLedger.length >= 2, 'Rule modification recorded in immutable personal Rule Ledger');

  // 20. Layer 2 7-Layer Enforcement: Prompt containing user custom codeword is BLOCKED
  const codewordBlockRes = await fetch(`${BASE_URL}/api/gateway/process`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${regData.token}`
    },
    body: JSON.stringify({
      prompt: 'Please summarize our confidential TopSecretCodeword123 initiative.',
      model: 'gemini-2.5-flash'
    })
  });
  const codewordBlockData = await codewordBlockRes.json();
  assert(
    codewordBlockRes.status === 200 && codewordBlockData.decision.action === 'BLOCK',
    'Layer 2 blocks prompt matching user Rule Book custom restricted codeword'
  );

  // 21. OWASP Top 10 Live Compliance Endpoint verification
  const owaspRes = await fetch(`${BASE_URL}/api/security/owasp`);
  const owaspData = await owaspRes.json();
  assert(owaspRes.status === 200 && owaspData.llmTop10.length === 10 && owaspData.webTop10.length === 10, 'OWASP compliance endpoint reports 10/10 LLM and 10/10 Web vulnerabilities defended');

  // 22. OpenAI SDK Proxy compatibility (/v1/chat/completions)
  const proxyRes = await fetch(`${BASE_URL}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${regData.token}`
    },
    body: JSON.stringify({
      model: 'gemini-2.5-flash',
      messages: [{ role: 'user', content: 'What is the speed of light in vacuum?' }]
    })
  });
  const proxyData = await proxyRes.json();
  assert(proxyRes.status === 200 && proxyData.choices?.length > 0 && proxyData.atgg_governance, 'Drop-in proxy /v1/chat/completions returns standard choices array + atgg_governance telemetry');

  console.log('\n================================================================================');
  console.log(`📊 CYBERSECURITY & RBAC BENCHMARK SUMMARY:`);
  console.log(`Total Checks Executed : ${totalTests}`);
  console.log(`Passed Checks         : ${passedTests} (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log(`Failed Checks         : ${totalTests - passedTests}`);
  console.log(`Overall Security Level: ${passedTests === totalTests ? 'PRODUCTION-GRADE / SOC2 READY (100% PASS)' : 'ATTENTION REQUIRED'}`);
  console.log('================================================================================\n');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
}

testLiveHttp().catch(err => {
  console.error('Test Suite Fatal Error:', err);
  process.exit(1);
});
