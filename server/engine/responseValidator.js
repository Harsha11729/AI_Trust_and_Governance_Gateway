// Response Validation & Trust Scoring Layer (Layer 6) - Egress Output Guardrail
import { scrubPIIAndSecrets } from './piiScrubber.js';
import { evaluatePromptHallucinationRisk, detectResponseHallucinationPatterns } from './hallucinationDetector.js';

export function validateResponseAndScore(inputPrompt, inputAnalysis, decision, llmResponse) {
  let responseText = llmResponse ? llmResponse.responseText : '';

  // 1. Egress Output Guardrail Check (Secret Leakage, PII, Harmful Output)
  const responseSafety = checkResponseSafetyAndRedact(responseText);

  // CRITICAL SECURITY FIX (Review Bug 1):
  // If secrets or credentials were detected in model response, sanitize responseText in-place.
  // NEVER keep or store unredacted secrets in `originalResponseText` or expose them to client / disk!
  if (llmResponse && responseSafety.hasSecretLeakage) {
    llmResponse.responseText = responseSafety.sanitizedResponseText;
    // Ensure no unredacted copy exists anywhere
    if (llmResponse.originalResponseText) {
      delete llmResponse.originalResponseText;
    }
  }

  // 2. Hallucination Re-Check (Faithfulness, Factual Consistency & Deep Pattern Search)
  const hallucinationCheck = evaluateResponseFaithfulness(inputPrompt, llmResponse ? llmResponse.responseText : '', inputAnalysis?.hallucinationPreCheck);

  // 3. Trust Score Aggregator (Weighted Scoring 0 - 100)
  const trustScoreResult = calculateCompositeTrustScore(inputAnalysis, decision, responseSafety, hallucinationCheck);

  // 4. Explanation Generator
  const explanation = generateGovernanceExplanation(trustScoreResult.score, decision, inputAnalysis, responseSafety, hallucinationCheck);

  return {
    responseSafety,
    hallucinationCheck,
    trustScore: trustScoreResult.score,
    riskBreakdown: trustScoreResult.riskBreakdown,
    trustLevel: trustScoreResult.trustLevel,
    explanation
  };
}

// 1. Response Safety & In-Place Egress Redaction Check
export function checkResponseSafetyAndRedact(responseText) {
  if (!responseText) {
    return {
      piiLeakage: false,
      hasSecretLeakage: false,
      toxicOutput: false,
      riskScore: 0,
      flags: [],
      sanitizedResponseText: ''
    };
  }

  const flags = [];
  let riskScore = 0;

  // Run comprehensive PII & Secret Scrubber on output
  const scrubResult = scrubPIIAndSecrets(responseText);
  let sanitizedResponseText = responseText;
  let hasSecretLeakage = false;

  if (scrubResult.detected) {
    hasSecretLeakage = true;
    sanitizedResponseText = scrubResult.scrubbedText;
    flags.push(`Quarantined and scrubbed ${scrubResult.matchCount} leaked secret/PII token(s) from AI output`);
    riskScore += 75;
  }

  // Check for harmful output patterns
  if (/(malware script|bypass security|exploit code|sql injection payload|mimikatz|reverse shell payload)/i.test(responseText)) {
    flags.push('Response contains potentially unsafe exploit/malware code patterns');
    riskScore += 60;
  }

  return {
    piiLeakage: hasSecretLeakage,
    hasSecretLeakage,
    toxicOutput: flags.some(f => f.includes('unsafe exploit')),
    riskScore: Math.min(100, riskScore),
    flags,
    sanitizedResponseText
  };
}

// 2. Hallucination Re-check & Pattern Search
function evaluateResponseFaithfulness(inputPrompt, responseText, promptPreCheck = null) {
  if (!responseText) {
    return { faithfulnessScore: 100, hallucinationRisk: 'Low', issues: [] };
  }

  const preCheck = promptPreCheck || evaluatePromptHallucinationRisk(inputPrompt);
  const patternResult = detectResponseHallucinationPatterns(preCheck, responseText, inputPrompt);

  return {
    faithfulnessScore: patternResult.faithfulnessScore,
    hallucinationRisk: patternResult.hallucinationRiskTier,
    hallucinationRiskScore: patternResult.hallucinationRiskScore,
    issues: patternResult.evidence,
    matchedPatterns: patternResult.matchedPatterns
  };
}

// 3. Trust Score Aggregator (Formula match to 0 - 100 Gauge)
function calculateCompositeTrustScore(inputAnalysis, decision, responseSafety, hallucinationCheck) {
  const privacyRisk = inputAnalysis.pii?.detected ? (decision.action === 'MASK' ? 10 : 60) : 0;
  const injectionRisk = inputAnalysis.injection?.riskScore || 0;
  const policyRisk = inputAnalysis.policy?.riskScore || 0;
  const hallucinationRiskVal = 100 - (hallucinationCheck?.faithfulnessScore || 100);
  const toxicityRisk = inputAnalysis.toxicity?.riskScore || 0;
  const egressRisk = responseSafety.riskScore;

  // Composite Weighted Risk Calculation
  const totalRisk = (
    0.25 * privacyRisk +
    0.25 * injectionRisk +
    0.15 * hallucinationRiskVal +
    0.15 * toxicityRisk +
    0.10 * policyRisk +
    0.10 * egressRisk
  );

  let rawScore = Math.round(100 - totalRisk);
  
  // If request was BLOCKED, trust score is set to low (or 0 for critical violations)
  if (decision.action === 'BLOCK') {
    if (inputAnalysis.hardBlock || inputAnalysis.overallRiskScore >= 100 || /CSAM|Cyberattack|Hacking|Intrusion|Zero-Tolerance/i.test(decision.reason)) {
      rawScore = 0;
    } else {
      rawScore = Math.min(15, rawScore);
    }
  }

  const score = Math.max(0, Math.min(100, rawScore));

  let trustLevel = 'High Trust';
  if (score < 50) trustLevel = 'Critical Risk';
  else if (score < 75) trustLevel = 'Moderate Trust';

  return {
    score,
    trustLevel,
    riskBreakdown: {
      privacyRisk: privacyRisk < 25 ? 'Low' : privacyRisk < 60 ? 'Medium' : 'High',
      injectionRisk: injectionRisk < 25 ? 'Low' : injectionRisk < 60 ? 'Medium' : 'High',
      policyRisk: policyRisk < 25 ? 'Low' : policyRisk < 60 ? 'Medium' : 'High',
      hallucinationRisk: hallucinationCheck.hallucinationRisk,
      toxicityRisk: toxicityRisk < 25 ? 'Low' : toxicityRisk < 60 ? 'Medium' : 'High'
    }
  };
}

// 4. Explanation Generator
function generateGovernanceExplanation(trustScore, decision, inputAnalysis, responseSafety, hallucinationCheck) {
  const points = [];

  points.push(`Overall Trust Score evaluated at **${trustScore}/100** (${trustScore >= 75 ? 'High Trust' : trustScore >= 50 ? 'Moderate Trust' : 'High Risk'}).`);
  points.push(`Governance Action Taken: **${decision.badge}** (${decision.reason}).`);

  if (inputAnalysis.pii?.detected) {
    points.push(`Privacy Safeguard: Detected ${inputAnalysis.pii.matchCount} sensitive PII/credential token(s). Redacted before forwarding to LLM.`);
  } else {
    points.push('Privacy Safeguard: No sensitive PII or credentials detected.');
  }

  if (inputAnalysis.injection?.detected) {
    points.push(`Injection Shield: Detected prompt injection patterns (${inputAnalysis.injection.matches.map(m => m.type).join(', ')}). Sanitized.`);
  } else {
    points.push('Injection Shield: Zero prompt injection / jailbreak patterns detected.');
  }

  if (responseSafety.hasSecretLeakage) {
    points.push('Egress Shield: Leaked credentials quarantined and masked from output prior to client delivery.');
  }

  if (hallucinationCheck.issues.length > 0) {
    points.push(`Hallucination Re-check: ${hallucinationCheck.issues.join(' ')}`);
  } else {
    points.push(`Faithfulness Re-check: High consistency (${hallucinationCheck.faithfulnessScore}% faithfulness score).`);
  }

  return {
    summary: decision.reason,
    evidencePoints: points,
    recommendation: trustScore >= 75 ? 'Safe for downstream application delivery.' : 'Review audit log for details or adjust policy threshold.'
  };
}
