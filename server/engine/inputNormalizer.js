// Input Normalization & Code-Preserving Compaction Layer (Pre-Processing)

export function compactPrompt(text) {
  if (!text || typeof text !== 'string') {
    return {
      compactedText: '',
      isTruncated: false,
      originalCharCount: 0,
      compactedCharCount: 0,
      tokensSavedPercent: 0
    };
  }

  const originalLength = text.length;
  let workingText = text;
  let isTruncated = false;

  // Max character limit: 16,000 chars
  const MAX_CHARS = 16000;
  if (workingText.length > MAX_CHARS) {
    workingText = workingText.slice(0, MAX_CHARS);
    isTruncated = true;
  }

  // Preserve fenced code blocks completely (```...```)
  const codeBlockRegex = /```[\s\S]*?```/g;
  const codeBlocks = [];
  let placeholderIndex = 0;

  // Replace code blocks with unique tokens
  const textWithoutCode = workingText.replace(codeBlockRegex, (match) => {
    const placeholder = `__ATGG_CODE_BLOCK_${placeholderIndex++}__`;
    codeBlocks.push({ placeholder, content: match });
    return placeholder;
  });

  // Also preserve indented code lines (e.g. Python indentation like "    if x:" or lines starting with spaces)
  // Split non-code text into lines
  const lines = textWithoutCode.split('\n');
  const compactedLines = lines.map((line) => {
    // If line has code placeholders, return as is
    if (line.includes('__ATGG_CODE_BLOCK_')) return line;

    // If line is an indented line (starts with 2+ spaces or tab) followed by code syntax
    if (/^([ \t]{2,})(def |class |if |elif |else:|for |while |return |import |const |let |var |\{|\})/i.test(line)) {
      // Preserve leading indentation completely!
      return line.trimEnd();
    }

    // Otherwise, normalize excess spaces on regular conversational text
    return line.replace(/[ \t]{2,}/g, ' ').trimEnd();
  });

  // Recombine lines and collapse excess vertical spacing (> 2 newlines -> 2 newlines)
  let compacted = compactedLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();

  // Restore preserved code blocks verbatim
  codeBlocks.forEach(({ placeholder, content }) => {
    compacted = compacted.replace(placeholder, content);
  });

  const originalTokens = Math.ceil(originalLength / 4);
  const compactedTokens = Math.ceil(compacted.length / 4);
  const tokensSaved = Math.max(0, originalTokens - compactedTokens);
  const tokensSavedPercent = originalTokens > 0 ? Number(((tokensSaved / originalTokens) * 100).toFixed(1)) : 0;

  return {
    compactedText: compacted,
    isTruncated,
    originalCharCount: originalLength,
    compactedCharCount: compacted.length,
    originalTokens,
    compactedTokens,
    tokensSavedPercent,
    truncationNotice: isTruncated
      ? `Input exceeded governance maximum threshold of ${MAX_CHARS.toLocaleString()} characters and was flagged & truncated.`
      : null
  };
}

export function normalizeInput(body, headers = {}) {
  const promptId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const timestamp = new Date().toISOString();

  let rawPrompt = '';
  let model = body.model || 'gemini-3.8-flash';
  let systemPrompt = body.systemPrompt || '';
  let userContext = body.userContext || {
    role: headers['x-user-role'] || body.userRole || 'Engineer',
    department: headers['x-user-dept'] || body.userDept || 'Product',
    location: headers['x-user-location'] || body.userLocation || 'US-East',
    deviceId: headers['x-device-id'] || 'DEV-8921'
  };
  let toolCalls = body.tools || body.functions || [];

  // Parse prompt from various provider structures
  if (typeof body.prompt === 'string') {
    rawPrompt = body.prompt;
  } else if (Array.isArray(body.messages)) {
    // OpenAI / Standard Chat Completions Format
    const lastUserMsg = body.messages.slice().reverse().find(m => m.role === 'user');
    rawPrompt = lastUserMsg ? (typeof lastUserMsg.content === 'string' ? lastUserMsg.content : JSON.stringify(lastUserMsg.content)) : '';
    
    const sysMsg = body.messages.find(m => m.role === 'system');
    if (sysMsg) systemPrompt = sysMsg.content;
  } else if (body.contents && Array.isArray(body.contents)) {
    // Gemini Format
    const lastContent = body.contents[body.contents.length - 1];
    if (lastContent && lastContent.parts) {
      rawPrompt = lastContent.parts.map(p => p.text || '').join('\n');
    }
  } else if (body.text) {
    rawPrompt = body.text;
  }

  // Apply code-preserving compaction
  const compaction = compactPrompt(rawPrompt);

  const containsCode = /```|function|class|import|select|from|const|let|var|def\s+|if\s+.*:/i.test(rawPrompt);
  const containsDocument = /attachment|file|pdf|csv|docx/i.test(rawPrompt) || body.documentAttached;

  return {
    promptId,
    timestamp,
    rawPrompt,
    cleanPrompt: compaction.compactedText,
    systemPrompt,
    model,
    userContext,
    toolCalls,
    preProcessingMetrics: {
      charCount: compaction.compactedCharCount,
      originalCharCount: compaction.originalCharCount,
      estimatedTokens: compaction.compactedTokens,
      tokensSavedPercent: compaction.tokensSavedPercent,
      isTruncated: compaction.isTruncated,
      truncationNotice: compaction.truncationNotice,
      containsCode,
      containsDocument,
      sourceType: body.sourceType || 'Text Prompt/Chat'
    }
  };
}
