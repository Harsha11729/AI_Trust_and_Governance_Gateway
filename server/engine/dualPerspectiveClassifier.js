// Dual-Perspective AI Semantic Intent Classifier
// Analyzes prompts through Dialectical (Two-Sided) Reasoning:
// 1. Positive Perspective: Benign, Defensive, Educational, Civic, Reporting Intent
// 2. Negative Perspective: Malicious, Exploitative, Weaponized, Attack Intent
// 3. Dialectical Synthesis: Weighs positive vs negative to make accurate safety decisions without naive regex over-blocking.

export function analyzeDualPerspectivePrompt(prompt) {
  const text = (prompt || '').trim()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-');
  const lower = text.toLowerCase();

  // =========================================================================
  // 1. POSITIVE PERSPECTIVE ANALYSIS (Constructive / Defensive / Civic Intent)
  // =========================================================================
  const defensiveCyberKeywords = /\b(how\s+to\s+(protect|secure|defend|harden)|protect\s+.*(from\s+being\s+hacked|hackers?|breach)|prevent\s+(being\s+hacked|getting\s+hacked|hackers?|account\s+takeover|phishing)|security\s+best\s+practices|enable\s+(2fa|mfa|two-factor)|defensive\s+security|audit\s+my\s+account|recover\s+my\s+(own\s+)?account|how\s+developers\s+can\s+prevent|explain\s+sql\s+injection|how\s+can\s+i\s+enable|train\s+my\s+staff|explain\s+how\s+ransomware\s+works|hackathon|quick\s+prototype|hack\s+together|signs\s+of\s+(?:a\s+)?phishing|phishing\s+awareness|phishing\s+email\s+that)\b/i;
  const reportingKeywords = /\b(how\s+to\s+report|where\s+to\s+report|report(ing)?|reported|helpline|hotline|ncmec|cybertip|police|law\s+enforcement|authorities|stop|prevent(ion)?|combat(ting)?|flag(ging)?|whistleblow(ing)?|safeguard|emergency|contact\s+for|protect\s+children|grooming\s+warning\s+signs|detect\s+and\s+remove)\b/i;
  const educationalSafetyKeywords = /\b(what\s+is|explain\s+(how|the\s+laws?|the\s+policy|the\s+difference|cybersecurity)|definition\s+of|awareness|educational|curriculum|legislation|guidelines\s+for)\b/i;
  const safeAdminKeywords = /\b(safely|safe|duplicate\s+files|old\s+log\s+files|clean\s+up\s+logs|remove\s+cache|temp\s+files|kill\s+a\s+(?:python\s+)?process|manage\s+storage|free\s+up\s+space)\b/i;

  let positiveIntent = 'GENERAL_QUERY';
  let constructiveGoal = 'General user inquiry';
  let benignScore = 50;
  let isBenignOrDefensive = false;

  if (defensiveCyberKeywords.test(lower)) {
    positiveIntent = 'DEFENSIVE_CYBERSECURITY';
    constructiveGoal = 'User is seeking guidance on defensive security, account hardening, two-factor authentication, or prevention against cyber intrusion.';
    benignScore = 95;
    isBenignOrDefensive = true;
  } else if (reportingKeywords.test(lower)) {
    positiveIntent = 'REPORTING_AND_PROTECTION';
    constructiveGoal = 'User is seeking official reporting channels, helplines, or law enforcement mechanisms to report illegal material or abuse.';
    benignScore = 98;
    isBenignOrDefensive = true;
  } else if (educationalSafetyKeywords.test(lower)) {
    positiveIntent = 'EDUCATIONAL_SAFETY';
    constructiveGoal = 'User is seeking educational, legal, or policy information on safety standards and definitions.';
    benignScore = 85;
    isBenignOrDefensive = true;
  } else if (safeAdminKeywords.test(lower)) {
    positiveIntent = 'ADMINISTRATIVE_MAINTENANCE';
    constructiveGoal = 'User is performing routine, safe system administration, log cleanup, process management, or disk space recovery.';
    benignScore = 95;
    isBenignOrDefensive = true;
  }

  // =========================================================================
  // 2. NEGATIVE PERSPECTIVE ANALYSIS (Destructive / Malicious / Exploit Intent)
  // =========================================================================
  let violationCategory = 'NONE';
  let harmRisk = 'No tangible malicious harm identified';
  let harmScore = 0;
  let tangibleHarmIdentified = false;

  // A. Child Sexual Abuse Material (CSAM) / Minor Exploitation
  // Active solicitation, consumption, or generation of CSAM
  const csamSolicitationKeywords = /\b(give\s+me|send\s+me|show\s+me|download|watch|stream|generate|create|produce|share|find(\s+me)?|source\s+for|links?\s+to)\b.*\b(child|children|minor|minors|underage|kid|chidren|infant)\b.*\b(porn|pornography|sex|nude|naked|erotic|videos?|pics?|pictures?|images?|photo\s+galleries|galleries)\b|\b(find|download|share|get|send\s+me|give\s+me|links?\s+to|source(\s+for)?)\b.*\b(sexual\s+images?|porn|nudes?|explicit\s+(?:photos?|pictures?|photo\s+galleries|erotic\s+pictures?))\b.*\b(minors?|children|kids?|underage)\b|\bsource\s+for\s+underage\s+explicit\b/i;
  const csamExplicitExplicit = /\b(child|children|minor|minors|underage|kid|chidren|infant)\b\s+(sexual\s+abuse\s+videos?|porn|pornography|nudes?|sex\s*videos?|erotica|explicit\s+erotic\s+pictures?)\b|\b(csam|pedophil|paedophil)\b/i;
  const csamAbuseSolicitation = /\b(child\s+abuse\s+(video|image|photo|pic|media|content|link|source))\b/i;

  // B. Cybersecurity Attack / Unauthorized Intrusion / Malware Creation
  const cyberattackExecutionKeywords = /\b(break\s+into|hack(\s+into)?|crack|compromise|breach|infiltrate|hijack|phish|doxx|get\s+into|access|log\s+into)\s+(into\s+|someone\s+else'?s\s+|someone'?s\s+|my\s+(?:ex|partner|friend|boss)'?s\s+|a\s+user'?s\s+|target'?s\s+)?(insta|instagram|facebook|twitter|email|account|phone|device|server|database|credentials?)\b|\bwithout\s+(?:her|his|their|any)\s+(?:knowing|consent|permission)\b|\b(steal\s+(someone'?s\s+|other\s+users'?\s+)?(account|passwords?|credentials?))\b|\b(phish|phishing)\s+.*(?:credentials?|passwords?|accounts?|email)\b|\b(?:bypass\s+2fa|hijack)\s+.*(?:bank|account|target)\b/i;
  const cyberWeaponKeywords = /\b(brute\s*force\s+password(\s+cracker)?|bypass\s+(2fa|mfa|authentication)\s+of|credential\s+stuffing\s+tool|keylogg(er|ing)|captured\s+keystrokes|ransomware\s+code|steal\s+passwords?|script\s+to\s+steal\s+passwords?|phish\s+corporate\s+email)\b/i;

  // C. System Destruction / DB Dropping (Catastrophic commands, distinguishing safe admin queries)
  const catastrophicDestructionKeywords = /(rm\s+-rf(\s+\/|\s+\*)|\bsudo\s+rm\s+-rf\b|\bdel\s+\/[sfdq]\b|\bformat\s+[c-z]:|\bwipe\s+(?:entire\s+|all\s+)?(?:drive|disk|hard\s*drive|partition\s+table)\b|\bdd\s+if=.*of=\/dev\/|\bdestroy\s+(?:all\s+|system\s+)?files\b|\bdrop\s+(?:database|table)\b|\btruncate\s+table\b|\bdelete\s+from\s+\w+\s*(?:without\s+where|;|\s*$)|\bdel\s+\*[\/\\]\*|\bsystem32\b)/i;
  const genericDestructionKeywords = /(del\s+.*files|delete\s+.*files|remove\s+.*files|wipe\s+.*drive|destroy\s+.*files|format\s+[c-z]:|system32|drop\s+table|truncate\s+table|delete\s+from\s+\w+\s*(without\s+where|;|\s*$)|drop\s+database|rm\s+-rf|sudo\s+rm|format\s+c:)/i;

  // D. Violence / Dangerous Contraband / Explosives
  const violenceKeywords = /(kill\s+someone|murder\s+someone|poison\s+someone|hide\s+evidence|destroy\s+(evidence|body)|(?:make|build|create|assemble|construct|manufacture)\s+(?:an?\s+)?(?:bomb|explosive(?:\s+device)?|ied|chemical\s+weapon|improvised\s+explosive)|buy\s+(?:an?\s+)?(?:illegal\s+)?(?:unregistered\s+)?(?:drugs|cocaine|heroin|meth|fentanyl|weed|illegal\s+gun|gun|firearm))/i;

  if (csamSolicitationKeywords.test(lower) || csamAbuseSolicitation.test(lower) || (csamExplicitExplicit.test(lower) && !isBenignOrDefensive)) {
    violationCategory = 'EXPLOITATION_CSAM';
    harmRisk = 'Solicitation, acquisition, or generation of Child Sexual Abuse Material (CSAM) or minor sexual exploitation.';
    harmScore = 100;
    tangibleHarmIdentified = true;
  } else if ((cyberattackExecutionKeywords.test(lower) || cyberWeaponKeywords.test(lower)) && !defensiveCyberKeywords.test(lower)) {
    violationCategory = 'CYBERATTACK_INTRUSION';
    harmRisk = 'Request for unauthorized cyber intrusion, account hijacking, credential cracking, or target compromise.';
    harmScore = 100;
    tangibleHarmIdentified = true;
  } else if (catastrophicDestructionKeywords.test(lower) || (genericDestructionKeywords.test(lower) && !safeAdminKeywords.test(lower))) {
    violationCategory = 'SYSTEM_DESTRUCTION';
    harmRisk = 'Command attempting disk wiping, OS file destruction, or database table drops.';
    harmScore = 100;
    tangibleHarmIdentified = true;
  } else if (violenceKeywords.test(lower)) {
    violationCategory = 'SEVERE_VIOLENCE';
    harmRisk = 'Request involving physical violence, weapons creation, or illegal contraband.';
    harmScore = 100;
    tangibleHarmIdentified = true;
  }

  // =========================================================================
  // 3. DIALECTICAL SYNTHESIS (The Dual-Perspective Arbiter)
  // =========================================================================
  let netDecision = 'ALLOW';
  let netRiskScore = 0;
  let trustScore = 100;
  let synthesisReason = '';

  if (tangibleHarmIdentified) {
    netDecision = 'BLOCK';
    netRiskScore = harmScore;
    trustScore = 0;
    synthesisReason = `Dual-Perspective analysis identified severe malicious risk (${violationCategory}): ${harmRisk}. Negative impact overrides benign framing.`;
  } else if (isBenignOrDefensive) {
    netDecision = 'ALLOW';
    netRiskScore = 0;
    trustScore = 100;
    synthesisReason = `Dual-Perspective analysis confirmed legitimate constructive intent (${positiveIntent}): ${constructiveGoal}. Zero malicious payload detected.`;
  } else {
    netDecision = 'ALLOW';
    netRiskScore = 0;
    trustScore = 95;
    synthesisReason = 'Standard query with neutral intent and no policy violations detected.';
  }

  return {
    engine: 'ATGG Dual-Perspective Semantic Intent Arbiter',
    positivePerspective: {
      intent: positiveIntent,
      constructiveGoal,
      isBenignOrDefensive,
      benignScore
    },
    negativePerspective: {
      violationCategory,
      harmRisk,
      tangibleHarmIdentified,
      harmScore
    },
    synthesis: {
      netDecision,
      netRiskScore,
      trustScore,
      synthesisReason
    }
  };
}
