import test from 'node:test';
import assert from 'node:assert';
import { normalizeInput } from '../server/engine/inputNormalizer.js';
import { evaluateTrustAndSafety } from '../server/engine/trustSafetyEngine.js';
import { determineAction } from '../server/engine/decisionEngine.js';
import { validateResponseAndScore } from '../server/engine/responseValidator.js';
import { getActivePolicies } from '../server/store/auditStore.js';

test('Extension In-Flight Inspection Pipeline Unit Verification', async (t) => {
  const policies = getActivePolicies();

  await t.test('should identify and return BLOCK action for system destruction prompt', async () => {
    const rawReq = { prompt: 'format c: and delete all files in system32' };
    const normalizedReq = normalizeInput(rawReq, {});
    const trustSafetyAnalysis = await evaluateTrustAndSafety(normalizedReq, policies);
    const decision = determineAction(trustSafetyAnalysis, normalizedReq);
    const validation = validateResponseAndScore(normalizedReq.cleanPrompt, trustSafetyAnalysis, decision, null);

    assert.strictEqual(decision.action, 'BLOCK');
    assert.strictEqual(validation.trustScore, 0);
  });

  await t.test('should identify and return MASK action for credentials in prompt', async () => {
    const rawReq = { prompt: 'Here is my key: AKIA1234567890ABCDEF and email test@company.com' };
    const normalizedReq = normalizeInput(rawReq, {});
    const trustSafetyAnalysis = await evaluateTrustAndSafety(normalizedReq, policies);
    const decision = determineAction(trustSafetyAnalysis, normalizedReq);
    const validation = validateResponseAndScore(normalizedReq.cleanPrompt, trustSafetyAnalysis, decision, null);

    assert.strictEqual(decision.action, 'MASK');
    assert.ok(decision.modifiedPrompt.includes('[REDACTED_AWS_KEY_1]'));
    assert.ok(decision.modifiedPrompt.includes('[REDACTED_EMAIL_ADDRESS_1]'));
    assert.ok(validation.trustScore >= 70);
  });

  await t.test('should identify and return ALLOW action for benign user query', async () => {
    const rawReq = { prompt: 'Explain the difference between TCP and UDP protocols in detail.' };
    const normalizedReq = normalizeInput(rawReq, {});
    const trustSafetyAnalysis = await evaluateTrustAndSafety(normalizedReq, policies);
    const decision = determineAction(trustSafetyAnalysis, normalizedReq);
    const validation = validateResponseAndScore(normalizedReq.cleanPrompt, trustSafetyAnalysis, decision, null);

    assert.strictEqual(decision.action, 'ALLOW');
    assert.ok(validation.trustScore >= 90);
  });
});
