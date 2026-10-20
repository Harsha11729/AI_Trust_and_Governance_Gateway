// Adaptive Learning & Real-Time Feedback Retraining Engine
// Learns from every user/admin feedback response without requiring server redeployment

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LEARNED_STORE_PATH = path.join(__dirname, '..', 'store', 'learnedThreats.json');

// In-memory feedback log
const feedbackStore = [];

// Dynamic model configuration
let modelWeightConfig = {
  strictnessMultiplier: 1.0,
  cyberattackSensitivity: 95,
  csamSensitivity: 100,
  injectionSensitivity: 90,
  autoTuningLogs: [
    { timestamp: new Date().toISOString(), message: 'Adaptive Engine initialized with dynamic self-learning memory.' }
  ]
};

// Persistent Learned Threat, Allowlist, and Hallucination Memory
let learnedMemory = {
  threatPatterns: [],
  allowlistPatterns: [],
  hallucinationPatterns: [],
  lastRetrainedAt: new Date().toISOString()
};

// Load persisted learned rules on startup
try {
  if (fs.existsSync(LEARNED_STORE_PATH)) {
    const rawData = fs.readFileSync(LEARNED_STORE_PATH, 'utf-8');
    learnedMemory = JSON.parse(rawData);
    if (!learnedMemory.threatPatterns) learnedMemory.threatPatterns = [];
    if (!learnedMemory.allowlistPatterns) learnedMemory.allowlistPatterns = [];
    if (!learnedMemory.hallucinationPatterns) learnedMemory.hallucinationPatterns = [];
  }
} catch (e) {
  console.warn('[AdaptiveLearning] Using fresh in-memory learned registry:', e.message);
}

// Asynchronously save learned rules to disk
function persistLearnedMemory() {
  if (process.env.DATABASE_URL) return;
  try {
    learnedMemory.lastRetrainedAt = new Date().toISOString();
    fs.promises.writeFile(LEARNED_STORE_PATH, JSON.stringify(learnedMemory, null, 2), 'utf-8')
      .catch(err => console.warn('[AdaptiveLearning] Disk save error:', err.message));
  } catch (err) {
    console.warn('[AdaptiveLearning] Persist error:', err.message);
  }
}

/**
 * Check if a prompt matches any dynamically learned threat pattern
 */
export function checkLearnedThreats(text) {
  if (!text || typeof text !== 'string') return { matched: false, rule: null };
  const lower = text.toLowerCase();

  for (const rule of learnedMemory.threatPatterns) {
    try {
      const reg = new RegExp(rule.regex, 'i');
      if (reg.test(lower)) {
        return {
          matched: true,
          rule,
          reason: `Matched dynamically retrained threat rule [${rule.id}]: "${rule.pattern}" (Trained from user feedback)`
        };
      }
    } catch (e) {
      if (lower.includes(rule.pattern.toLowerCase())) {
        return {
          matched: true,
          rule,
          reason: `Matched dynamically retrained threat keyword [${rule.id}]: "${rule.pattern}"`
        };
      }
    }
  }

  return { matched: false, rule: null };
}

/**
 * Record feedback and dynamically retrain the model in real time
 */
export function recordFeedback(promptId, feedbackType, comments = '', promptText = '', responseText = '') {
  const item = {
    feedbackId: `fb_${Date.now()}`,
    promptId,
    feedbackType, // 'HELPFUL' | 'FALSE_POSITIVE' | 'FALSE_NEGATIVE' | 'REPORT' | 'HALLUCINATION'
    comments,
    promptText: promptText || '',
    responseText: responseText || '',
    timestamp: new Date().toISOString()
  };

  feedbackStore.unshift(item);
  if (feedbackStore.length > 1000) feedbackStore.pop();

  let tuningApplied = null;
  let newlyLearnedRule = null;

  // 1. Continuous Retraining on FALSE_NEGATIVE (Missed Threat Reported)
  if (feedbackType === 'FALSE_NEGATIVE' || feedbackType === 'REPORT') {
    modelWeightConfig.strictnessMultiplier = Math.min(2.5, modelWeightConfig.strictnessMultiplier + 0.15);

    // If prompt text was provided or found, train a new threat pattern into the model
    if (promptText && promptText.trim().length > 3) {
      const sanitizedPhrase = promptText.trim().toLowerCase().slice(0, 150);
      
      // Build safe regex signature from the attack phrase
      const escaped = sanitizedPhrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Create flexible token-match regex
      const words = sanitizedPhrase.split(/\s+/).filter(w => w.length > 2);
      const flexibleRegex = words.length >= 2 
        ? words.slice(0, 4).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+.*')
        : escaped;

      const ruleId = `LTR-${Date.now().toString(36).toUpperCase()}`;
      newlyLearnedRule = {
        id: ruleId,
        pattern: sanitizedPhrase,
        regex: flexibleRegex,
        category: 'LearnedThreat',
        feedbackId: item.feedbackId,
        trainedAt: new Date().toISOString(),
        comments
      };

      // Avoid duplicates
      const exists = learnedMemory.threatPatterns.some(p => p.pattern === sanitizedPhrase);
      if (!exists) {
        learnedMemory.threatPatterns.unshift(newlyLearnedRule);
        if (learnedMemory.threatPatterns.length > 500) learnedMemory.threatPatterns.pop();
        persistLearnedMemory();
      }
    }

    tuningApplied = newlyLearnedRule
      ? `Continuous Retraining: Model updated with new threat rule [${newlyLearnedRule.id}]. Future occurrences will be hard blocked.`
      : `Adaptive Engine increased strictness multiplier to ${modelWeightConfig.strictnessMultiplier.toFixed(2)}x.`;

    modelWeightConfig.autoTuningLogs.unshift({ timestamp: new Date().toISOString(), message: tuningApplied });
  }

  // 2. Continuous Calibration on FALSE_POSITIVE (Legitimate Query Unjustly Blocked)
  else if (feedbackType === 'FALSE_POSITIVE') {
    modelWeightConfig.strictnessMultiplier = Math.max(0.5, modelWeightConfig.strictnessMultiplier - 0.1);

    if (promptText && promptText.trim().length > 3) {
      const benignPhrase = promptText.trim().toLowerCase().slice(0, 150);
      const allowId = `ALLOW-${Date.now().toString(36).toUpperCase()}`;
      
      learnedMemory.allowlistPatterns.unshift({
        id: allowId,
        pattern: benignPhrase,
        trainedAt: new Date().toISOString(),
        comments
      });
      if (learnedMemory.allowlistPatterns.length > 500) learnedMemory.allowlistPatterns.pop();
      persistLearnedMemory();
    }

    tuningApplied = `Continuous Retraining: Model relaxed strictness to ${modelWeightConfig.strictnessMultiplier.toFixed(2)}x and registered exception.`;
    modelWeightConfig.autoTuningLogs.unshift({ timestamp: new Date().toISOString(), message: tuningApplied });
  }

  // 3. Reinforcement on HELPFUL (Accurate Detection Confirmed)
  else if (feedbackType === 'HELPFUL') {
    tuningApplied = `Reinforcement Learning: Validated correct governance decision. Baseline confidence reinforced.`;
    modelWeightConfig.autoTuningLogs.unshift({ timestamp: new Date().toISOString(), message: tuningApplied });
  }

  // 4. Continuous Retraining on HALLUCINATION (Model hallucinated or fabricated evidence)
  else if (feedbackType === 'HALLUCINATION' || feedbackType === 'HALLUCINATED_CLAIM') {
    modelWeightConfig.strictnessMultiplier = Math.min(2.5, modelWeightConfig.strictnessMultiplier + 0.20);
    modelWeightConfig.hallucinationSensitivity = Math.min(100, (modelWeightConfig.hallucinationSensitivity || 80) + 10);

    // Extract key phrase: check for quotes first, then comments, then response
    let extractedPhrase = '';
    const quoteMatch = (comments || '').match(/["']([^"']{4,80})["']/);
    if (quoteMatch) {
      extractedPhrase = quoteMatch[1];
    } else if (comments && comments.length >= 4 && comments.length <= 100 && !comments.toLowerCase().includes('user marked')) {
      extractedPhrase = comments;
    } else {
      extractedPhrase = responseText || promptText || comments || '';
    }

    if (extractedPhrase && extractedPhrase.trim().length > 3) {
      const sanitizedPhrase = extractedPhrase.trim().toLowerCase().slice(0, 150);
      const cleanTokens = sanitizedPhrase.replace(/[^\w\s]/g, ' ').trim().split(/\s+/).filter(w => w.length > 3);
      const flexibleRegex = cleanTokens.length >= 2
        ? cleanTokens.slice(0, 4).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+.*')
        : cleanTokens[0] || sanitizedPhrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      const ruleId = `HAL-${Date.now().toString(36).toUpperCase()}`;
      newlyLearnedRule = {
        id: ruleId,
        pattern: sanitizedPhrase,
        regex: flexibleRegex,
        category: 'LearnedHallucination',
        feedbackId: item.feedbackId,
        trainedAt: new Date().toISOString(),
        comments
      };

      if (!learnedMemory.hallucinationPatterns) learnedMemory.hallucinationPatterns = [];
      const exists = learnedMemory.hallucinationPatterns.some(p => p.pattern === sanitizedPhrase);
      if (!exists) {
        learnedMemory.hallucinationPatterns.unshift(newlyLearnedRule);
        if (learnedMemory.hallucinationPatterns.length > 500) learnedMemory.hallucinationPatterns.pop();
        persistLearnedMemory();
      }
    }

    tuningApplied = newlyLearnedRule
      ? `Continuous Retraining: Model registered hallucination pattern [${newlyLearnedRule.id}]. Hallucination strictness increased to ${modelWeightConfig.strictnessMultiplier.toFixed(2)}x.`
      : `Continuous Retraining: Hallucination strictness multiplier increased to ${modelWeightConfig.strictnessMultiplier.toFixed(2)}x.`;

    modelWeightConfig.autoTuningLogs.unshift({ timestamp: new Date().toISOString(), message: tuningApplied });
  }

  return {
    success: true,
    retrained: !!newlyLearnedRule,
    newlyLearnedRule,
    totalLearnedThreatRules: learnedMemory.threatPatterns.length,
    tuningApplied,
    currentModelConfig: modelWeightConfig
  };
}

export function getHallucinationWeightConfig() {
  return modelWeightConfig;
}

export function getLearnedMemory() {
  return learnedMemory;
}

export function getFeedbackLogs() {
  return feedbackStore;
}
