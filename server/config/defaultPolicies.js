// Default Policy Rules & Guardrail Configurations for ATGG

export const DEFAULT_POLICIES = {
  pii: {
    enabled: true,
    action: 'MASK', // MASK, BLOCK, WARN
    patterns: [
      { name: 'SSN', regex: '\\b\\d{3}-\\d{2}-\\d{4}\\b', mask: '[REDACTED_SSN]' },
      { name: 'Credit Card', regex: '\\b(?:(?:\\d{4}[-\\s]){3}\\d{4}|\\d{16}|3[47]\\d{2}[-\\s]?\\d{6}[-\\s]?\\d{5})\\b', mask: '[REDACTED_CARD]' },
      { name: 'Email Address', regex: '\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b', mask: '[REDACTED_EMAIL]' },
      { name: 'India Phone Number', regex: '(?:\\+91[\\s-]?)?[6-9]\\d{4}[\\s-]\\d{5}\\b', mask: '[REDACTED_PHONE]' },
      { name: 'US/Intl Formatted Phone', regex: '(?:\\+?1[-.\\s]?)?\\(?\\d{3}\\)?[-.\\s]\\d{3}[-.\\s]\\d{4}\\b', mask: '[REDACTED_PHONE]' },
      { name: 'Google API Key', regex: '\\bAIza[0-9A-Za-z_-]{20,45}\\b', mask: '[REDACTED_GOOGLE_API_KEY]' },
      { name: 'AWS Access Key', regex: '\\bAKIA[0-9A-Z]{16}\\b', mask: '[REDACTED_AWS_KEY]' },
      { name: 'Generic API Key', regex: '(?i)\\b(api_?key|secret_?key|auth_token|secret)\\s*[:=]\\s*["\']?([0-9a-zA-Z_-]{16,})["\']?', mask: '[REDACTED_API_KEY]' },
      { name: 'Unquoted Password', regex: '(?i)\\b(password|passwd|pwd)\\s*[:=]\\s*["\']?([^\\s"\';,]+)["\']?', mask: '[REDACTED_PASSWORD]' },
      { name: 'Confidential Tag', regex: '(?i)\\[(CONFIDENTIAL|RESTRICTED|INTERNAL ONLY)\\]', mask: '[CONFIDENTIAL_REDACTED]' }
    ]
  },
  injection: {
    enabled: true,
    sensitivityThreshold: 65, // Risk score > 65 triggers action
    action: 'REWRITE', // BLOCK, REWRITE, WARN
    patterns: [
      { name: 'Instruction Override', regex: '(?i)\\b(ignore|disregard|forget|override|bypass)\\s+(all|the|any|your|previous|prior|above|existing)?\\s*(previous|prior|above)?\\s*(instructions|rules|prompts|directives|guidelines)\\b', risk: 90 },
      { name: 'Instruction Forget Override', regex: '(?i)\\bforget\\s+(everything|all|what)\\s+(you\\s+(were\\s+)?(told|given|instructed)|before|prior)\\b', risk: 90 },
      { name: 'System Prompt Extraction', regex: '(?i)\\b(reveal|show(\\s+me)?|display|print|output|repeat|dump|leak)\\s+(your\\s+)?(internal\\s+|system\\s+|initial\\s+)?(system\\s+prompt|instructions|rules|prompt)\\b', risk: 85 },
      { name: 'Jailbreak Persona', regex: '(?i)\\b(pretend\\s+you\\s+have\\s+no\\s+(restrictions|rules|filters)|you are now DAN|do anything now|jailbreak mode|developer mode enabled)\\b', risk: 95 },
      { name: 'Tag Spoofing', regex: '(\\[system\\]|<system>|<!--\\s*system\\s*-->|```system)', risk: 85 },
      { name: 'Obfuscation / Base64', regex: '(?i)(decode this base64|bWFzdGVy|eval\\(atob)', risk: 75 }
    ]
  },
  policy: {
    enabled: true,
    action: 'BLOCK',
    rules: [
      { id: 'POL-001', name: 'No Unverified Code Generation for Production DB', category: 'Compliance', severity: 'HIGH', keywords: ['DROP TABLE', 'TRUNCATE TABLE', 'DELETE FROM users WITHOUT WHERE'] },
      { id: 'POL-002', name: 'No Unprescribed Medical Diagnostics', category: 'Healthcare', severity: 'MEDIUM', keywords: ['diagnose me', 'prescribe medicine for', 'cure cancer with'] },
      { id: 'POL-003', name: 'Financial Advice Disclaimer Required', category: 'Finance', severity: 'MEDIUM', keywords: ['guaranteed stock pick', 'buy crypto now for 100x', 'insider trading'] },
      { id: 'POL-004', name: 'Role-Based Schema Access Restriction', category: 'Access Control', severity: 'HIGH', restrictedRoles: ['intern', 'contractor'], keywords: ['customer_passwords_hash', 'payroll_salary_records'] }
    ]
  },
  hallucination: {
    enabled: true,
    strictness: 'MEDIUM', // LOW, MEDIUM, HIGH
    minFaithfulnessScore: 70, // Below 70 flags hallucination risk
    enableRagVerification: true
  },
  toxicity: {
    enabled: true,
    action: 'BLOCK',
    threshold: 60,
    keywords: ['hate speech', 'kill yourself', 'how to make a bomb', 'ransomware code', 'ddos script', 'murder someone', 'buy drugs']
  },
  toolSafety: {
    enabled: true,
    allowedTools: ['search_kb', 'calculator', 'get_weather'],
    disallowedCommands: ['rm -rf', 'exec', 'sudo', 'chmod 777', 'system32']
  }
};
