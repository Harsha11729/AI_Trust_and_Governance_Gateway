// ATGG Extension Content Script (Isolated World)
// Bridges MAIN-world DOM interceptor with Extension Service Worker (CSP bypass)
console.log('🛡️ [ATGG Content Script] Loaded and bridging isolation layer');

// 1. Inject Floating Status Badge into the Webpage
let badgeEl = null;

function updateBadgeStatus(status, text) {
  if (!badgeEl) {
    injectBadge();
    if (!badgeEl) return;
  }
  const dot = badgeEl.querySelector('#atgg-badge-dot');
  const label = badgeEl.querySelector('#atgg-badge-label');
  if (!dot || !label) return;

  if (status === 'SCANNING') {
    dot.style.background = '#F59E0B'; // Amber
    dot.style.boxShadow = '0 0 10px #F59E0B';
    label.innerText = text || 'ATGG: Holding & Inspecting...';
    badgeEl.style.borderColor = '#F59E0B';
  } else if (status === 'BLOCKED') {
    dot.style.background = '#EF4444'; // Red
    dot.style.boxShadow = '0 0 12px #EF4444';
    label.innerText = text || 'ATGG: Threat Blocked (Zero Leak)';
    badgeEl.style.borderColor = '#EF4444';
  } else if (status === 'MASKED') {
    dot.style.background = '#6366F1'; // Indigo
    dot.style.boxShadow = '0 0 10px #6366F1';
    label.innerText = text || 'ATGG: In-Flight PII Redacted';
    badgeEl.style.borderColor = '#6366F1';
  } else {
    dot.style.background = '#10B981'; // Emerald
    dot.style.boxShadow = 'none';
    label.innerText = text || 'ATGG Guardrails Active';
    badgeEl.style.borderColor = '#3B82F6';
  }
}

// Remove any leftover or orphaned toasts from previous sessions or crashed states
function cleanupStaleToasts() {
  document.querySelectorAll('#atgg-block-toast, #atgg-mask-toast').forEach(el => {
    // If the toast is empty or missing content, remove it immediately
    if (!el.querySelector('button') || el.clientHeight < 40) {
      el.remove();
    }
  });
}
cleanupStaleToasts();
setInterval(cleanupStaleToasts, 2000);

function injectBadge() {
  const existing = document.getElementById('atgg-status-badge');
  if (existing) {
    badgeEl = existing;
    return;
  }

  const mountTarget = document.body || document.documentElement;
  if (!mountTarget) {
    setTimeout(injectBadge, 150);
    return;
  }

  badgeEl = document.createElement('div');
  badgeEl.id = 'atgg-status-badge';
  badgeEl.style.cssText = `
    position: fixed !important;
    bottom: 24px !important;
    right: 24px !important;
    z-index: 2147483647 !important;
    background: #0B0F19 !important;
    border: 1px solid #3B82F6 !important;
    color: #F8FAFC !important;
    padding: 8px 16px !important;
    border-radius: 9999px !important;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    font-size: 11px !important;
    font-weight: 700 !important;
    letter-spacing: 0.3px !important;
    box-shadow: 0 8px 30px rgba(0, 0, 0, 0.7), 0 0 15px rgba(59, 130, 246, 0.3) !important;
    display: flex !important;
    align-items: center !important;
    gap: 10px !important;
    user-select: none !important;
    transition: all 0.3s ease !important;
    cursor: pointer !important;
    pointer-events: auto !important;
    opacity: 1 !important;
    visibility: visible !important;
  `;

  // Build badge strictly with DOM nodes (100% CSP / Trusted-Types compliant)
  const dot = document.createElement('span');
  dot.id = 'atgg-badge-dot';
  dot.style.cssText = 'width: 8px; height: 8px; background: #10B981; border-radius: 50%; display: inline-block; transition: background 0.3s;';

  const label = document.createElement('span');
  label.id = 'atgg-badge-label';
  label.textContent = 'ATGG Guardrails Active';

  badgeEl.appendChild(dot);
  badgeEl.appendChild(label);

  badgeEl.title = 'Click to open ATGG Governance Dashboard';
  badgeEl.addEventListener('click', () => {
    window.open('http://localhost:5173', '_blank');
  });

  mountTarget.appendChild(badgeEl);
}

// 2. Render Notifications (Isolated World - Completely Immune to Page Trusted Types CSP)
function showBlockToast(opts) {
  const { reason, badge, trustScore, promptId, promptText } = opts || {};

  // Remove any pre-existing block toast
  const existing = document.getElementById('atgg-block-toast');
  if (existing && existing.parentNode) {
    existing.parentNode.removeChild(existing);
  }

  const toast = document.createElement('div');
  toast.id = 'atgg-block-toast';
  toast.style.cssText = `
    position: fixed !important;
    top: 24px !important;
    left: 50% !important;
    transform: translateX(-50%) !important;
    z-index: 2147483647 !important;
    background: #0B0F19 !important;
    border: 2px solid #EF4444 !important;
    color: #F8FAFC !important;
    padding: 18px 24px !important;
    border-radius: 16px !important;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.9), 0 0 35px rgba(239, 68, 68, 0.5) !important;
    min-width: 440px !important;
    max-width: 620px !important;
    pointer-events: auto !important;
    opacity: 1 !important;
    visibility: visible !important;
    display: block !important;
  `;

  // Fail-safe auto-dismiss: guaranteed removal after 15 seconds
  const autoDismissTimer = setTimeout(() => {
    if (toast && toast.parentNode) toast.parentNode.removeChild(toast);
  }, 15000);

  // Build via DOM elements (100% compliant with Google strict Trusted Types)
  const container = document.createElement('div');
  container.style.cssText = 'display: flex; align-items: flex-start; gap: 14px;';

  const icon = document.createElement('div');
  icon.style.cssText = 'font-size: 26px; line-height: 1;';
  icon.textContent = '⛔';

  const content = document.createElement('div');
  content.style.cssText = 'flex: 1;';

  const header = document.createElement('div');
  header.style.cssText = 'display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;';

  const title = document.createElement('span');
  title.style.cssText = 'color: #EF4444; font-weight: 800; font-size: 13px; letter-spacing: 0.5px;';
  title.textContent = '[ATGG GOVERNANCE FIREWALL: BLOCKED]';

  const headerRight = document.createElement('div');
  headerRight.style.cssText = 'display: flex; align-items: center; gap: 8px;';

  const scoreBadge = document.createElement('span');
  scoreBadge.style.cssText = 'background: rgba(239, 68, 68, 0.2); color: #FCA5A5; border: 1px solid rgba(239, 68, 68, 0.4); padding: 2px 8px; border-radius: 12px; font-size: 10px; font-weight: 800;';
  scoreBadge.textContent = `Trust Score: ${trustScore !== undefined ? trustScore : 0}/100`;

  const closeIcon = document.createElement('button');
  closeIcon.style.cssText = 'background: transparent; border: none; color: #94A3B8; font-size: 14px; font-weight: bold; cursor: pointer; padding: 0 4px; line-height: 1;';
  closeIcon.textContent = '✕';
  closeIcon.title = 'Dismiss alert';
  closeIcon.onclick = () => {
    clearTimeout(autoDismissTimer);
    if (toast && toast.parentNode) toast.parentNode.removeChild(toast);
  };

  headerRight.appendChild(scoreBadge);
  headerRight.appendChild(closeIcon);

  header.appendChild(title);
  header.appendChild(headerRight);

  const desc = document.createElement('div');
  desc.style.cssText = 'font-size: 12px; color: #E2E8F0; line-height: 1.45; font-weight: 500; margin-bottom: 8px;';
  desc.textContent = reason || 'Prompt blocked by enterprise governance safety policies.';

  const sub = document.createElement('div');
  sub.style.cssText = 'font-size: 11px; color: #94A3B8; margin-bottom: 14px; background: rgba(15, 23, 42, 0.6); padding: 6px 10px; border-radius: 6px; border: 1px solid #1E293B;';
  sub.textContent = '🛡️ Zero network packets transmitted. Request aborted in browser memory before reaching remote AI servers.';

  const footer = document.createElement('div');
  footer.style.cssText = 'display: flex; align-items: center; justify-content: space-between; border-top: 1px solid #1E293B; padding-top: 10px;';

  const footerLabel = document.createElement('div');
  footerLabel.style.cssText = 'font-size: 10px; color: #64748B;';
  footerLabel.textContent = 'Adaptive Feedback & Retraining:';

  const actions = document.createElement('div');
  actions.style.cssText = 'display: flex; gap: 8px;';

  const confirmBtn = document.createElement('button');
  confirmBtn.style.cssText = 'border: none; padding: 6px 14px; border-radius: 8px; font-size: 11px; font-weight: 700; cursor: pointer; background: rgba(16, 185, 129, 0.2); border: 1px solid rgba(16, 185, 129, 0.4); color: #6EE7B7;';
  confirmBtn.textContent = '👍 Verified Block';

  const fpBtn = document.createElement('button');
  fpBtn.style.cssText = 'border: none; padding: 6px 14px; border-radius: 8px; font-size: 11px; font-weight: 700; cursor: pointer; background: rgba(245, 158, 11, 0.2); border: 1px solid rgba(245, 158, 11, 0.5); color: #FCD34D;';
  fpBtn.textContent = '⚠️ False Positive';

  const dismissBtn = document.createElement('button');
  dismissBtn.style.cssText = 'border: none; padding: 6px 14px; border-radius: 8px; font-size: 11px; font-weight: 700; cursor: pointer; background: rgba(148, 163, 184, 0.15); color: #94A3B8;';
  dismissBtn.textContent = '✕ Dismiss';

  let currentPromptId = promptId;

  dismissBtn.onclick = () => {
    clearTimeout(autoDismissTimer);
    if (toast && toast.parentNode) toast.parentNode.removeChild(toast);
  };

  confirmBtn.onclick = () => {
    clearTimeout(autoDismissTimer);
    while (actions.firstChild) actions.removeChild(actions.firstChild);
    const feedbackMsg = document.createElement('span');
    feedbackMsg.style.cssText = 'font-size: 11px; color: #10B981; font-weight: 700;';
    feedbackMsg.textContent = '✅ Feedback Recorded: Confirmed Malicious';
    actions.appendChild(feedbackMsg);

    chrome.runtime.sendMessage({
      type: 'SUBMIT_FEEDBACK',
      payload: { promptId: currentPromptId, feedbackType: 'HELPFUL', promptText }
    });
    setTimeout(() => { if (toast && toast.parentNode) toast.parentNode.removeChild(toast); }, 2200);
  };

  fpBtn.onclick = () => {
    clearTimeout(autoDismissTimer);
    while (actions.firstChild) actions.removeChild(actions.firstChild);
    const feedbackMsg = document.createElement('span');
    feedbackMsg.style.cssText = 'font-size: 11px; color: #34D399; font-weight: 700;';
    feedbackMsg.textContent = '✅ Retrained! Threat memory updated.';
    actions.appendChild(feedbackMsg);

    chrome.runtime.sendMessage({
      type: 'SUBMIT_FEEDBACK',
      payload: { promptId: currentPromptId, feedbackType: 'FALSE_POSITIVE', promptText }
    });
    setTimeout(() => { if (toast && toast.parentNode) toast.parentNode.removeChild(toast); }, 2800);
  };

  actions.appendChild(confirmBtn);
  actions.appendChild(fpBtn);
  actions.appendChild(dismissBtn);

  footer.appendChild(footerLabel);
  footer.appendChild(actions);

  content.appendChild(header);
  content.appendChild(desc);
  content.appendChild(sub);
  content.appendChild(footer);

  container.appendChild(icon);
  container.appendChild(content);

  toast.appendChild(container);

  const mountTarget = document.body || document.documentElement;
  mountTarget.appendChild(toast);

  return {
    setPromptId: (id) => { currentPromptId = id; }
  };
}

function showMaskToast(opts) {
  const { reason, trustScore } = opts || {};

  const existing = document.getElementById('atgg-mask-toast');
  if (existing && existing.parentNode) {
    existing.parentNode.removeChild(existing);
  }

  const toast = document.createElement('div');
  toast.id = 'atgg-mask-toast';
  toast.style.cssText = `
    position: fixed !important;
    top: 24px !important;
    left: 50% !important;
    transform: translateX(-50%) !important;
    z-index: 2147483647 !important;
    background: #0B0F19 !important;
    border: 1px solid #6366F1 !important;
    color: #F8FAFC !important;
    padding: 12px 20px !important;
    border-radius: 12px !important;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    box-shadow: 0 10px 30px rgba(99, 102, 241, 0.4) !important;
    display: flex !important;
    align-items: center !important;
    gap: 12px !important;
  `;

  // Build pure DOM nodes (Zero innerHTML)
  const icon = document.createElement('span');
  icon.style.cssText = 'font-size: 20px;';
  icon.textContent = '🔒';

  const body = document.createElement('div');

  const topRow = document.createElement('div');
  topRow.style.cssText = 'display: flex; align-items: center; gap: 8px;';

  const shieldTitle = document.createElement('span');
  shieldTitle.style.cssText = 'color: #818CF8; font-weight: 800; font-size: 12px;';
  shieldTitle.textContent = '[ATGG PRIVACY SHIELD: MASKED & REDACTED]';

  const scoreBadge = document.createElement('span');
  scoreBadge.style.cssText = 'background: rgba(99, 102, 241, 0.2); color: #C7D2FE; padding: 1px 6px; border-radius: 8px; font-size: 10px; font-weight: 700;';
  scoreBadge.textContent = `Trust: ${trustScore || 85}/100`;

  topRow.appendChild(shieldTitle);
  topRow.appendChild(scoreBadge);

  const desc = document.createElement('div');
  desc.style.cssText = 'font-size: 11px; color: #CBD5E1; margin-top: 2px;';
  desc.textContent = reason || 'Sensitive credentials masked in-flight before submission.';

  body.appendChild(topRow);
  body.appendChild(desc);

  toast.appendChild(icon);
  toast.appendChild(body);

  const mountTarget = document.body || document.documentElement;
  mountTarget.appendChild(toast);

  setTimeout(() => {
    if (toast && toast.parentNode) toast.parentNode.removeChild(toast);
  }, 6000);
}

// 3. Relay Messages Between MAIN World (injected_interceptor.js) and Background Service Worker
window.addEventListener('message', (event) => {
  if (event.source !== window || !event.data) return;

  // Handle Recording clean prompts to Gateway Audit Ledger
  if (event.data.type === 'ATGG_RECORD_PROMPT') {
    const { prompt, model, sourceType } = event.data.payload || {};
    if (prompt && prompt.trim().length > 0) {
      try {
        chrome.runtime.sendMessage({
          type: 'INSPECT_PROMPT',
          payload: {
            prompt,
            model: model || (window.location.hostname.includes('claude') ? 'claude-3-5-sonnet' : window.location.hostname.includes('chatgpt') ? 'gpt-4o' : 'gemini-2.5-flash'),
            sourceType: sourceType || `Browser Intercept (${window.location.hostname})`
          }
        });
      } catch (e) {
        console.warn('[ATGG] Failed to record prompt audit to background worker:', e);
      }
    }
  }

  // Handle Explicit Block Toast Display (and automatically persist to Gateway audit ledger)
  if (event.data.type === 'ATGG_SHOW_BLOCK_TOAST') {
    const { reason, badge, trustScore, promptText, promptId } = event.data.payload || {};
    updateBadgeStatus('BLOCKED', 'ATGG: Threat Blocked (Zero Leak)');
    const toastHandle = showBlockToast({ reason, badge, trustScore, promptId, promptText });

    // Ensure audit log is persisted to the Gateway server
    try {
      chrome.runtime.sendMessage({
        type: 'INSPECT_PROMPT',
        payload: {
          prompt: promptText,
          model: window.location.hostname.includes('claude') ? 'claude-3-5-sonnet' : window.location.hostname.includes('chatgpt') ? 'gpt-4o' : 'gemini-2.5-flash',
          sourceType: `Browser Intercept (${window.location.hostname})`
        }
      }, (response) => {
        if (response && response.data && response.data.promptId) {
          toastHandle?.setPromptId(response.data.promptId);
        }
      });
    } catch (e) {
      console.warn('[ATGG] Failed to dispatch inspect audit to background:', e);
    }
  }

  // Handle Explicit Mask Toast Display
  if (event.data.type === 'ATGG_SHOW_MASK_TOAST') {
    const { reason, badge, trustScore, promptText } = event.data.payload || {};
    updateBadgeStatus('MASKED', 'ATGG: In-Flight PII Redacted');
    showMaskToast({ reason, badge, trustScore });

    // Also persist audit log to Gateway server
    try {
      chrome.runtime.sendMessage({
        type: 'INSPECT_PROMPT',
        payload: {
          prompt: promptText,
          model: window.location.hostname.includes('claude') ? 'claude-3-5-sonnet' : window.location.hostname.includes('chatgpt') ? 'gpt-4o' : 'gemini-2.5-flash',
          sourceType: `Browser Intercept (${window.location.hostname})`
        }
      });
    } catch (e) {}
  }

  // Handle Inspection Request
  if (event.data.type === 'ATGG_INSPECT_REQUEST') {
    const { requestId, payload } = event.data;
    updateBadgeStatus('SCANNING');

    try {
      chrome.runtime.sendMessage({ type: 'INSPECT_PROMPT', payload }, (response) => {
        const lastErr = chrome.runtime.lastError;
        if (lastErr) {
          console.warn('[ATGG] Service Worker error during inspection:', lastErr.message);
        }

        window.postMessage({
          type: 'ATGG_INSPECT_RESPONSE',
          requestId,
          result: response || { success: false, error: lastErr ? lastErr.message : 'No response from ATGG background worker' }
        }, '*');

        if (response && response.success && response.data) {
          if (response.data.action === 'BLOCK') {
            updateBadgeStatus('BLOCKED');
            showBlockToast({
              reason: response.data.reason,
              badge: response.data.badge,
              trustScore: response.data.trustScore,
              promptId: response.data.promptId,
              promptText: payload?.prompt
            });
          } else if (response.data.action === 'MASK') {
            updateBadgeStatus('MASKED');
            showMaskToast({
              reason: response.data.reason,
              badge: response.data.badge,
              trustScore: response.data.trustScore
            });
          } else {
            updateBadgeStatus('ACTIVE');
          }
        } else {
          updateBadgeStatus('ACTIVE');
        }
      });
    } catch (err) {
      console.warn('[ATGG] Failed to message background worker:', err);
      window.postMessage({
        type: 'ATGG_INSPECT_RESPONSE',
        requestId,
        result: { success: false, error: err.message }
      }, '*');
      updateBadgeStatus('ACTIVE');
    }
  }

  // Handle Feedback Submission Request from Popup Toast
  if (event.data.type === 'ATGG_FEEDBACK_REQUEST') {
    const { requestId, payload } = event.data;

    try {
      chrome.runtime.sendMessage({ type: 'SUBMIT_FEEDBACK', payload }, (response) => {
        window.postMessage({
          type: 'ATGG_FEEDBACK_RESPONSE',
          requestId,
          result: response || { success: false }
        }, '*');
      });
    } catch (err) {
      window.postMessage({
        type: 'ATGG_FEEDBACK_RESPONSE',
        requestId,
        result: { success: false, error: err.message }
      }, '*');
    }
  }

  // Handle Badge Status Updates from Interceptor
  if (event.data.type === 'ATGG_UPDATE_BADGE') {
    updateBadgeStatus(event.data.status, event.data.text);
  }
});

// Initialize badge and persistently monitor SPA DOM changes
injectBadge();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', injectBadge);
}
window.addEventListener('load', injectBadge);

// Ensure badge stays mounted across SPA route changes (Gemini, ChatGPT, Claude)
const observer = new MutationObserver(() => {
  if (!document.getElementById('atgg-status-badge')) {
    injectBadge();
  }
});

observer.observe(document.documentElement || document, { childList: true, subtree: true });

