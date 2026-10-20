// ATGG Extension Background Service Worker - Secure CSP-Bypassing Bridge
const ATGG_DEV_KEY = 'atgg_sec_gateway_2026';

console.log('🛡️ [ATGG Background Service Worker] Initialized and listening for extension messages');

// Resilient fetch helper with timeout and IPv4 priority (avoids Windows IPv6 localhost delays)
async function fetchFromGateway(endpoint, options = {}) {
  const timeoutMs = options.timeoutMs || 3000;

  const tryFetch = async (baseUrl) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(`${baseUrl}${endpoint}`, {
        ...options,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      return response;
    } catch (err) {
      clearTimeout(timeoutId);
      throw err;
    }
  };

  // Try 127.0.0.1 first (instant on Windows), then localhost fallback
  try {
    return await tryFetch('http://127.0.0.1:3001');
  } catch (err1) {
    try {
      return await tryFetch('http://localhost:3001');
    } catch (err2) {
      throw new Error(`Failed to connect to ATGG Gateway on port 3001 (${err1.message})`);
    }
  }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // 1. In-Flight Prompt Inspection (Synchronous Gatekeeper)
  if (request.type === 'INSPECT_PROMPT') {
    const { prompt, model, sourceType, userRole } = request.payload || {};

    fetchFromGateway('/api/gateway/inspect', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ATGG_DEV_KEY}`,
        'x-user-role': userRole || 'BrowserExtensionUser'
      },
      body: JSON.stringify({
        prompt,
        model: model || 'gpt-4o',
        sourceType: sourceType || 'Web Intercept'
      })
    })
      .then(async (res) => {
        if (!res.ok) {
          const text = await res.text();
          throw new Error(`Gateway returned HTTP ${res.status}: ${text}`);
        }
        return res.json();
      })
      .then((data) => {
        sendResponse({ success: true, data });
      })
      .catch((err) => {
        console.warn('[ATGG Service Worker] Gateway inspect unreachable, falling back:', err.message);
        sendResponse({ success: false, error: err.message });
      });

    return true; // Keep message channel open for async fetch
  }

  // 2. Submit Real-Time Retraining Feedback from Browser Popup Toast
  if (request.type === 'SUBMIT_FEEDBACK') {
    const { promptId, feedbackType, comments, promptText } = request.payload || {};

    fetchFromGateway('/api/governance/feedback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ATGG_DEV_KEY}`,
        'x-user-role': 'BrowserExtensionUser'
      },
      body: JSON.stringify({
        promptId,
        feedbackType: feedbackType || 'HELPFUL',
        comments: comments || 'Submitted via Browser Extension Toast',
        promptText
      })
    })
      .then(async (res) => {
        if (!res.ok) {
          const text = await res.text();
          throw new Error(`Feedback failed HTTP ${res.status}: ${text}`);
        }
        return res.json();
      })
      .then((data) => {
        sendResponse({ success: true, data });
      })
      .catch((err) => {
        console.error('[ATGG Service Worker] Feedback submission failed:', err);
        sendResponse({ success: false, error: err.message });
      });

    return true;
  }

  // 3. Process Prompt via Full Gateway (Legacy/Telemetry)
  if (request.type === 'PROCESS_PROMPT') {
    const { prompt, model, sourceType, userRole } = request.payload || {};

    fetchFromGateway('/api/gateway/process', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ATGG_DEV_KEY}`,
        'x-user-role': userRole || 'BrowserExtensionUser'
      },
      body: JSON.stringify({
        prompt,
        model: model || 'gpt-4o',
        sourceType: sourceType || 'Web Application Intercept'
      })
    })
      .then((res) => res.json())
      .then((data) => sendResponse({ success: true, data }))
      .catch((err) => sendResponse({ success: false, error: err.message }));

    return true;
  }

  // 4. Gateway Health Status Check
  if (request.type === 'CHECK_HEALTH') {
    fetchFromGateway('/api/health')
      .then((res) => res.json())
      .then((data) => sendResponse({ online: true, data }))
      .catch(() => sendResponse({ online: false }));
    return true;
  }
});
