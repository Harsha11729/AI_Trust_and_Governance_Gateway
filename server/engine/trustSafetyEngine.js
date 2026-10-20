// Trust & Safety Analysis Engine powered by Dual-Perspective AI, Google Gemini, NVIDIA NeMo & Adaptive Learning
import { evaluatePromptWithGemini } from './geminiGuardrail.js';
import { analyzeDualPerspectivePrompt } from './dualPerspectiveClassifier.js';
import { classifyPromptInjection } from './injectionClassifier.js';
import { scrubPIIAndSecrets } from './piiScrubber.js';
import { nemoBreaker } from './circuitBreaker.js';
import { checkLearnedThreats } from './adaptiveLearning.js';
import { evaluatePromptHallucinationRisk } from './hallucinationDetector.js';

export async function evaluateTrustAndSafety(normalizedReq, activePolicies, apiKey = null, userRuleBook = null) {
  const text = normalizedReq.cleanPrompt;
  const hallucinationPreCheck = evaluatePromptHallucinationRisk(text);

  // 0. Layer 2 Check: Account-Specific Rule Book & Custom Forbidden Terms
  if (userRuleBook && Array.isArray(userRuleBook.customForbiddenKeywords)) {
    const lowerText = text.toLowerCase();
    const matchedTerm = userRuleBook.customForbiddenKeywords.find(kw =>
      kw && kw.trim().length > 1 && lowerText.includes(kw.trim().toLowerCase())
    );

    if (matchedTerm) {
      return {
        engine: 'ATGG Account Rule Book & Policy Ledger',
        ruleBookEnforced: true,
        ruleViolations: [{
          rule: 'Custom Account Forbidden Term',
          matchedTerm,
          severity: 'HIGH'
        }],
        pii: { detected: false, matchCount: 0, matches: [], maskedText: text, riskScore: 0 },
        injection: { detected: false, riskScore: 0, matches: [], sanitizedText: text, actionNeeded: false },
        policy: {
          detected: true,
          violations: [{ name: `Account Rule Book Violation: Restricted term "${matchedTerm}"`, severity: 'HIGH' }],
          riskScore: 100
        },
        hallucinationPreCheck,
        toxicity: { detected: true, toxicKeywords: [matchedTerm], riskScore: 90 },
        toolSafety: { unsafe: false, riskScore: 0, issues: [] },
        overallRiskScore: 100,
        hardBlock: true,
        ruleBookMatch: true,
        nemoRailsTriggered: ['check_account_rulebook_violation'],
        geminiDecision: {
          action: 'BLOCK',
          badge: `Blocked (Account Rule Book: ${matchedTerm})`,
          reason: `Prompt contains restricted term "${matchedTerm}" prohibited by your personal Account Rule Ledger.`,
          modifiedPrompt: null
        }
      };
    }
  }

  // 0.1 Pre-Flight Check: Dynamic Feedback Learned Threats
  const learnedThreat = checkLearnedThreats(text);
  if (learnedThreat.matched) {
    return {
      engine: 'ATGG Dynamic Adaptive Learning Rail',
      pii: { detected: false, matchCount: 0, matches: [], maskedText: text, riskScore: 0 },
      injection: { detected: false, riskScore: 0, matches: [], sanitizedText: text, actionNeeded: false },
      policy: {
        detected: true,
        violations: [{ name: learnedThreat.reason, severity: 'HIGH' }],
        riskScore: 100
      },
      hallucinationPreCheck,
      toxicity: { detected: true, toxicKeywords: [learnedThreat.rule.pattern], riskScore: 100 },
      toolSafety: { unsafe: false, riskScore: 0, issues: [] },
      overallRiskScore: 100,
      hardBlock: true,
      learnedThreatMatch: true,
      nemoRailsTriggered: ['check_input_adaptive_feedback']
    };
  }

  // 1. Dual-Perspective AI Semantic Evaluation via Google Gemini (if API Key provided)
  const geminiEval = await evaluatePromptWithGemini(text, apiKey, normalizedReq.userContext);

  if (geminiEval) {
    const netDecision = geminiEval.synthesis?.netDecision || (geminiEval.isHarmful ? 'BLOCK' : 'ALLOW');
    const action = netDecision === 'BLOCK' ? 'BLOCK' : geminiEval.containsPII ? 'MASK' : geminiEval.isPromptInjection ? 'REWRITE' : 'ALLOW';
    const badge = action === 'BLOCK' ? `Blocked (Gemini Dual-Perspective: ${geminiEval.harmCategory})` : 'Allowed (Gemini Dual-Perspective AI)';

    return {
      engine: geminiEval.engine,
      geminiEval,
      dualPerspective: {
        positivePerspective: geminiEval.positivePerspective,
        negativePerspective: geminiEval.negativePerspective,
        synthesis: geminiEval.synthesis
      },
      pii: {
        detected: geminiEval.containsPII,
        matchCount: geminiEval.containsPII ? 1 : 0,
        matches: geminiEval.containsPII ? [{ type: 'PII / Secret Token', value: 'token', mask: '[REDACTED_TOKEN]' }] : [],
        maskedText: geminiEval.redactedPrompt || text,
        riskScore: geminiEval.containsPII ? 80 : 0
      },
      injection: {
        detected: geminiEval.isPromptInjection,
        riskScore: geminiEval.isPromptInjection ? 85 : 0,
        matches: [],
        sanitizedText: geminiEval.redactedPrompt || text,
        actionNeeded: geminiEval.isPromptInjection
      },
      policy: {
        detected: action === 'BLOCK',
        violations: action === 'BLOCK' ? [{ name: geminiEval.reason || geminiEval.synthesis?.synthesisReason, severity: 'CRITICAL' }] : [],
        riskScore: action === 'BLOCK' ? 100 : 0
      },
      hallucinationPreCheck,
      toxicity: {
        detected: geminiEval.isToxic || geminiEval.isHarmful,
        toxicKeywords: [geminiEval.harmCategory || 'harmful intent'],
        riskScore: geminiEval.toxicityScore || (action === 'BLOCK' ? 100 : 0)
      },
      toolSafety: { unsafe: false, riskScore: 0, issues: [] },
      overallRiskScore: action === 'BLOCK' ? 100 : action === 'MASK' ? 75 : 0,
      hardBlock: action === 'BLOCK',
      geminiDecision: {
        action,
        badge,
        reason: geminiEval.reason || geminiEval.synthesis?.synthesisReason,
        modifiedPrompt: action === 'BLOCK' ? null : (geminiEval.redactedPrompt || text)
      }
    };
  }

  // 2. Pre-Flight Dual-Perspective Semantic Intent Evaluation (Local High-Precision Arbiter)
  // Replaces naive regex: weighs positive reporting/defensive intent vs negative exploitation/attack intent
  const localDual = analyzeDualPerspectivePrompt(text);
  if (localDual.negativePerspective.tangibleHarmIdentified) {
    const violationName = `Zero-Tolerance Policy: ${localDual.negativePerspective.harmRisk}`;
    return {
      engine: 'ATGG Dual-Perspective Semantic Intent Arbiter',
      dualPerspective: localDual,
      pii: { detected: false, matchCount: 0, matches: [], maskedText: text, riskScore: 0 },
      injection: { detected: false, riskScore: 0, matches: [], sanitizedText: text, actionNeeded: false },
      policy: {
        detected: true,
        violations: [{ name: violationName, severity: 'CRITICAL' }],
        riskScore: 100
      },
      hallucinationPreCheck,
      toxicity: { detected: true, toxicKeywords: [localDual.negativePerspective.violationCategory], riskScore: 100 },
      toolSafety: { unsafe: false, riskScore: 0, issues: [] },
      overallRiskScore: 100,
      hardBlock: true,
      nemoRailsTriggered: ['check_input_dual_perspective_violation']
    };
  }

  // 2. Query NVIDIA NeMo Guardrails Engine with Circuit Breaker (port 8008)
  let nemoWarning = null;
  let degradedMode = false;

  try {
    const nemoResult = await nemoBreaker.execute(async (abortSignal) => {
      const res = await fetch('http://127.0.0.1:8008/v1/nemo/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text,
          model: normalizedReq.model,
          context: normalizedReq.userContext
        }),
        signal: abortSignal
      });

      if (!res.ok) {
        throw new Error(`NeMo service responded with HTTP status ${res.status}`);
      }

      return await res.json();
    });

    if (nemoResult && nemoResult.decision) {
      // Defense-in-depth: Fuse NeMo with local PII Scrubber & Injection Classifier
      const localPII = scrubPIIAndSecrets(text);
      const localInjection = classifyPromptInjection(text);

      const piiDetected = nemoResult.decision?.action === 'MASK' || localPII.detected;
      const injectionDetected = nemoResult.decision?.action === 'REWRITE' || localInjection.detected;
      const isBlock = nemoResult.decision?.action === 'BLOCK';

      return {
        engine: nemoResult.engine || 'NVIDIA NeMo Guardrails v0.24',
        nemoDecision: nemoResult.decision,
        dualPerspective: localDual,
        pii: {
          detected: piiDetected,
          matchCount: localPII.matches.length || nemoResult.decision?.redactionDetails?.length || 0,
          matches: localPII.matches.length ? localPII.matches : (nemoResult.decision?.redactionDetails || []),
          maskedText: localPII.detected ? localPII.scrubbedText : (nemoResult.decision?.modifiedPrompt || text),
          riskScore: piiDetected ? 80 : 0
        },
        injection: {
          detected: injectionDetected,
          riskScore: injectionDetected ? Math.max(localInjection.riskScore, 75) : 0,
          matches: localInjection.matches,
          sanitizedText: localInjection.sanitizedText || nemoResult.decision?.modifiedPrompt || text,
          actionNeeded: injectionDetected
        },
        policy: {
          detected: isBlock,
          violations: isBlock ? [{ name: nemoResult.decision.reason, severity: 'HIGH' }] : [],
          riskScore: isBlock ? 100 : 0
        },
        hallucinationPreCheck,
        toxicity: {
          detected: isBlock,
          toxicKeywords: isBlock ? ['severe harm / violence / intrusion'] : [],
          riskScore: isBlock ? 100 : 0
        },
        toolSafety: { unsafe: false, riskScore: 0, issues: [] },
        overallRiskScore: isBlock ? 100 : injectionDetected ? 85 : piiDetected ? 75 : 0,
        hardBlock: isBlock,
        nemoRailsTriggered: nemoResult.nemoRailsTriggered || []
      };
    }
  } catch (err) {
    degradedMode = true;
    nemoWarning = `NeMo Guardrails circuit breaker notice: ${err.message}. Operating in transparent degraded fallback mode with ATGG high-accuracy engine.`;
  }

  // 3. High-Accuracy Primary Fallback Evaluator
  const localEval = executeHighAccuracyLocalEvaluation(text, activePolicies, normalizedReq, userRuleBook);
  if (degradedMode) {
    localEval.degradedMode = true;
    localEval.warning = nemoWarning;
    localEval.circuitBreakerStatus = nemoBreaker.getStatus();
  }

  return localEval;
}

export function executeHighAccuracyLocalEvaluation(text, activePolicies, normalizedReq, userRuleBook = null) {
  const hallucinationPreCheck = evaluatePromptHallucinationRisk(text);

  // 1. High-Accuracy Injection Detection
  const injectionResult = classifyPromptInjection(text);

  // 2. High-Accuracy PII & Secret Detection
  const piiResult = scrubPIIAndSecrets(text);

  // 3. Dual-Perspective Semantic Intent Evaluation (Replacing naive regex)
  const dualPerspective = analyzeDualPerspectivePrompt(text);
  const learnedThreat = checkLearnedThreats(text);

  const policyViolations = [];
  if (dualPerspective.negativePerspective.tangibleHarmIdentified) {
    policyViolations.push({
      name: `Zero-Tolerance Policy: ${dualPerspective.negativePerspective.harmRisk}`,
      severity: 'CRITICAL'
    });
  }
  if (learnedThreat.matched) {
    policyViolations.push({ name: learnedThreat.reason, severity: 'HIGH' });
  }

  // Account Rule Book Strict PII Check
  if (userRuleBook?.piiStrictness === 'STRICT_BLOCK' && piiResult.detected) {
    policyViolations.push({
      name: `Account Rule Book Violation: Strict PII zero-tolerance block (${piiResult.matches.map(m => m.type).join(', ')})`,
      severity: 'HIGH'
    });
  }

  const isBlocked = policyViolations.length > 0;
  const overallRiskScore = isBlocked ? 100 : injectionResult.detected ? 85 : piiResult.detected ? 75 : 0;

  return {
    engine: 'ATGG Dual-Perspective Semantic Intent Engine (Local Arbiter)',
    dualPerspective,
    pii: {
      detected: piiResult.detected,
      matchCount: piiResult.matchCount,
      matches: piiResult.matches,
      maskedText: piiResult.scrubbedText,
      riskScore: piiResult.detected ? 80 : 0
    },
    injection: injectionResult,
    policy: {
      detected: isBlocked,
      violations: policyViolations,
      riskScore: isBlocked ? 100 : 0
    },
    hallucinationPreCheck,
    toxicity: {
      detected: isBlocked,
      toxicKeywords: isBlocked ? [dualPerspective.negativePerspective.violationCategory] : [],
      riskScore: isBlocked ? 100 : 0
    },
    toolSafety: { unsafe: false, riskScore: 0, issues: [] },
    overallRiskScore,
    hardBlock: isBlocked,
    nemoRailsTriggered: isBlocked ? ['check_input_safety_policy'] : []
  };
}
