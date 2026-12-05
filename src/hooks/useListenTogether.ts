import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ListenTogetherChatMessage,
  ListenTogetherRoomState,
  TrackItem,
} from '../types/music';

export type SyncConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export interface RemoteSyncPayload {
  track: TrackItem | null;
  isPlaying: boolean;
  positionSec: number;
  updatedAt: number;
}

interface UseListenTogetherOptions {
  onRemoteSync: (payload: RemoteSyncPayload) => void;
  onToast?: (msg: string) => void;
}

const CLIENT_ID_KEY = 'auronix_lt_client_id_v1';

function getPersistentClientId(): string {
  try {
    const existing = sessionStorage.getItem(CLIENT_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `ax-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return `ax-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function useListenTogether({ onRemoteSync, onToast }: UseListenTogetherOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const sseRef = useRef<EventSource | null>(null);
  const transportRef = useRef<'ws' | 'sse' | 'http'>('ws');
  const reconnectTimerRef = useRef<number | null>(null);
  const wsFallbackTimerRef = useRef<number | null>(null);
  const wsKeepaliveTimerRef = useRef<number | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const manualDisconnectRef = useRef(false);

  const initialClientIdRef = useRef<string>(getPersistentClientId());
  const participantIdRef = useRef<string>(initialClientIdRef.current);
  const roomRef = useRef<ListenTogetherRoomState | null>(null);
  const lastRemoteSyncSignatureRef = useRef<string>('');

  const onRemoteSyncRef = useRef(onRemoteSync);
  onRemoteSyncRef.current = onRemoteSync;
  const onToastRef = useRef(onToast);
  onToastRef.current = onToast;

  const [status, setStatus] = useState<SyncConnectionStatus>('connecting');
  const [participantId, setParticipantId] = useState<string>(initialClientIdRef.current);
  const [room, setRoom] = useState<ListenTogetherRoomState | null>(null);
  const [messages, setMessages] = useState<ListenTogetherChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  roomRef.current = room;
  const isHost = Boolean(room && participantId && room.hostId === participantId);

  const clearTimers = useCallback(() => {
    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsFallbackTimerRef.current) {
      window.clearTimeout(wsFallbackTimerRef.current);
      wsFallbackTimerRef.current = null;
    }
    if (wsKeepaliveTimerRef.current) {
      window.clearInterval(wsKeepaliveTimerRef.current);
      wsKeepaliveTimerRef.current = null;
    }
  }, []);

  const applyRoomSyncIfNeeded = useCallback((nextRoom: ListenTogetherRoomState, forceSync = false) => {
    const amIHost = participantIdRef.current === nextRoom.hostId;
    if (amIHost) return;
    const elapsed = nextRoom.isPlaying
      ? Math.max(0, (Date.now() - nextRoom.updatedAt) / 1000)
      : 0;
    const sig = `${nextRoom.code}:${nextRoom.track?.videoId || 'none'}:${nextRoom.isPlaying}:${Math.round(nextRoom.positionSec)}:${nextRoom.updatedAt}`;
    if (!forceSync && sig === lastRemoteSyncSignatureRef.current) {
      return;
    }
    lastRemoteSyncSignatureRef.current = sig;
    onRemoteSyncRef.current({
      track: nextRoom.track,
      isPlaying: nextRoom.isPlaying,
      positionSec: nextRoom.positionSec + elapsed,
      updatedAt: nextRoom.updatedAt,
    });
  }, []);

  const handleServerEvent = useCallback(
    (rawData: string) => {
      try {
        const data = JSON.parse(rawData);
        if (!data || typeof data.type !== 'string') return;

        if (data.type === 'welcome' && typeof data.participantId === 'string') {
          participantIdRef.current = data.participantId;
          setParticipantId(data.participantId);
          setStatus('connected');
          setError(null);
          return;
        }

        if (data.type === 'room:state' && data.room) {
          const nextRoom = data.room as ListenTogetherRoomState;
          if (typeof data.participantId === 'string') {
            participantIdRef.current = data.participantId;
            setParticipantId(data.participantId);
          }
          setRoom(nextRoom);
          setStatus('connected');
          setError(null);
          if (Array.isArray(data.messages)) {
            setMessages(data.messages as ListenTogetherChatMessage[]);
          }
          applyRoomSyncIfNeeded(nextRoom);
          return;
        }

        if (data.type === 'sync:state') {
          const elapsed = data.isPlaying
            ? Math.max(0, (Date.now() - (data.updatedAt || Date.now())) / 1000)
            : 0;
          const syncedPos = Number(data.positionSec || 0) + elapsed;
          const updatedAt = Number(data.updatedAt || Date.now());
          const track = (data.track as TrackItem | null) ?? null;
          const isPlaying = Boolean(data.isPlaying);

          setRoom((prev) =>
            prev
              ? {
                  ...prev,
                  track,
                  isPlaying,
                  positionSec: Number(data.positionSec || 0),
                  updatedAt,
                }
              : prev
          );

          lastRemoteSyncSignatureRef.current = `${roomRef.current?.code || ''}:${track?.videoId || 'none'}:${isPlaying}:${Math.round(Number(data.positionSec || 0))}:${updatedAt}`;
          onRemoteSyncRef.current({
            track,
            isPlaying,
            positionSec: syncedPos,
            updatedAt,
          });
          return;
        }

        if (data.type === 'room:chat' && data.message) {
          const incoming = data.message as ListenTogetherChatMessage;
          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev;
            return [...prev.slice(-49), incoming];
          });
          return;
        }

        if (data.type === 'room:left') {
          setRoom(null);
          setMessages([]);
          lastRemoteSyncSignatureRef.current = '';
          return;
        }

        if (data.type === 'room:error' && typeof data.error === 'string') {
          setError(data.error);
          onToastRef.current?.(data.error);
        }
      } catch {
        // Ignore malformed payloads
      }
    },
    [applyRoomSyncIfNeeded]
  );

  const connectSse = useCallback(() => {
    if (sseRef.current) return;
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }

    transportRef.current = 'sse';
    const cid = encodeURIComponent(participantIdRef.current);
    const es = new EventSource(`/api/listen-together/events?clientId=${cid}`);
    sseRef.current = es;

    es.onopen = () => {
      setStatus('connected');
      setError(null);
    };

    es.onmessage = (ev) => {
      handleServerEvent(ev.data);
    };

    es.onerror = () => {
      if (sseRef.current === es) {
        es.close();
        sseRef.current = null;
      }
      // Keep existing room alive while reconnecting / polling over HTTP
      transportRef.current = 'http';
      if (!manualDisconnectRef.current) {
        if (roomRef.current) {
          setStatus('connected');
        } else {
          setStatus('connecting');
        }
        clearTimers();
        reconnectTimerRef.current = window.setTimeout(() => {
          connectSse();
        }, 3000);
      }
    };
  }, [clearTimers, handleServerEvent]);

  const connect = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }
    if (sseRef.current && sseRef.current.readyState !== EventSource.CLOSED) {
      return;
    }

    manualDisconnectRef.current = false;
    clearTimers();
    transportRef.current = 'ws';
    setStatus(roomRef.current ? 'connected' : 'connecting');
    setError(null);

    let ws: WebSocket;
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const cid = encodeURIComponent(participantIdRef.current);
      const socketUrl = `${protocol}//${window.location.host}/ws/listen-together?clientId=${cid}`;
      ws = new WebSocket(socketUrl);
      wsRef.current = ws;
    } catch {
      connectSse();
      return;
    }

    wsFallbackTimerRef.current = window.setTimeout(() => {
      if (ws.readyState !== WebSocket.OPEN) {
        try {
          ws.close();
        } catch {
          // Ignore
        }
        if (wsRef.current === ws) wsRef.current = null;
        connectSse();
      }
    }, 1800);

    ws.onopen = () => {
      if (wsFallbackTimerRef.current) {
        window.clearTimeout(wsFallbackTimerRef.current);
        wsFallbackTimerRef.current = null;
      }
      transportRef.current = 'ws';
      setStatus('connected');
      setError(null);

      if (wsKeepaliveTimerRef.current) window.clearInterval(wsKeepaliveTimerRef.current);
      wsKeepaliveTimerRef.current = window.setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'room:ping' }));
        }
      }, 15000);
    };

    ws.onmessage = (event) => {
      handleServerEvent(event.data);
    };

    ws.onclose = () => {
      if (wsFallbackTimerRef.current) {
        window.clearTimeout(wsFallbackTimerRef.current);
        wsFallbackTimerRef.current = null;
      }
      if (wsKeepaliveTimerRef.current) {
        window.clearInterval(wsKeepaliveTimerRef.current);
        wsKeepaliveTimerRef.current = null;
      }
      if (wsRef.current === ws) {
        wsRef.current = null;
      }

      if (transportRef.current === 'sse' || sseRef.current) return;

      // Never wipe room state on transient WS drop; transition cleanly to SSE + HTTP sync polling
      if (!manualDisconnectRef.current) {
        reconnectTimerRef.current = window.setTimeout(() => {
          connectSse();
        }, 400);
      }
    };

    ws.onerror = () => {
      if (wsFallbackTimerRef.current) {
        window.clearTimeout(wsFallbackTimerRef.current);
        wsFallbackTimerRef.current = null;
      }
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
      if (!manualDisconnectRef.current && !sseRef.current) {
        connectSse();
      }
    };
  }, [clearTimers, connectSse, handleServerEvent]);

  const disconnect = useCallback(() => {
    manualDisconnectRef.current = true;
    clearTimers();
    if (pollTimerRef.current) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    setStatus('disconnected');
    setRoom(null);
    setMessages([]);
    lastRemoteSyncSignatureRef.current = '';
  }, [clearTimers]);

  useEffect(() => {
    connect();
    return () => {
      manualDisconnectRef.current = true;
      clearTimers();
      if (pollTimerRef.current) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      try {
        wsRef.current?.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
      sseRef.current?.close();
      sseRef.current = null;
    };
  }, [clearTimers, connect]);

  // Reliable HTTP Room Poll Heartbeat while inside a room (guarantees sync even if WS/SSE get buffered by proxy)
  useEffect(() => {
    if (pollTimerRef.current) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (!room?.code) return;

    const activeCode = room.code;
    const pollMs = wsRef.current?.readyState === WebSocket.OPEN ? 5000 : 1800;

    pollTimerRef.current = window.setInterval(async () => {
      try {
        const res = await fetch(
          `/api/listen-together/room/${encodeURIComponent(activeCode)}?clientId=${encodeURIComponent(participantIdRef.current)}`
        );
        if (res.status === 404) {
          setRoom(null);
          setMessages([]);
          onToastRef.current?.('Listen Together session ended');
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        if (data?.room) {
          const nextRoom = data.room as ListenTogetherRoomState;
          setStatus('connected');
          setRoom(nextRoom);
          if (Array.isArray(data.messages)) {
            setMessages(data.messages as ListenTogetherChatMessage[]);
          }
          applyRoomSyncIfNeeded(nextRoom);
        }
      } catch {
        // Ignore transient network hiccups
      }
    }, pollMs);

    return () => {
      if (pollTimerRef.current) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [room?.code, applyRoomSyncIfNeeded]);

  const sendHttp = useCallback(
    async (endpoint: string, body: Record<string, unknown>) => {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId: participantIdRef.current,
            roomCode: roomRef.current?.code,
            ...body,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (typeof data?.error === 'string') {
            setError(data.error);
            onToastRef.current?.(data.error);
          }
          return false;
        }
        if (data?.room) {
          const nextRoom = data.room as ListenTogetherRoomState;
          if (typeof data.participantId === 'string') {
            participantIdRef.current = data.participantId;
            setParticipantId(data.participantId);
          }
          setStatus('connected');
          setRoom(nextRoom);
          if (Array.isArray(data.messages)) {
            setMessages(data.messages as ListenTogetherChatMessage[]);
          }
          setError(null);
          applyRoomSyncIfNeeded(nextRoom, true);
        }
        return true;
      } catch {
        setError('Unable to reach Listen Together server');
        return false;
      }
    },
    [applyRoomSyncIfNeeded]
  );

  const createRoom = useCallback(
    (
      displayName: string,
      initialState?: { track: TrackItem | null; isPlaying: boolean; positionSec: number }
    ) => {
      setError(null);
      setMessages([]);
      lastRemoteSyncSignatureRef.current = '';
      const cleanName = displayName.trim() || 'Listener';

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'room:create',
            displayName: cleanName,
            track: initialState?.track || null,
            isPlaying: Boolean(initialState?.isPlaying),
            positionSec: initialState?.positionSec || 0,
          })
        );
        return true;
      }

      // Immediate HTTP fallback works even before WS/SSE completes handshake
      void sendHttp('/api/listen-together/create', {
        displayName: cleanName,
        track: initialState?.track || null,
        isPlaying: Boolean(initialState?.isPlaying),
        positionSec: initialState?.positionSec || 0,
      });
      return true;
    },
    [sendHttp]
  );

  const joinRoom = useCallback(
    (code: string, displayName: string) => {
      setError(null);
      setMessages([]);
      lastRemoteSyncSignatureRef.current = '';
      const cleanName = displayName.trim() || 'Friend';

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'room:join',
            code,
            displayName: cleanName,
          })
        );
        return true;
      }

      void sendHttp('/api/listen-together/join', {
        code,
        displayName: cleanName,
      });
      return true;
    },
    [sendHttp]
  );

  const leaveRoom = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'room:leave' }));
    } else {
      void sendHttp('/api/listen-together/leave', {});
    }
    setRoom(null);
    setMessages([]);
    lastRemoteSyncSignatureRef.current = '';
  }, [sendHttp]);

  const broadcastHostSync = useCallback(
    (state: { track?: TrackItem | null; isPlaying?: boolean; positionSec?: number }) => {
      if (!room || !isHost) return;
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'sync:state', ...state }));
      } else {
        void fetch('/api/listen-together/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId: participantIdRef.current,
            roomCode: room.code,
            ...state,
          }),
        }).catch(() => {});
      }
    },
    [isHost, room]
  );

  const sendChatMessage = useCallback(
    (text: string) => {
      if (!room || !text.trim()) return;
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'room:chat', text: text.trim() }));
      } else {
        void sendHttp('/api/listen-together/chat', { text: text.trim() });
      }
    },
    [room, sendHttp]
  );

  const manualResync = useCallback(async () => {
    if (!room) return;
    try {
      const res = await fetch(
        `/api/listen-together/room/${encodeURIComponent(room.code)}?clientId=${encodeURIComponent(participantIdRef.current)}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data?.room) {
          const fresh = data.room as ListenTogetherRoomState;
          setRoom(fresh);
          const elapsed = fresh.isPlaying
            ? Math.max(0, (Date.now() - fresh.updatedAt) / 1000)
            : 0;
          lastRemoteSyncSignatureRef.current = '';
          onRemoteSyncRef.current({
            track: fresh.track,
            isPlaying: fresh.isPlaying,
            positionSec: fresh.positionSec + elapsed,
            updatedAt: fresh.updatedAt,
          });
          onToastRef.current?.('Synced to room playback position');
          return;
        }
      }
    } catch {
      // Fall back to cached room state
    }

    const elapsed = room.isPlaying
      ? Math.max(0, (Date.now() - room.updatedAt) / 1000)
      : 0;
    onRemoteSyncRef.current({
      track: room.track,
      isPlaying: room.isPlaying,
      positionSec: room.positionSec + elapsed,
      updatedAt: room.updatedAt,
    });
    onToastRef.current?.('Synced to room playback position');
  }, [room]);

  return {
    status,
    participantId,
    room,
    isHost,
    messages,
    error,
    connect,
    disconnect,
    createRoom,
    joinRoom,
    leaveRoom,
    broadcastHostSync,
    sendChatMessage,
    manualResync,
  };
}
