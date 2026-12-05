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

export function useListenTogether({ onRemoteSync, onToast }: UseListenTogetherOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const manualDisconnectRef = useRef(false);
  const participantIdRef = useRef<string | null>(null);
  const onRemoteSyncRef = useRef(onRemoteSync);
  onRemoteSyncRef.current = onRemoteSync;
  const onToastRef = useRef(onToast);
  onToastRef.current = onToast;

  const [status, setStatus] = useState<SyncConnectionStatus>('disconnected');
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [room, setRoom] = useState<ListenTogetherRoomState | null>(null);
  const [messages, setMessages] = useState<ListenTogetherChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  const isHost = Boolean(room && participantId && room.hostId === participantId);

  const connect = useCallback(() => {
    const existing = wsRef.current;
    if (
      existing &&
      (existing.readyState === WebSocket.OPEN || existing.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    manualDisconnectRef.current = false;
    setStatus('connecting');
    setError(null);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socketUrl = `${protocol}//${window.location.host}/ws/listen-together`;
    const ws = new WebSocket(socketUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus('connected');
      setError(null);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (!data || typeof data.type !== 'string') return;

        if (data.type === 'welcome' && typeof data.participantId === 'string') {
          participantIdRef.current = data.participantId;
          setParticipantId(data.participantId);
          return;
        }

        if (data.type === 'room:state' && data.room) {
          const nextRoom = data.room as ListenTogetherRoomState;
          if (typeof data.participantId === 'string') {
            participantIdRef.current = data.participantId;
            setParticipantId(data.participantId);
          }
          setRoom(nextRoom);
          setError(null);

          const amIHost = participantIdRef.current === nextRoom.hostId;
          if (!amIHost) {
            const elapsed = nextRoom.isPlaying
              ? Math.max(0, (Date.now() - nextRoom.updatedAt) / 1000)
              : 0;
            onRemoteSyncRef.current({
              track: nextRoom.track,
              isPlaying: nextRoom.isPlaying,
              positionSec: nextRoom.positionSec + elapsed,
              updatedAt: nextRoom.updatedAt,
            });
          }
          return;
        }

        if (data.type === 'sync:state') {
          const elapsed = data.isPlaying
            ? Math.max(0, (Date.now() - (data.updatedAt || Date.now())) / 1000)
            : 0;
          const syncedPos = Number(data.positionSec || 0) + elapsed;
          setRoom((prev) =>
            prev
              ? {
                  ...prev,
                  track: data.track ?? null,
                  isPlaying: Boolean(data.isPlaying),
                  positionSec: Number(data.positionSec || 0),
                  updatedAt: Number(data.updatedAt || Date.now()),
                }
              : prev
          );
          onRemoteSyncRef.current({
            track: (data.track as TrackItem | null) ?? null,
            isPlaying: Boolean(data.isPlaying),
            positionSec: syncedPos,
            updatedAt: Number(data.updatedAt || Date.now()),
          });
          return;
        }

        if (data.type === 'room:chat' && data.message) {
          setMessages((prev) => [...prev.slice(-49), data.message as ListenTogetherChatMessage]);
          return;
        }

        if (data.type === 'room:left') {
          setRoom(null);
          setMessages([]);
          return;
        }

        if (data.type === 'room:error' && typeof data.error === 'string') {
          setError(data.error);
          onToastRef.current?.(data.error);
        }
      } catch {
        // Ignore malformed payloads
      }
    };

    ws.onclose = () => {
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
      setStatus('disconnected');
      setRoom(null);
      if (!manualDisconnectRef.current) {
        if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = window.setTimeout(() => {
          connect();
        }, 3000);
      }
    };

    ws.onerror = () => {
      setError('Unable to reach Listen Together server');
    };
  }, []);

  const disconnect = useCallback(() => {
    manualDisconnectRef.current = true;
    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    const ws = wsRef.current;
    if (ws) {
      ws.close();
      wsRef.current = null;
    }
    setStatus('disconnected');
    setRoom(null);
    setMessages([]);
  }, []);

  // Connect automatically on mount
  useEffect(() => {
    connect();
    return () => {
      manualDisconnectRef.current = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [connect]);

  const sendPayload = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setError('Not connected to Listen Together server');
      return false;
    }
    ws.send(JSON.stringify(payload));
    return true;
  }, []);

  const createRoom = useCallback(
    (
      displayName: string,
      initialState?: { track: TrackItem | null; isPlaying: boolean; positionSec: number }
    ) => {
      setError(null);
      setMessages([]);
      return sendPayload({
        type: 'room:create',
        displayName,
        track: initialState?.track || null,
        isPlaying: Boolean(initialState?.isPlaying),
        positionSec: initialState?.positionSec || 0,
      });
    },
    [sendPayload]
  );

  const joinRoom = useCallback(
    (code: string, displayName: string) => {
      setError(null);
      setMessages([]);
      return sendPayload({
        type: 'room:join',
        code,
        displayName,
      });
    },
    [sendPayload]
  );

  const leaveRoom = useCallback(() => {
    sendPayload({ type: 'room:leave' });
    setRoom(null);
    setMessages([]);
  }, [sendPayload]);

  const broadcastHostSync = useCallback(
    (state: { track?: TrackItem | null; isPlaying?: boolean; positionSec?: number }) => {
      if (!room || !isHost) return;
      sendPayload({
        type: 'sync:state',
        ...state,
      });
    },
    [isHost, room, sendPayload]
  );

  const sendChatMessage = useCallback(
    (text: string) => {
      if (!room || !text.trim()) return;
      sendPayload({ type: 'room:chat', text: text.trim() });
    },
    [room, sendPayload]
  );

  const manualResync = useCallback(() => {
    if (!room) return;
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
