'use client';

import { useEffect, useRef } from 'react';
import { getAccessToken, useSession } from './auth-client';

export type SyncEventType =
  | 'listing:updated'
  | 'listing:public'
  | 'order:updated'
  | 'payment:updated'
  | 'notification:created'
  | 'notification:updated'
  | 'sellerApplication:updated'
  | 'category:updated'
  | 'review:updated'
  | 'review:public'
  | 'user:updated'
  | 'wishlist:updated'
  | 'sync:reconnect';

export type SyncEvent = {
  type: SyncEventType;
  scope?: 'public' | 'private' | 'admin';
  seq?: number;
  at?: number;
  entityId?: string;
  listingId?: string;
  status?: string;
  orderStatus?: string;
  paymentStatus?: string;
  featured?: boolean;
  slug?: string;
  action?: string;
};

type Listener = (ev: SyncEvent) => void;

const rawBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api')
  .trim()
  .replace(/\/+$/, '');
const API_BASE = rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;
const BC_NAME = 'bechedaw-realtime';

const listeners = new Set<Listener>();
let activeAbort: AbortController | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let stopTimer: ReturnType<typeof setTimeout> | null = null;
let attempt = 0;
let currentMode: 'none' | 'public' | 'private' = 'none';
let currentUserKey: string | null = null;
let desiredAuthenticated = false;
let desiredUserKey: string | null = null;
let hasEverConnected = false;
let streamConnected = false;
let lastSeq = 0;
let bc: BroadcastChannel | null = null;
let onlineBound = false;
let lastFallbackReconcileAt = 0;

function ensureBroadcastChannel() {
  if (typeof window === 'undefined' || bc || typeof BroadcastChannel === 'undefined') return;
  try {
    bc = new BroadcastChannel(BC_NAME);
    bc.onmessage = (e) => {
      const data = e.data as SyncEvent | undefined;
      if (data?.type) {
        notifyListeners(data, false);
      }
    };
  } catch {
    bc = null;
  }
}

function notifyListeners(ev: SyncEvent, broadcast = true) {
  for (const fn of listeners) {
    try {
      fn(ev);
    } catch {}
  }
  if (broadcast && bc && ev.type !== 'sync:reconnect') {
    try {
      bc.postMessage(ev);
    } catch {}
  }
}

export function broadcastLocalSync(type: SyncEventType, detail: Omit<SyncEvent, 'type'> = {}) {
  ensureBroadcastChannel();
  const ev: SyncEvent = { type, at: Date.now(), ...detail };
  notifyListeners(ev, true);
}

function parseSseChunk(
  buffer: string,
  onEvent: (event: string, data: string, id?: string) => void
): string {
  let remaining = buffer;
  let sepIdx = remaining.indexOf('\n\n');
  while (sepIdx !== -1) {
    const rawBlock = remaining.slice(0, sepIdx);
    remaining = remaining.slice(sepIdx + 2);
    sepIdx = remaining.indexOf('\n\n');

    let eventName = 'message';
    let id: string | undefined;
    const dataLines: string[] = [];

    for (const rawLine of rawBlock.split('\n')) {
      const line = rawLine.replace(/\r$/, '');
      if (!line || line.startsWith(':')) continue;
      if (line.startsWith('event:')) eventName = line.slice(6).trim();
      else if (line.startsWith('id:')) id = line.slice(3).trim();
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart());
    }

    if (dataLines.length) {
      onEvent(eventName, dataLines.join('\n'), id);
    }
  }
  return remaining;
}

function clearReconnect() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

function teardownStream() {
  clearReconnect();
  streamConnected = false;
  if (activeAbort) {
    const ctrl = activeAbort;
    activeAbort = null;
    try {
      ctrl.abort();
    } catch {}
  }
  currentMode = 'none';
  currentUserKey = null;
}

function scheduleReconnect() {
  if (listeners.size === 0 || reconnectTimer) return;
  const baseDelay = Math.min(15000, 1000 * Math.pow(2, attempt));
  const jitter = Math.floor(Math.random() * 400);
  attempt += 1;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    if (listeners.size > 0) void connectStream();
  }, baseDelay + jitter);
}

async function connectStream() {
  if (typeof window === 'undefined' || listeners.size === 0) return;
  clearReconnect();

  const wantPrivate = desiredAuthenticated && Boolean(desiredUserKey);
  const wantMode: 'public' | 'private' = wantPrivate ? 'private' : 'public';
  const wantKey = wantPrivate ? desiredUserKey : null;

  if (activeAbort && currentMode === wantMode && currentUserKey === wantKey) {
    return;
  }

  teardownStream();
  const controller = new AbortController();
  activeAbort = controller;
  currentMode = wantMode;
  currentUserKey = wantKey;

  try {
    const headers: Record<string, string> = { Accept: 'text/event-stream' };
    let url = `${API_BASE}/events/public`;

    if (wantPrivate) {
      const token = await getAccessToken();
      if (!token || controller.signal.aborted) {
        if (!controller.signal.aborted) {
          activeAbort = null;
          currentMode = 'none';
          currentUserKey = null;
          scheduleReconnect();
        }
        return;
      }
      headers.Authorization = `Bearer ${token}`;
      url = `${API_BASE}/events/stream`;
    }

    const res = await fetch(url, {
      method: 'GET',
      headers,
      credentials: 'include',
      cache: 'no-store',
      signal: controller.signal,
    });

    if (!res.ok || !res.body) {
      throw new Error(`SSE HTTP ${res.status}`);
    }

    // Connected cleanly: reset backoff & emit reconnect signal if recovering from a drop.
    const isReconnect = hasEverConnected;
    hasEverConnected = true;
    streamConnected = true;
    attempt = 0;
    lastSeq = 0;

    if (isReconnect) {
      notifyListeners({ type: 'sync:reconnect', at: Date.now() }, false);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (!controller.signal.aborted) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      buffer = parseSseChunk(buffer, (eventName, dataStr, idStr) => {
        if (eventName === 'connected') {
          const parsedSeq = Number(idStr || 0);
          if (Number.isFinite(parsedSeq) && parsedSeq > 0) lastSeq = parsedSeq;
          return;
        }
        let parsed: SyncEvent | null = null;
        try {
          parsed = JSON.parse(dataStr) as SyncEvent;
        } catch {
          return;
        }
        const evSeq = Number(parsed?.seq ?? idStr ?? 0);
        if (evSeq > 0) {
          if (evSeq <= lastSeq) return; // Deduplicate / ignore out-of-order frames
          lastSeq = evSeq;
        }
        if (parsed?.type) {
          // Do not re-broadcast server SSE events across tabs — every tab has its own server stream.
          notifyListeners(parsed, false);
        }
      });
    }

    // Stream ended unexpectedly; reconnect cleanly.
    if (!controller.signal.aborted && activeAbort === controller) {
      streamConnected = false;
      activeAbort = null;
      currentMode = 'none';
      currentUserKey = null;
      scheduleReconnect();
    }
  } catch {
    if (!controller.signal.aborted && activeAbort === controller) {
      streamConnected = false;
      activeAbort = null;
      currentMode = 'none';
      currentUserKey = null;
      scheduleReconnect();
    }
  }
}

function handleOnline() {
  if (listeners.size === 0) return;
  attempt = 0;
  if (!activeAbort || !streamConnected) {
    void connectStream();
  } else {
    notifyListeners({ type: 'sync:reconnect', at: Date.now() }, false);
  }
}

// Safe fallback when SSE is unavailable/disconnected: silently reconcile on tab return without flickering healthy streams.
function handleVisibilityFallback() {
  if (typeof document === 'undefined' || document.visibilityState !== 'visible') return;
  if (listeners.size === 0 || streamConnected) return;
  attempt = 0;
  if (!activeAbort) {
    void connectStream();
  }
  const now = Date.now();
  if (now - lastFallbackReconcileAt >= 10000) {
    lastFallbackReconcileAt = now;
    notifyListeners({ type: 'sync:reconnect', at: now }, false);
  }
}

export function resetRealtimeForAuthChange() {
  hasEverConnected = false;
  lastSeq = 0;
  attempt = 0;
  teardownStream();
  if (listeners.size > 0) {
    void connectStream();
  }
}

function ensureConnectionTarget(isAuthenticated: boolean, userKey: string | null) {
  desiredAuthenticated = isAuthenticated;
  desiredUserKey = userKey;
  if (listeners.size === 0) return;

  const wantMode: 'public' | 'private' = isAuthenticated && userKey ? 'private' : 'public';
  if (currentMode !== wantMode || currentUserKey !== (isAuthenticated ? userKey : null)) {
    lastSeq = 0;
    attempt = 0;
    void connectStream();
  }
}

export function useRealtimeSync(
  eventTypes: SyncEventType[],
  onSync: (ev: SyncEvent) => void,
  debounceMs = 150
) {
  const { data: session, isPending } = useSession();
  const user = session?.user as { id?: string; _id?: string; role?: string } | undefined;
  const userId = user?.id || user?._id || null;
  const userKey = userId ? `${userId}:${user?.role || ''}` : null;

  const callbackRef = useRef(onSync);
  callbackRef.current = onSync;

  const typesKey = eventTypes.join('|');

  useEffect(() => {
    if (isPending && !userKey) return;
    ensureConnectionTarget(Boolean(userKey), userKey);
  }, [isPending, userKey]);

  useEffect(() => {
    ensureBroadcastChannel();
    if (!onlineBound && typeof window !== 'undefined') {
      onlineBound = true;
      window.addEventListener('online', handleOnline);
      document.addEventListener('visibilitychange', handleVisibilityFallback);
    }

    if (stopTimer) {
      clearTimeout(stopTimer);
      stopTimer = null;
    }

    const typeSet = new Set(typesKey.split('|').filter(Boolean));
    let timer: ReturnType<typeof setTimeout> | null = null;
    let lastEvent: SyncEvent | null = null;

    const listener: Listener = (ev) => {
      if (ev.type !== 'sync:reconnect' && !typeSet.has(ev.type)) return;
      lastEvent = ev;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        if (lastEvent) callbackRef.current(lastEvent);
      }, debounceMs);
    };

    listeners.add(listener);
    if (activeAbort === null && !reconnectTimer) {
      void connectStream();
    }

    return () => {
      if (timer) clearTimeout(timer);
      listeners.delete(listener);
      if (listeners.size === 0) {
        // Brief grace window prevents stream churn during Next.js route navigation.
        stopTimer = setTimeout(() => {
          stopTimer = null;
          if (listeners.size === 0) {
            teardownStream();
            hasEverConnected = false;
            lastSeq = 0;
          }
        }, 1200);
      }
    };
  }, [typesKey, debounceMs]);
}
