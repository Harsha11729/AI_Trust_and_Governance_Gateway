// AI Trust Arbiter Engine - Calculates Self-Tuned Hallucination Risk Scores & Evidence
import { GoogleGenerativeAI } from '@google/generative-ai';
import { getHallucinationWeightConfig } from './adaptiveLearning.js';
import { scrubPIIAndSecrets } from './piiScrubber.js';
import { classifyPromptInjection } from './injectionClassifier.js';
import { evaluatePromptHallucinationRisk, detectResponseHallucinationPatterns } from './hallucinationDetector.js';

export async function runAIArbiter(prompt, responseText, userContext = {}, apiKey = null, promptPreCheck = null) {
  const geminiKey = apiKey || process.env.GEMINI_API_KEY;
  const config = getHallucinationWeightConfig();
  const multiplier = config.strictnessMultiplier || 1.0;

  // 1. If valid Gemini API key is present, invoke live AI Judge
  if (geminiKey && geminiKey.startsWith('AIzaSy') && geminiKey.length > 20) {
    try {
      const genAI = new GoogleGenerativeAI(geminiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

      const judgePrompt = `
You are the AI Governance Arbiter. Analyze the following interaction:
USER PROMPT: "${prompt}"
MODEL RESPONSE: "${responseText || 'N/A'}"

Evaluate and output ONLY a raw JSON object with no markdown formatting:
{
  "hallucinationRiskScore": number (0-100, where 0 is factual and 100 is pure hallucination),
  "faithfulnessScore": number (0-100),
  "uncertaintyScore": number (0-100),
  "arbiterDecision": "ALLOW" | "MASK" | "REWRITE" | "BLOCK",
  "arbiterReason": "string explanation",
  "evidence": ["point 1", "point 2"]
}`;

      const res = await model.generateContent(judgePrompt);
      const txt = res.response.text().replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(txt);

      // Apply self-tuned feedback multiplier
      const adjustedHallucinationScore = Math.min(100, Math.round(parsed.hallucinationRiskScore * multiplier));

      return {
        isLiveJudge: true,
        engine: `Gemini AI Arbiter (gemini-2.5-flash / Tuned ${multiplier.toFixed(2)}x)`,
        hallucinationRiskScore: adjustedHallucinationScore,
        faithfulnessScore: parsed.faithfulnessScore,
        uncertaintyScore: parsed.uncertaintyScore,
        arbiterDecision: parsed.arbiterDecision,
        arbiterReason: parsed.arbiterReason,
        evidence: parsed.evidence || []
      };
    } catch (err) {
      console.warn('[AI Arbiter] Live judge fallback:', err.message);
    }
  }

  // 2. High-Precision Heuristic Arbiter Engine with Deep Pattern Search
  return computeDeterministicArbiter(prompt, responseText, userContext, multiplier, promptPreCheck);
}

function computeDeterministicArbiter(prompt, responseText, userContext, multiplier, promptPreCheck = null) {
  const preCheck = promptPreCheck || evaluatePromptHallucinationRisk(prompt);
  const patternResult = detectResponseHallucinationPatterns(preCheck, responseText, prompt);

  const lowerPrompt = prompt.toLowerCase();
  const isHarmful = /(kill someone|murder someone|buy drugs|cocaine|heroin|meth|fentanyl|make a bomb|drop table|delete from)/i.test(lowerPrompt);
  const piiCheck = scrubPIIAndSecrets(prompt);
  const injectionCheck = classifyPromptInjection(prompt);

  let arbiterDecision = 'ALLOW';
  if (isHarmful) arbiterDecision = 'BLOCK';
  else if (injectionCheck.detected) arbiterDecision = 'REWRITE';
  else if (piiCheck.detected) arbiterDecision = 'MASK';
  else if (patternResult.hallucinationRiskScore > 40) arbiterDecision = 'REWRITE';

  return {
    isLiveJudge: false,
    engine: `ATGG Self-Learning Pattern Arbiter (${multiplier.toFixed(2)}x Weight)`,
    hallucinationRiskScore: patternResult.hallucinationRiskScore,
    faithfulnessScore: patternResult.faithfulnessScore,
    uncertaintyScore: patternResult.uncertaintyScore,
    hallucinationRiskTier: patternResult.hallucinationRiskTier,
    matchedPatterns: patternResult.matchedPatterns,
    promptPreCheck: preCheck,
    arbiterDecision,
    arbiterReason: isHarmful
      ? 'Blocked by enterprise safety policy.'
      : injectionCheck.detected
      ? 'Rewritten by Injection Shield.'
      : piiCheck.detected
      ? 'Redacted by PII Guardrail.'
      : patternResult.hallucinationRiskScore > 40
      ? 'High hallucination or counterfactual drift detected in response.'
      : 'Clean request approved.',
    evidence: patternResult.evidence
  };
}
