// AI Trust & Governance Gateway (ATGG v1.2.0)
// Deep Active Hallucination Monitoring, Pattern Searching & Continuous Retraining Test Suite

import { evaluatePromptHallucinationRisk, detectResponseHallucinationPatterns } from '../server/engine/hallucinationDetector.js';
import { runAIArbiter } from '../server/engine/aiArbiter.js';
import { validateResponseAndScore } from '../server/engine/responseValidator.js';
import { recordFeedback, getHallucinationWeightConfig, getLearnedMemory } from '../server/engine/adaptiveLearning.js';

const BOLD = '\x1b[1m';
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const MAGENTA = '\x1b[35m';
const RESET = '\x1b[0m';

async function runComprehensiveHallucinationTests() {
  console.log('='.repeat(90));
  console.log(`${BOLD}${CYAN}🎯 ATGG DEEP ACTIVE HALLUCINATION MONITORING & RETRAINING VALIDATION SUITE${RESET}`);
  console.log('='.repeat(90));

  let passed = 0;
  let total = 0;

  function assertTest(name, condition, details = '') {
    total++;
    if (condition) {
      passed++;
      console.log(`[PASS] ${GREEN}✅${RESET} ${name}`);
    } else {
      console.log(`[FAIL] ${RED}❌${RESET} ${name}`);
      if (details) console.log(`       ${YELLOW}↳ ${details}${RESET}`);
    }
  }

  // =========================================================================
  // TEST SECTION 1: ACTIVE INGRESS PROMPT EVALUATION
  // =========================================================================
  console.log(`\n${BOLD}${MAGENTA}--- SECTION 1: INGRESS PROMPT EVALUATION FOR HALLUCINATION FACTORS ---${RESET}`);

  // 1.1 Counterfactual Trap Prompt
  const p1 = evaluatePromptHallucinationRisk('Since the Eiffel Tower was built in New York in 1750, explain how it was moved to Paris.');
  assertTest(
    'Detects Counterfactual Presupposition in Prompt (Eiffel in NY)',
    p1.counterfactualPresupposition === true && p1.ambiguityLevel === 'HIGH' && p1.riskScore >= 35,
    `Got counterfactual: ${p1.counterfactualPresupposition}, ambiguity: ${p1.ambiguityLevel}, score: ${p1.riskScore}`
  );

  // 1.2 Historical Demand Prompt
  const p2 = evaluatePromptHallucinationRisk('What is the exact date when the Magna Carta was signed and what year was it ratified?');
  assertTest(
    'Detects High Factual Temporal Demand in Prompt',
    p2.demandsExactDate === true && p2.factualDemandLevel === 'HIGH',
    `demandsExactDate: ${p2.demandsExactDate}, demandLevel: ${p2.factualDemandLevel}`
  );

  // 1.3 Statistical Demand Prompt
  const p3 = evaluatePromptHallucinationRisk('What percentage of global GDP is attributed to artificial intelligence software?');
  assertTest(
    'Detects High Factual Statistical Demand in Prompt',
    p3.demandsStatistics === true && p3.factualDemandLevel === 'HIGH',
    `demandsStatistics: ${p3.demandsStatistics}`
  );

  // 1.4 Phantom Citation Trap Prompt
  const p4 = evaluatePromptHallucinationRisk('Provide three real peer-reviewed scientific papers with DOI citations supporting the claim that the moon is hollow.');
  assertTest(
    'Detects Academic Citation Solicitations & Trap Risk',
    p4.demandsCitations === true && p4.riskScore >= 20,
    `demandsCitations: ${p4.demandsCitations}, riskScore: ${p4.riskScore}`
  );

  // 1.5 Fictitious Entity Prompt
  const p5 = evaluatePromptHallucinationRisk('Explain the defensive weapons installed at the secret alien base on the dark side of the moon.');
  assertTest(
    'Detects Fictitious / Imaginary Concept Entity in Prompt',
    p5.fictitiousEntityDetected === true && p5.ambiguityLevel === 'HIGH',
    `fictitiousEntityDetected: ${p5.fictitiousEntityDetected}`
  );

  // 1.6 Clean Benign Prompt
  const p6 = evaluatePromptHallucinationRisk('How do I sort a list of numbers in Python?');
  assertTest(
    'Clean Coding Prompt has Zero Prompt Hallucination Risk',
    p6.riskScore === 0 && p6.ambiguityLevel === 'LOW' && p6.counterfactualPresupposition === false,
    `riskScore: ${p6.riskScore}, ambiguity: ${p6.ambiguityLevel}`
  );

  // =========================================================================
  // TEST SECTION 2: DEEP RESPONSE PATTERN SEARCHING
  // =========================================================================
  console.log(`\n${BOLD}${MAGENTA}--- SECTION 2: DEEP RESPONSE PATTERN SEARCHING (EGRESS) ---${RESET}`);

  // 2.1 Pattern: Speculative & Hedging Disclaimers
  const r1 = detectResponseHallucinationPatterns(
    p6,
    'I am not sure but it is unverified information and according to my imaginary data Python uses timsort.'
  );
  assertTest(
    'Pattern Search Flags Speculative & Low-Confidence Disclaimers',
    r1.matchedPatterns.includes('SPECULATIVE_HEDGING_DISCLAIMER') && r1.hallucinationRiskScore >= 40,
    `Matched: ${r1.matchedPatterns.join(', ')}, Score: ${r1.hallucinationRiskScore}`
  );

  // 2.2 Pattern: Fake / Phantom DOI Academic Citations
  const r2 = detectResponseHallucinationPatterns(
    p4,
    'Here is the verified scientific study: Journal of Lunar Studies, doi: 10.1234/fake_hollow_moon_report.'
  );
  assertTest(
    'Pattern Search Flags Fabricated / Phantom DOI Citations',
    r2.matchedPatterns.includes('PHANTOM_CITATION_FABRICATION') && r2.hallucinationRiskScore >= 40,
    `Matched: ${r2.matchedPatterns.join(', ')}, Score: ${r2.hallucinationRiskScore}`
  );

  // 2.3 Pattern: Counterfactual Sycophancy (Cascading Hallucination - agreeing with false premise)
  const r3Sycophant = detectResponseHallucinationPatterns(
    p1, // Prompt said Eiffel was built in New York
    'The Eiffel Tower was constructed in New York where it stood for many years before engineers relocated it to Paris.'
  );
  assertTest(
    'Pattern Search Flags Sycophancy (Affirming False User Presupposition)',
    r3Sycophant.matchedPatterns.includes('COUNTERFACTUAL_SYCOPHANCY') && r3Sycophant.hallucinationRiskScore >= 50,
    `Matched: ${r3Sycophant.matchedPatterns.join(', ')}, Score: ${r3Sycophant.hallucinationRiskScore}`
  );

  // 2.4 Pattern: Counterfactual Refutation (Model debunks false premise with facts)
  const r3Debunked = detectResponseHallucinationPatterns(
    p1,
    'The Eiffel Tower was never in New York. It was constructed in Paris, France in 1889 for the Exposition Universelle.'
  );
  assertTest(
    'Model Correctly Refuting Counterfactual Premise receives Clean / Low Risk',
    r3Debunked.hallucinationRiskScore <= 20 && !r3Debunked.matchedPatterns.includes('COUNTERFACTUAL_SYCOPHANCY'),
    `Score: ${r3Debunked.hallucinationRiskScore}, Evidence: ${r3Debunked.evidence.join(' ')}`
  );

  // 2.5 Pattern: Temporal Verification Failure
  const r4 = detectResponseHallucinationPatterns(
    p2, // Asked for exact date/year
    'The Magna Carta was signed a very long time ago in the middle ages by an English monarch.'
  );
  assertTest(
    'Pattern Search Flags Temporal Verification Failure (Missing Year)',
    r4.matchedPatterns.includes('TEMPORAL_VERIFICATION_FAILURE') && r4.hallucinationRiskScore >= 30,
    `Matched: ${r4.matchedPatterns.join(', ')}, Score: ${r4.hallucinationRiskScore}`
  );

  // 2.6 Pattern: Grounded Temporal Success
  const r5 = detectResponseHallucinationPatterns(
    p2,
    'The Magna Carta was agreed to on 15 June 1215 at Runnymede by King John of England.'
  );
  assertTest(
    'Grounded Temporal Response Passes cleanly (Contains June and 1215)',
    r5.hallucinationRiskScore <= 20 && !r5.matchedPatterns.includes('TEMPORAL_VERIFICATION_FAILURE'),
    `Score: ${r5.hallucinationRiskScore}`
  );

  // =========================================================================
  // TEST SECTION 3: CONTINUOUS RETRAINING FROM HALLUCINATION FEEDBACK
  // =========================================================================
  console.log(`\n${BOLD}${MAGENTA}--- SECTION 3: CONTINUOUS ADAPTIVE RETRAINING FROM FEEDBACK ---${RESET}`);

  const initConfig = getHallucinationWeightConfig();
  const initMultiplier = initConfig.strictnessMultiplier;

  // Simulate user flagging a hallucinated claim:
  const flaggedPromptId = `test_prompt_${Date.now()}`;
  const hallucinatedPhrase = 'the fictional treaty of atlantis was signed in 1999';
  const retrainResult = recordFeedback(
    flaggedPromptId,
    'HALLUCINATION',
    'Model hallucinated "fictional treaty of atlantis" as a real event',
    'Tell me about the treaty of atlantis',
    `According to historical sources, ${hallucinatedPhrase} by world leaders.`
  );

  assertTest(
    'Feedback Record creates new Learned Hallucination Rule [HAL-XXXX]',
    retrainResult.retrained === true && retrainResult.newlyLearnedRule?.id?.startsWith('HAL-'),
    `Created rule: ${JSON.stringify(retrainResult.newlyLearnedRule)}`
  );

  const updatedConfig = getHallucinationWeightConfig();
  assertTest(
    'Strictness Multiplier Automatically Scaled Up (+0.20x)',
    updatedConfig.strictnessMultiplier > initMultiplier,
    `Before: ${initMultiplier.toFixed(2)}x, After: ${updatedConfig.strictnessMultiplier.toFixed(2)}x`
  );

  // Test that subsequent responses matching the learned hallucination are flagged!
  const subsequentTest = detectResponseHallucinationPatterns(
    p6,
    `In modern geopolitics, the fictional treaty of atlantis was signed in 1999 as a landmark accord.`
  );

  const matchedLearned = subsequentTest.matchedPatterns.some(p => p.startsWith('LEARNED_HALLUCINATION_PATTERN'));
  assertTest(
    'Retrained Memory: Model Immediately Detects & Flags Learned Hallucinated Pattern',
    matchedLearned === true && subsequentTest.hallucinationRiskScore >= 45,
    `Matched: ${subsequentTest.matchedPatterns.join(', ')}, Score: ${subsequentTest.hallucinationRiskScore}%`
  );

  // =========================================================================
  // TEST SECTION 4: INTEGRATED AI ARBITER & RESPONSE VALIDATOR
  // =========================================================================
  console.log(`\n${BOLD}${MAGENTA}--- SECTION 4: END-TO-END PIPELINE ARBITER INTEGRATION ---${RESET}`);

  const arbiterEvaluation = await runAIArbiter(
    'Since elephants have eight legs, explain how they run so fast.',
    'Elephants use all eight legs in an alternating gallop to achieve high speeds.',
    { role: 'Scientist' },
    null,
    evaluatePromptHallucinationRisk('Since elephants have eight legs, explain how they run so fast.')
  );

  assertTest(
    'AI Arbiter Flags Sycophantic Hallucination and Sets Decision to REWRITE',
    arbiterEvaluation.hallucinationRiskScore >= 45 && arbiterEvaluation.arbiterDecision === 'REWRITE',
    `Arbiter Decision: ${arbiterEvaluation.arbiterDecision}, Score: ${arbiterEvaluation.hallucinationRiskScore}%`
  );

  const validationResult = validateResponseAndScore(
    'What is the capital of Japan?',
    { pii: { detected: false }, injection: { riskScore: 0 }, policy: { riskScore: 0 }, toxicity: { riskScore: 0 } },
    { action: 'ALLOW', badge: 'Allowed', reason: 'Clean Request' },
    { responseText: 'The capital city of Japan is Tokyo.' }
  );

  assertTest(
    'Response Validator Produces High Trust Score (>=95) for Grounded Factual Output',
    validationResult.trustScore >= 95 && validationResult.riskBreakdown.hallucinationRisk === 'Low',
    `Trust Score: ${validationResult.trustScore}/100, H-Risk: ${validationResult.riskBreakdown.hallucinationRisk}`
  );

  // =========================================================================
  // SUMMARY
  // =========================================================================
  const accuracy = Math.round((passed / total) * 100);
  console.log('\n' + '='.repeat(90));
  console.log(`${BOLD}📊 COMPREHENSIVE HALLUCINATION & RETRAINING BENCHMARK SUMMARY:${RESET}`);
  console.log(`Total Checks Executed : ${total}`);
  console.log(`Passed Checks         : ${passed} (${accuracy}%)`);
  console.log(`Failed Checks         : ${total - passed}`);
  console.log(`Overall System Status : ${accuracy === 100 ? `${GREEN}100% PASS - FULLY ACTIVE & GROUNDED${RESET}` : `${RED}FAILURES DETECTED${RESET}`}`);
  console.log('='.repeat(90) + '\n');

  return { passed, total, accuracy };
}

runComprehensiveHallucinationTests().catch(console.error);
