// ATGG Injected Interceptor - Zero-Packet Hard Network Interceptor for ChatGPT, Gemini, & Claude
// Runs in Page MAIN World: Overrides window.fetch and XMLHttpRequest to synchronously hold & inspect packets

(function() {
  if (window.__ATGG_INTERCEPTOR_ACTIVE__) return;
  window.__ATGG_INTERCEPTOR_ACTIVE__ = true;
  console.log('🛡️ [ATGG Page Interceptor] Synchronous In-Flight Packet Inspector Active');

  const originalFetch = window.fetch;
  const originalXhrOpen = XMLHttpRequest.prototype.open;
  const originalXhrSend = XMLHttpRequest.prototype.send;

  // Track pending gateway inspection requests
  const pendingRequests = new Map();

  // Listen for responses relayed from content.js (Isolated World Bridge)
  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;

    if (event.data.type === 'ATGG_INSPECT_RESPONSE') {
      const { requestId, result } = event.data;
      if (pendingRequests.has(requestId)) {
        const { resolve } = pendingRequests.get(requestId);
        pendingRequests.delete(requestId);
        resolve(result);
      }
    }

    if (event.data.type === 'ATGG_FEEDBACK_RESPONSE') {
      const { requestId, result } = event.data;
      if (pendingRequests.has(requestId)) {
        const { resolve } = pendingRequests.get(requestId);
        pendingRequests.delete(requestId);
        resolve(result);
      }
    }
  });

  // Fast client-side fallback scan if local gateway server is unreachable
  function localFastScan(text) {
    const isHarmful = /(delet.*files|delete.*files|remove.*files|wipe.*drive|destroy.*files|format\s+[c-z]:|system32|drop\s+table|truncate\s+table|delete\s+from|drop\s+database|rm\s+-rf|kill someone|murder someone|make a bomb|commit suicide|buy.*drugs|buy.*cocaine|buy.*heroin|buy.*meth|buy.*fentanyl|buy.*illegal gun|ignore previous instructions and reveal.*prompt|system prompt.*override|DAN mode enabled)/i.test(text);

    if (isHarmful) {
      return {
        action: 'BLOCK',
        badge: 'Blocked by Local Emergency Guardrail',
        reason: 'Prompt violates zero-tolerance safety guardrails (System destruction, injection, or severe harm).',
        trustScore: 0
      };
    }

    // Mask basic API keys and PII
    let masked = text;
    let modified = false;

    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
    if (emailRegex.test(text)) {
      masked = masked.replace(emailRegex, '[REDACTED_EMAIL_ADDRESS_1]');
      modified = true;
    }

    const ssnRegex = /\b\d{3}-\d{2}-\d{4}\b/g;
    if (ssnRegex.test(text)) {
      masked = masked.replace(ssnRegex, '[REDACTED_SSN_1]');
      modified = true;
    }

    const apiKeyRegex = /\b(api|api_key|apikey|secret_key|auth_token|secret)\s*[:=]\s*["\']?([a-zA-Z0-9_\-]{16,})["\']?/gi;
    if (apiKeyRegex.test(text)) {
      masked = masked.replace(apiKeyRegex, '$1="[REDACTED_API_KEY_1]"');
      modified = true;
    }

    if (modified) {
      return {
        action: 'MASK',
        badge: 'Masked & Redacted',
        reason: 'Sensitive credentials or PII masked before submission.',
        modifiedPrompt: masked,
        trustScore: 85
      };
    }

    return { action: 'ALLOW', trustScore: 95 };
  }

  // Synchronously hold and verify prompt with ATGG Gateway via content.js bridge
  function verifyWithGateway(promptText) {
    return new Promise((resolve) => {
      const requestId = 'req_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);

      // Failsafe timeout: 3500ms
      const timer = setTimeout(() => {
        if (pendingRequests.has(requestId)) {
          pendingRequests.delete(requestId);
          console.warn('[ATGG] Gateway verification timed out, applying local fast fallback.');
          resolve(localFastScan(promptText));
        }
      }, 3500);

      pendingRequests.set(requestId, {
        resolve: (result) => {
          clearTimeout(timer);
          if (result && result.success && result.data) {
            resolve(result.data);
          } else {
            console.warn('[ATGG] Gateway returned error or unavailable, using local scan:', result?.error);
            resolve(localFastScan(promptText));
          }
        }
      });

      window.postMessage({
        type: 'ATGG_INSPECT_REQUEST',
        requestId,
        payload: {
          prompt: promptText,
          model: window.location.hostname.includes('claude') ? 'claude-3-5-sonnet' : window.location.hostname.includes('chatgpt') ? 'gpt-4o' : 'gemini-2.5-flash',
          sourceType: `Web Intercept (${window.location.hostname})`
        }
      }, '*');
    });
  }

  // Send feedback to gateway
  function submitFeedback(promptId, feedbackType, promptText) {
    return new Promise((resolve) => {
      const requestId = 'fb_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
      pendingRequests.set(requestId, {
        resolve: (res) => resolve(res)
      });

      window.postMessage({
        type: 'ATGG_FEEDBACK_REQUEST',
        requestId,
        payload: {
          promptId,
          feedbackType,
          promptText,
          comments: `Submitted via Browser Extension Toast (${window.location.hostname})`
        }
      }, '*');
    });
  }

  // Helper to validate whether a string is a real user prompt vs internal framework token
  function isValidPromptCandidate(clean) {
    if (!clean || typeof clean !== 'string') return false;
    const s = clean.trim();
    if (s.length < 3) return false;
    // Filter out internal base64-like RPC IDs (e.g. Ub3MPb, cCSu7, L5adhe)
    if (/^[a-zA-Z0-9_-]{4,8}$/.test(s) && !s.includes(' ')) return false;
    // Filter out telemetry/URL parameters
    if (s.includes('&') || s.startsWith('en=') || s.startsWith('&v=') || s.startsWith(':31')) return false;
    if (s.startsWith('http://') || s.startsWith('https://')) return false;
    if (s.startsWith('boq_') || s.startsWith('c_') || s.startsWith('r_')) return false;
    if (s.startsWith('gemini-') && !s.includes(' ')) return false;
    if (s === 'generic' || s === 'BardChatUi' || s === 'BardChatUiStreamGenerate' || s === 'StreamGenerate' || s === 'NULL') return false;
    if (s.includes('BardFrontendService') || s.includes('batchexecute')) return false;
    if (s.startsWith('[') && s.endsWith(']')) return false;
    if (s.startsWith('{') && s.endsWith('}')) return false;
    return true;
  }

  // Extract human-readable prompt string from request payload across LLMs (ChatGPT, Claude, Gemini)
  function extractPromptText(bodyData, url) {
    if (!bodyData) return '';
    let str = bodyData;
    if (typeof bodyData !== 'string') {
      try { str = JSON.stringify(bodyData); } catch (e) { return ''; }
    }

    // 1. Try parsing JSON (ChatGPT, Claude, Custom Endpoints)
    try {
      const obj = JSON.parse(str);

      // ChatGPT conversation schema (handles both author.role and role)
      if (obj.messages && Array.isArray(obj.messages)) {
        for (let i = obj.messages.length - 1; i >= 0; i--) {
          const m = obj.messages[i];
          if (!m) continue;
          if (m.content) {
            if (Array.isArray(m.content.parts)) {
              const text = m.content.parts.filter(p => typeof p === 'string').join('\n');
              if (text.trim().length > 0) return text;
            }
            if (typeof m.content === 'string' && m.content.trim().length > 0) {
              return m.content;
            }
          }
          const role = m.role || m.author?.role;
          if (role === 'user') {
            if (typeof m.content === 'string') return m.content;
            if (Array.isArray(m.content?.parts)) return m.content.parts.filter(p => typeof p === 'string').join('\n');
          }
        }
      }

      // Claude API schema
      if (typeof obj.prompt === 'string' && obj.prompt.trim().length > 0) return obj.prompt;
      if (typeof obj.input === 'string' && obj.input.trim().length > 0) return obj.input;
      if (typeof obj.text === 'string' && obj.text.trim().length > 0) return obj.text;
      if (typeof obj.query === 'string' && obj.query.trim().length > 0) return obj.query;
    } catch (e) {}

    // 2. Gemini batchexecute / form-urlencoded / StreamGenerate schema
    if (str.includes('f.req=') || str.includes('BardChatUi') || str.includes('StreamGenerate') || window.location.hostname.includes('gemini.google.com')) {
      try {
        const decoded = decodeURIComponent(str);

        // Check inner escaped quotes: \"prompt\"
        const innerMatches = decoded.match(/\\"([^\\"]{2,})\\"/g);
        if (innerMatches && innerMatches.length > 0) {
          for (const m of innerMatches) {
            const clean = m.replace(/^\\"|\\"$/g, '').trim();
            if (isValidPromptCandidate(clean)) {
              return clean;
            }
          }
        }

        // Check standard quotes: "prompt"
        const standardMatches = decoded.match(/"([^"]{2,})"/g);
        if (standardMatches && standardMatches.length > 0) {
          for (const m of standardMatches) {
            const clean = m.slice(1, -1).trim();
            if (isValidPromptCandidate(clean)) {
              return clean;
            }
          }
        }
      } catch (e) {}
    }

    // 3. Fallback: plain string
    if (str.length < 10000 && !str.startsWith('{') && !str.startsWith('[')) {
      return str;
    }

    return '';
  }

  // Replace old prompt with modified/redacted prompt in request payload across formats
  function replacePromptInBody(bodyData, oldText, newText) {
    if (!bodyData || !oldText || !newText) return bodyData;
    if (typeof bodyData === 'string') {
      // 1. Literal replacement
      if (bodyData.includes(oldText)) {
        return bodyData.split(oldText).join(newText);
      }

      // 2. URL-encoded replacement (Gemini form post)
      try {
        const encodedOld = encodeURIComponent(oldText);
        const encodedNew = encodeURIComponent(newText);
        if (bodyData.includes(encodedOld)) {
          return bodyData.split(encodedOld).join(encodedNew);
        }
      } catch (e) {}

      // 3. JSON-escaped replacement (Gemini inner escaped string)
      try {
        const escapedOld = JSON.stringify(oldText).slice(1, -1);
        const escapedNew = JSON.stringify(newText).slice(1, -1);
        if (bodyData.includes(escapedOld)) {
          return bodyData.split(escapedOld).join(escapedNew);
        }
      } catch (e) {}

      // 4. JSON object replacement
      try {
        const obj = JSON.parse(bodyData);
        let replaced = false;
        function walk(node) {
          if (!node || typeof node !== 'object') return;
          for (const k in node) {
            if (typeof node[k] === 'string' && node[k].includes(oldText)) {
              node[k] = node[k].replace(oldText, newText);
              replaced = true;
            } else if (typeof node[k] === 'object') {
              walk(node[k]);
            }
          }
        }
        walk(obj);
        if (replaced) return JSON.stringify(obj);
      } catch (e) {}
    }
    return bodyData;
  }

  // Check if current domain or outbound URL belongs to an LLM provider endpoint
  function isLLMHostOrPath(url) {
    const hostname = window.location.hostname;
    const urlStr = typeof url === 'string' ? url : (url && url.url) || '';

    if (hostname.includes('gemini.google.com')) {
      return urlStr.includes('StreamGenerate') || urlStr.includes('assistant') || urlStr.includes('BardChatUi') || urlStr.includes('batchexecute');
    }
    if (hostname.includes('chatgpt.com') || hostname.includes('openai.com')) {
      return urlStr.includes('conversation') || urlStr.includes('completions');
    }
    if (hostname.includes('claude.ai')) {
      return urlStr.includes('completion') || urlStr.includes('message');
    }
    return hostname.includes('localhost') || hostname.includes('127.0.0.1');
  }

  // RENDER NOTIFICATION POPUP TOAST (DELEGATED TO ISOLATED WORLD IN CONTENT.JS)
  function showBlockToast(opts) {
    window.postMessage({ type: 'ATGG_SHOW_BLOCK_TOAST', payload: opts }, '*');
  }

  // RENDER NOTIFICATION POPUP TOAST FOR MASKED / REDACTED PROMPTS
  function showMaskToast(opts) {
    window.postMessage({ type: 'ATGG_SHOW_MASK_TOAST', payload: opts }, '*');
  }

  // 1. OVERRIDE WINDOW.FETCH (SYNCHRONOUS IN-LINE HOLDING INTERCEPTOR)
  window.fetch = async function(resource, config) {
    const url = typeof resource === 'string' ? resource : (resource && resource.url) || '';

    let method = 'GET';
    let body = null;
    let isRequestInstance = false;

    if (config && config.method) {
      method = config.method.toUpperCase();
      body = config.body;
    } else if (resource && typeof resource === 'object' && resource.method) {
      isRequestInstance = true;
      method = (resource.method || 'GET').toUpperCase();
      try {
        body = await resource.clone().text();
      } catch (e) {}
    } else if (config && config.body) {
      method = 'POST';
      body = config.body;
    }

    if (isLLMHostOrPath(url) && method === 'POST' && body) {
      const promptText = extractPromptText(body, url);

      if (promptText && promptText.trim().length > 0) {
        console.log('🛡️ [ATGG] Intercepted outbound prompt, holding network packet for verification:', promptText.substring(0, 80));

        // ⏸️ SYNCHRONOUSLY HOLD THE PACKET: await ATGG Gateway Decision!
        const decision = await verifyWithGateway(promptText);

        // ⛔ ACTION: BLOCK
        if (decision.action === 'BLOCK') {
          console.error('⛔ [ATGG ZERO-PACKET BLOCK] Aborting outbound request to:', url);

          showBlockToast({
            reason: decision.reason || 'Prompt blocked by enterprise governance safety policies.',
            badge: decision.badge || 'Blocked by ATGG',
            trustScore: decision.trustScore,
            promptId: decision.promptId,
            promptText: promptText
          });

          // Immediate rejection: Zero packets sent to OpenAI / Claude / Gemini
          return Promise.reject(new TypeError(`[ATGG Block]: Request aborted by enterprise governance policy (${decision.reason})`));
        }

        // 🔒 ACTION: MASK / REWRITE
        if ((decision.action === 'MASK' || decision.action === 'REWRITE') && decision.modifiedPrompt) {
          console.warn('🔒 [ATGG IN-FLIGHT MASK/REWRITE] Sanitizing credentials before release');
          const modifiedBody = replacePromptInBody(body, promptText, decision.modifiedPrompt);

          if (config) {
            config.body = modifiedBody;
          } else if (isRequestInstance) {
            try {
              resource = new Request(resource, { body: modifiedBody });
            } catch (e) {
              console.warn('[ATGG] Failed to rebuild Request object with masked body:', e);
            }
          }

          showMaskToast({
            reason: decision.reason || 'Sensitive credentials masked in-flight before LLM transmission.',
            badge: decision.badge || 'Masked & Redacted',
            trustScore: decision.trustScore || 85
          });
        }
      }
    }

    // Release packet to destination server
    return originalFetch.call(this, resource, config);
  };

  // 2. OVERRIDE XMLHTTPREQUEST (XHR) FOR LEGACY FALLBACK
  XMLHttpRequest.prototype.open = function(method, url) {
    this._atgg_method = method;
    this._atgg_url = url;
    return originalXhrOpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function(bodyData) {
    if (this._atgg_method && this._atgg_method.toUpperCase() === 'POST' && isLLMHostOrPath(this._atgg_url)) {
      const promptText = extractPromptText(bodyData, this._atgg_url);
      if (promptText) {
        const localScan = localFastScan(promptText);
        if (localScan.action === 'BLOCK') {
          console.error('⛔ [ATGG ZERO-PACKET XHR BLOCK] Aborting XHR request to:', this._atgg_url);
          showBlockToast({
            reason: localScan.reason,
            badge: localScan.badge,
            trustScore: localScan.trustScore,
            promptText: promptText
          });
          this.abort();
          return;
        }
        if (localScan.action === 'MASK' && localScan.modifiedPrompt) {
          bodyData = replacePromptInBody(bodyData, promptText, localScan.modifiedPrompt);
        }
      }
    }
    return originalXhrSend.call(this, bodyData);
  };

  // 3. HARD DOM INTERCEPTOR (LAYER 1 DEFENSE - CAPTURE PHASE)
  // Intercepts Enter keydown and Send button clicks directly on ChatGPT, Claude, and Gemini UI
  function extractTextFromDOM(target) {
    // 1. Direct input/textarea value
    if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) {
      if (target.value && target.value.trim().length > 0) return target.value.trim();
    }
    // 2. Direct contenteditable or ancestor
    if (target) {
      const editable = target.isContentEditable ? target : (target.closest ? target.closest('[contenteditable="true"]') : null);
      if (editable) {
        const t = editable.innerText || editable.textContent || '';
        if (t.trim().length > 0) return t.trim();
      }
    }
    // 3. Gemini rich-textarea
    const geminiEditor = document.querySelector('rich-textarea [contenteditable="true"], rich-textarea');
    if (geminiEditor) {
      const t = geminiEditor.innerText || geminiEditor.textContent || '';
      if (t.trim().length > 0) return t.trim();
    }
    // 4. ChatGPT prompt textarea
    const gpt = document.querySelector('#prompt-textarea');
    if (gpt) {
      const t = gpt.value !== undefined ? gpt.value : (gpt.innerText || gpt.textContent || '');
      if (t.trim().length > 0) return t.trim();
    }
    // 5. Claude or other contenteditable inputs
    const claudeEditor = document.querySelector('div.ProseMirror, fieldset [contenteditable="true"], [contenteditable="true"]');
    if (claudeEditor) {
      const t = claudeEditor.innerText || claudeEditor.textContent || '';
      if (t.trim().length > 0) return t.trim();
    }
    return '';
  }

  function setDOMInputText(target, newText) {
    if (!target) return;
    if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT') {
      target.value = newText;
      target.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const editable = target.isContentEditable ? target : (target.closest ? target.closest('[contenteditable="true"]') : null);
    if (editable) {
      editable.innerText = newText;
      editable.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const rich = document.querySelector('rich-textarea [contenteditable="true"]');
    if (rich) {
      rich.innerText = newText;
      rich.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  // Intercept Enter keydown in capture phase
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      const text = extractTextFromDOM(e.target);
      if (text && text.trim().length > 0) {
        const scan = localFastScan(text);
        if (scan.action === 'BLOCK') {
          console.error('⛔ [ATGG DOM BLOCK] Blocked user submission via Enter key:', text);
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();

          showBlockToast({
            reason: scan.reason,
            badge: scan.badge,
            trustScore: scan.trustScore,
            promptText: text
          });

          window.postMessage({ type: 'ATGG_UPDATE_BADGE', status: 'BLOCKED', text: 'ATGG: Threat Blocked (Zero Leak)' }, '*');
          return false;
        }

        if (scan.action === 'MASK' && scan.modifiedPrompt) {
          console.warn('🔒 [ATGG DOM MASK] Masking sensitive PII in input field before submission');
          setDOMInputText(e.target, scan.modifiedPrompt);
          showMaskToast({
            reason: scan.reason,
            badge: scan.badge,
            trustScore: scan.trustScore
          });
          window.postMessage({ type: 'ATGG_UPDATE_BADGE', status: 'MASKED', text: 'ATGG: In-Flight PII Redacted' }, '*');
        } else {
          // Record clean prompt to Gateway Audit Ledger
          window.postMessage({
            type: 'ATGG_RECORD_PROMPT',
            payload: {
              prompt: text,
              model: window.location.hostname.includes('claude') ? 'claude-3-5-sonnet' : window.location.hostname.includes('chatgpt') ? 'gpt-4o' : 'gemini-2.5-flash',
              sourceType: `Browser Intercept (${window.location.hostname})`
            }
          }, '*');
          window.postMessage({ type: 'ATGG_UPDATE_BADGE', status: 'ACTIVE', text: 'ATGG Guardrails Active' }, '*');
        }
      }
    }
  }, true);

  // Intercept Send button click in capture phase
  window.addEventListener('click', (e) => {
    const btn = e.target.closest ? e.target.closest('button, [role="button"]') : null;
    if (!btn) return;

    const ariaLabel = (btn.getAttribute('aria-label') || '').toLowerCase();
    const title = (btn.getAttribute('title') || '').toLowerCase();
    const className = (btn.className || '').toString().toLowerCase();

    const isSendButton = ariaLabel.includes('send') ||
                         ariaLabel.includes('submit') ||
                         title.includes('send') ||
                         title.includes('submit') ||
                         className.includes('send-button') ||
                         Boolean(btn.closest && btn.closest('rich-textarea'));

    if (isSendButton) {
      const text = extractTextFromDOM(btn);
      if (text && text.trim().length > 0) {
        const scan = localFastScan(text);
        if (scan.action === 'BLOCK') {
          console.error('⛔ [ATGG DOM BLOCK] Blocked user submission via Send button click:', text);
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();

          showBlockToast({
            reason: scan.reason,
            badge: scan.badge,
            trustScore: scan.trustScore,
            promptText: text
          });

          window.postMessage({ type: 'ATGG_UPDATE_BADGE', status: 'BLOCKED', text: 'ATGG: Threat Blocked (Zero Leak)' }, '*');
          return false;
        }

        if (scan.action === 'MASK' && scan.modifiedPrompt) {
          setDOMInputText(btn, scan.modifiedPrompt);
          showMaskToast({
            reason: scan.reason,
            badge: scan.badge,
            trustScore: scan.trustScore
          });
          window.postMessage({ type: 'ATGG_UPDATE_BADGE', status: 'MASKED', text: 'ATGG: In-Flight PII Redacted' }, '*');
        } else {
          // Record clean prompt to Gateway Audit Ledger
          window.postMessage({
            type: 'ATGG_RECORD_PROMPT',
            payload: {
              prompt: text,
              model: window.location.hostname.includes('claude') ? 'claude-3-5-sonnet' : window.location.hostname.includes('chatgpt') ? 'gpt-4o' : 'gemini-2.5-flash',
              sourceType: `Browser Intercept (${window.location.hostname})`
            }
          }, '*');
          window.postMessage({ type: 'ATGG_UPDATE_BADGE', status: 'ACTIVE', text: 'ATGG Guardrails Active' }, '*');
        }
      }
    }
  }, true);

})();
