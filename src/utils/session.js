import { useState, useEffect } from 'react';

const SESSION_PREFIX = 'atgg_session_';

/**
 * Safely retrieve a JSON-parsed item from session-controlled storage
 */
export function getSessionItem(key, defaultValue) {
  try {
    const raw = localStorage.getItem(SESSION_PREFIX + key);
    if (raw === null || raw === undefined) return defaultValue;
    return JSON.parse(raw);
  } catch (e) {
    console.warn(`[ATGG Session] Error reading ${key}:`, e);
    return defaultValue;
  }
}

/**
 * Safely persist a value to session-controlled storage
 */
export function setSessionItem(key, value) {
  try {
    localStorage.setItem(SESSION_PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.warn(`[ATGG Session] Error saving ${key}:`, e);
  }
}

/**
 * Remove a specific session key
 */
export function removeSessionItem(key) {
  try {
    localStorage.removeItem(SESSION_PREFIX + key);
  } catch (e) {}
}

/**
 * Clear all ATGG session state keys and notify all active hook listeners
 */
export function clearAllSessionState() {
  try {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(SESSION_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
    window.dispatchEvent(new Event('atgg_session_reset'));
  } catch (e) {
    console.warn('[ATGG Session] Error clearing session:', e);
  }
}

/**
 * Custom React hook for persistent state that survives page refresh & navigations
 */
export function useSessionState(key, defaultValue) {
  const [state, setState] = useState(() => {
    return getSessionItem(key, defaultValue);
  });

  useEffect(() => {
    setSessionItem(key, state);
  }, [key, state]);

  useEffect(() => {
    const handleReset = () => {
      setState(defaultValue);
    };
    window.addEventListener('atgg_session_reset', handleReset);
    return () => window.removeEventListener('atgg_session_reset', handleReset);
  }, [defaultValue]);

  return [state, setState];
}
