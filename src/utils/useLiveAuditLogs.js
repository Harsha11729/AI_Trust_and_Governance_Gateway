import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Custom React hook for live real-time audit logs via SSE + resilient fallback polling
 */
export function useLiveAuditLogs(filter = {}, currentUser = null) {
  const [logs, setLogs] = useState([]);
  const [liveConnected, setLiveConnected] = useState(false);
  const [lastEventTime, setLastEventTime] = useState(null);
  const [newLogToast, setNewLogToast] = useState(null);
  const filterRef = useRef(filter);
  const userRef = useRef(currentUser);

  useEffect(() => {
    filterRef.current = filter;
  }, [filter.action, filter.search, filter.model, filter.userId]);

  useEffect(() => {
    userRef.current = currentUser;
  }, [currentUser]);

  // Initial fetch and manual refresh
  const fetchLogs = useCallback(async () => {
    const { action = 'ALL', search = '', model = 'ALL', userId } = filterRef.current || {};
    const params = new URLSearchParams();
    if (action !== 'ALL') params.append('action', action);
    if (search) params.append('search', search);
    if (model !== 'ALL') params.append('model', model);
    if (userId && userId !== 'ALL') params.append('userId', userId);

    try {
      const headers = { 'x-api-key': 'atgg_sec_gateway_2026' };
      const token = userRef.current?.token || localStorage.getItem('atgg_auth_token') || localStorage.getItem('atgg_jwt_token');
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (userRef.current?.role) headers['x-user-role'] = userRef.current.role;

      const res = await fetch(`/api/governance/logs?${params.toString()}`, {
        headers
      });
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
        setLastEventTime(new Date());
      }
    } catch (err) {
      console.warn('[ATGG LiveLogs] Fetch failed:', err.message);
    }
  }, []);

  // 1. Initial Load & Filter Change
  useEffect(() => {
    fetchLogs();
  }, [fetchLogs, filter.action, filter.search, filter.model, filter.userId, currentUser?.id, currentUser?.role]);

  // 2. Real-Time SSE Stream Listener (Instant Zero-Latency Updates)
  useEffect(() => {
    let es = null;
    let reconnectTimeout = null;

    const connectSSE = () => {
      try {
        es = new EventSource('/api/governance/events');

        es.onopen = () => {
          setLiveConnected(true);
        };

        es.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'NEW_LOG' && data.log) {
              const newLog = data.log;
              const activeUser = userRef.current;

              // Enforce client-side least privilege filtering on live SSE stream
              if (activeUser && activeUser.role !== 'ADMIN' && activeUser.role !== 'AUDITOR') {
                const isOwnLog = (newLog.userId && newLog.userId === activeUser.id) ||
                                 (newLog.userEmail && newLog.userEmail === activeUser.email);
                if (!isOwnLog) {
                  return; // Strictly isolate: drop other users' logs
                }
              }

              const { action = 'ALL', search = '' } = filterRef.current || {};

              // Check if new log passes active local filters
              const matchesAction = action === 'ALL' || newLog.decision?.action === action;
              const q = (search || '').toLowerCase();
              const matchesSearch = !q ||
                (newLog.rawPrompt && newLog.rawPrompt.toLowerCase().includes(q)) ||
                (newLog.promptId && newLog.promptId.toLowerCase().includes(q)) ||
                (newLog.model && newLog.model.toLowerCase().includes(q));

              if (matchesAction && matchesSearch) {
                setLogs((prev) => {
                  const exists = prev.some(l => l.promptId === newLog.promptId);
                  if (exists) return prev;
                  return [newLog, ...prev];
                });
              }

              setLastEventTime(new Date());

              // Trigger ephemeral toast alert
              setNewLogToast({
                promptId: newLog.promptId,
                rawPrompt: newLog.rawPrompt || newLog.cleanPrompt,
                model: newLog.model,
                action: newLog.decision?.action || 'ALLOW',
                trustScore: newLog.trustScore,
                source: newLog.userContext?.sourceType || 'Proxy / Gateway'
              });

              setTimeout(() => {
                setNewLogToast((current) => (current?.promptId === newLog.promptId ? null : current));
              }, 4500);
            }
          } catch (e) {
            console.warn('[ATGG LiveLogs] Malformed SSE packet:', e);
          }
        };

        es.onerror = () => {
          setLiveConnected(false);
          if (es) {
            es.close();
            es = null;
          }
          // Retry connection in 3 seconds
          reconnectTimeout = setTimeout(connectSSE, 3000);
        };
      } catch (err) {
        setLiveConnected(false);
      }
    };

    connectSSE();

    // 3. Fallback Periodic Polling (every 3.5s) to guarantee zero missed logs
    const fallbackPoll = setInterval(fetchLogs, 3500);

    return () => {
      if (es) es.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      clearInterval(fallbackPoll);
    };
  }, [fetchLogs]);

  return {
    logs,
    liveConnected,
    lastEventTime,
    newLogToast,
    refresh: fetchLogs,
    clearToast: () => setNewLogToast(null)
  };
}
