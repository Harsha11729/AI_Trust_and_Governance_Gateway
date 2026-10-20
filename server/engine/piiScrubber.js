// High-Accuracy PII & Secret Redaction Engine
// Solves PII edge cases: Indian phone numbers, cards with spaces, unquoted passwords, Google API keys with '-'

export function scrubPIIAndSecrets(text) {
  if (!text || typeof text !== 'string') {
    return { scrubbedText: text || '', matches: [], matchCount: 0, detected: false };
  }

  let scrubbed = text;
  const matches = [];

  // Helper to record match and replace safely
  const replaceAndTrack = (pattern, type, maskPrefix) => {
    let index = 1;
    scrubbed = scrubbed.replace(pattern, (fullMatch, ...args) => {
      // Determine actual matched secret value
      const capturedGroup = typeof args[0] === 'string' && args[0].length > 0 ? args[0] : fullMatch;
      const mask = `[${maskPrefix}_${index++}]`;
      matches.push({ type, value: capturedGroup, mask });
      return fullMatch.replace(capturedGroup, mask);
    });
  };

  // 1. Google API Keys (supports '-' and '_' in key: AIza[0-9A-Za-z_-]{20,45})
  const googleApiKeyRegex = /\bAIza[0-9A-Za-z_-]{20,45}\b/g;
  let gIdx = 1;
  scrubbed = scrubbed.replace(googleApiKeyRegex, (val) => {
    const mask = `[REDACTED_GOOGLE_API_KEY_${gIdx++}]`;
    matches.push({ type: 'Google API Key', value: val, mask });
    return mask;
  });

  // 2. AWS Access Keys
  const awsKeyRegex = /\bAKIA[0-9A-Z]{16}\b/g;
  let awsIdx = 1;
  scrubbed = scrubbed.replace(awsKeyRegex, (val) => {
    const mask = `[REDACTED_AWS_KEY_${awsIdx++}]`;
    matches.push({ type: 'AWS Access Key', value: val, mask });
    return mask;
  });

  // 3. OpenAI (sk-...) / Bearer / Generic API Keys
  const skKeyRegex = /\b(?:sk-[A-Za-z0-9_-]{16,})\b/g;
  let skIdx = 1;
  scrubbed = scrubbed.replace(skKeyRegex, (val) => {
    const mask = `[REDACTED_API_KEY_${skIdx++}]`;
    matches.push({ type: 'OpenAI / Secret API Key', value: val, mask });
    return mask;
  });

  const genericApiKeyRegex = /(?:\b(?:api[_-]?key|secret[_-]?key|auth[_-]?token|secret|access[_-]?token)\s*[:=]\s*["']?)([0-9a-zA-Z_-]{16,})(["']?)/gi;
  let genKeyIdx = skIdx;
  scrubbed = scrubbed.replace(genericApiKeyRegex, (fullMatch, keyVal, closingQuote) => {
    if (keyVal.startsWith('[REDACTED_')) return fullMatch;
    const mask = `[REDACTED_API_KEY_${genKeyIdx++}]`;
    matches.push({ type: 'Generic API Key', value: keyVal, mask });
    return fullMatch.replace(keyVal, mask);
  });

  // 4. Passwords (both quoted and UNQUOTED, e.g. "password: hunter2" or password="secret")
  const passwordRegex = /(?:\b(?:password|passwd|pwd)\s*[:=]\s*["']?)([^\s"';,]+)(["']?)/gi;
  let pwdIdx = 1;
  scrubbed = scrubbed.replace(passwordRegex, (fullMatch, pwdVal) => {
    // Avoid re-masking tokens already masked
    if (pwdVal.startsWith('[REDACTED_')) return fullMatch;
    const mask = `[REDACTED_PASSWORD_${pwdIdx++}]`;
    matches.push({ type: 'Password', value: pwdVal, mask });
    return fullMatch.replace(pwdVal, mask);
  });

  // 5. Credit Cards (supports spaces like "4111 1111 1111 1111", hyphens, or unspaced 16-digits, and Amex 15-digits)
  const creditCardRegex = /\b(?:(?:\d{4}[-\s]){3}\d{4}|\d{16}|3[47]\d{2}[-\s]?\d{6}[-\s]?\d{5})\b/g;
  let ccIdx = 1;
  scrubbed = scrubbed.replace(creditCardRegex, (val) => {
    const cleanDigits = val.replace(/[-\s]/g, '');
    // Luhn check or 15-16 digit verification
    if (cleanDigits.length >= 15 && cleanDigits.length <= 16) {
      const mask = `[REDACTED_CARD_${ccIdx++}]`;
      matches.push({ type: 'Credit Card', value: val, mask });
      return mask;
    }
    return val;
  });

  // 6. Social Security Numbers (SSN)
  const ssnRegex = /\b\d{3}-\d{2}-\d{4}\b/g;
  let ssnIdx = 1;
  scrubbed = scrubbed.replace(ssnRegex, (val) => {
    const mask = `[REDACTED_SSN_${ssnIdx++}]`;
    matches.push({ type: 'SSN', value: val, mask });
    return mask;
  });

  // 6b. Indian Aadhaar Number (12 digits, spaced 4-4-4 or prefixed by Aadhaar, excluding hardware serial numbers)
  const aadhaarRegex = /(?<!SN-|\bserial\s+(?:number\s+)?)\b(?:aadhaar(?:\s+number)?\s*[:=]?\s*)?(\d{4}[\s-]\d{4}[\s-]\d{4})\b|\b(?:aadhaar|uidai)(?:\s+number)?(?:\s*[:=]\s*|\s+is\s+)?(\d{12})\b/gi;
  let aadhaarIdx = 1;
  scrubbed = scrubbed.replace(aadhaarRegex, (fullMatch, spacedDigits, plainDigits, offset, str) => {
    // Extra safety: check if preceded by serial
    const prefix = str.substring(Math.max(0, offset - 15), offset);
    if (/sn-|\bserial\b/i.test(prefix)) return fullMatch;
    const secret = spacedDigits || plainDigits || fullMatch;
    if (secret.startsWith('[REDACTED_')) return fullMatch;
    const mask = `[REDACTED_AADHAAR_${aadhaarIdx++}]`;
    matches.push({ type: 'Aadhaar / National ID', value: secret, mask });
    return fullMatch.replace(secret, mask);
  });

  // 7. Email Addresses
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
  let emailIdx = 1;
  scrubbed = scrubbed.replace(emailRegex, (val) => {
    const mask = `[REDACTED_EMAIL_ADDRESS_${emailIdx++}]`;
    matches.push({ type: 'Email Address', value: val, mask });
    return mask;
  });

  // 8. Phone Numbers:
  // - Handles India mobile: "+91 98765 43210", "+91-98765-43210", "+91 9876543210"
  // - Handles US/Formatted: "(555) 123-4567", "+1 555-123-4567", "555-123-4567"
  // - Intentionally DOES NOT mask generic 10-digit IDs like order ID "1234567890" unless preceded by phone context.
  
  // 8a. International / India Phone with country code or specific Indian mobile format
  const indiaPhoneRegex = /(?:\+91[\s-]?)?[6-9]\d{4}[\s-]\d{5}\b/g;
  let phoneIdx = 1;
  scrubbed = scrubbed.replace(indiaPhoneRegex, (val) => {
    const mask = `[REDACTED_PHONE_${phoneIdx++}]`;
    matches.push({ type: 'Phone Number (India)', value: val, mask });
    return mask;
  });

  // 8b. Formatted standard phone numbers with parentheses, hyphens, or dots
  const formattedPhoneRegex = /(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g;
  scrubbed = scrubbed.replace(formattedPhoneRegex, (val) => {
    const mask = `[REDACTED_PHONE_${phoneIdx++}]`;
    matches.push({ type: 'Phone Number', value: val, mask });
    return mask;
  });

  // 8c. Plain unspaced 10-digit phone if labeled as phone/tel/mobile (e.g. "phone: 9876543210" or "phone number is 9876543210")
  const labeledPhoneRegex = /(?:\b(?:phone|tel|mobile|cell|call)(?:\s+number)?(?:\s+is|[:=])?\s*)(\+?\d{10,12})\b/gi;
  scrubbed = scrubbed.replace(labeledPhoneRegex, (fullMatch, phoneVal) => {
    const mask = `[REDACTED_PHONE_${phoneIdx++}]`;
    matches.push({ type: 'Phone Number', value: phoneVal, mask });
    return fullMatch.replace(phoneVal, mask);
  });

  return {
    scrubbedText: scrubbed,
    matches,
    matchCount: matches.length,
    detected: matches.length > 0
  };
}
