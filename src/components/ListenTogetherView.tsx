import {
  ArrowLeft,
  Check,
  Copy,
  Disc3,
  LogOut,
  Radio,
  RefreshCw,
  Send,
  Settings,
  Share2,
  Users,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { SyncConnectionStatus } from '../hooks/useListenTogether';
import type { ListenTogetherChatMessage, ListenTogetherRoomState } from '../types/music';
import { CoverArt } from './CoverArt';

interface ListenTogetherViewProps {
  status: SyncConnectionStatus;
  room: ListenTogetherRoomState | null;
  participantId: string | null;
  isHost: boolean;
  messages: ListenTogetherChatMessage[];
  error: string | null;
  initialDisplayName: string;
  initialRoomCode?: string;
  onBack: () => void;
  onOpenSettings: () => void;
  onConnect: () => void;
  onDisconnect: () => void;
  onCreateRoom: (displayName: string) => void;
  onJoinRoom: (code: string, displayName: string) => void;
  onLeaveRoom: () => void;
  onResync: () => void;
  onSendMessage: (text: string) => void;
  onToast: (msg: string) => void;
}

const CODE_CHARS_LEN = 8;
const QUICK_REACTIONS = ['🔥', '❤️', '🎵', '✨', '🎧'];

function formatRoomCode(code: string): string {
  const clean = code.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (clean.length <= 4) return clean;
  return `${clean.slice(0, 4)} ${clean.slice(4, 8)}`;
}

export function ListenTogetherView({
  status,
  room,
  participantId,
  isHost,
  messages,
  error,
  initialDisplayName,
  initialRoomCode = '',
  onBack,
  onOpenSettings,
  onConnect,
  onDisconnect,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onResync,
  onSendMessage,
  onToast,
}: ListenTogetherViewProps) {
  const [displayName, setDisplayName] = useState(initialDisplayName || 'Listener');
  const [codeChars, setCodeChars] = useState<string[]>(() => {
    const clean = initialRoomCode.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, CODE_CHARS_LEN);
    return Array.from({ length: CODE_CHARS_LEN }, (_, idx) => clean[idx] || '');
  });
  const [copiedCode, setCopiedCode] = useState(false);
  const [chatText, setChatText] = useState('');
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (initialDisplayName && (displayName === '' || displayName === 'Listener')) {
      setDisplayName(initialDisplayName);
    }
  }, [displayName, initialDisplayName]);

  useEffect(() => {
    const clean = initialRoomCode.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, CODE_CHARS_LEN);
    if (clean) {
      setCodeChars(Array.from({ length: CODE_CHARS_LEN }, (_, idx) => clean[idx] || ''));
    }
  }, [initialRoomCode]);

  const joinedCode = codeChars.join('');
  const isCodeComplete = joinedCode.length === CODE_CHARS_LEN;
  const effectiveName = displayName.trim() || 'Listener';

  const extractRoomCode = (raw: string) => {
    const roomParamMatch = raw.match(/[?&]room=([a-zA-Z0-9]{8})/i);
    if (roomParamMatch) return roomParamMatch[1].toUpperCase();
    return raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  };

  const handleBoxChange = (idx: number, raw: string) => {
    const cleaned = extractRoomCode(raw);
    if (!cleaned) {
      setCodeChars((prev) => {
        const next = [...prev];
        next[idx] = '';
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      setCodeChars((prev) => {
        const next = [...prev];
        for (let i = 0; i < cleaned.length && idx + i < CODE_CHARS_LEN; i++) {
          next[idx + i] = cleaned[i];
        }
        return next;
      });
      const focusIdx = Math.min(CODE_CHARS_LEN - 1, idx + cleaned.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    setCodeChars((prev) => {
      const next = [...prev];
      next[idx] = cleaned[0];
      return next;
    });
    if (idx < CODE_CHARS_LEN - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleBoxKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !codeChars[idx] && idx > 0) {
      e.preventDefault();
      inputRefs.current[idx - 1]?.focus();
      setCodeChars((prev) => {
        const next = [...prev];
        next[idx - 1] = '';
        return next;
      });
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < CODE_CHARS_LEN - 1) {
      inputRefs.current[idx + 1]?.focus();
    } else if (e.key === 'Enter' && isCodeComplete) {
      e.preventDefault();
      onJoinRoom(joinedCode, effectiveName);
    }
  };

  const handleBoxPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = extractRoomCode(e.clipboardData.getData('text'));
    if (!pasted) return;
    e.preventDefault();
    const sliced = pasted.slice(0, CODE_CHARS_LEN);
    setCodeChars(Array.from({ length: CODE_CHARS_LEN }, (_, idx) => sliced[idx] || ''));
    const focusIdx = Math.min(CODE_CHARS_LEN - 1, sliced.length - 1);
    if (focusIdx >= 0) inputRefs.current[focusIdx]?.focus();
  };

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopiedCode(true);
      onToast(`Copied room code ${formatRoomCode(room.code)}`);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      onToast(`Room code: ${formatRoomCode(room.code)}`);
    }
  };

  const handleShareRoom = async () => {
    if (!room) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Join my Auronix Listen Together room',
          text: `Listen together on Auronix! Room code: ${formatRoomCode(room.code)}`,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      onToast('Copied room invite link to clipboard');
    } catch {
      onToast(`Invite link: ${shareUrl}`);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="glass-pill min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-slate-700 dark:text-white active:scale-95 transition-transform cursor-pointer"
            aria-label="Go back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="glass-pill inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-xs font-semibold text-slate-700 dark:text-neutral-200 active:scale-95 transition-transform cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
              Listen Together
            </h1>
            {room && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold">
                <Radio className="w-3 h-3 animate-pulse" />
                Live
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-neutral-400 leading-relaxed">
            One song, one position, together. Create a room and share the code with friends.
          </p>
        </div>
      </div>

      {/* Sync Engine Card */}
      <div className="glass-card rounded-2xl p-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              status === 'connected'
                ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.75)]'
                : status === 'connecting'
                  ? 'bg-amber-400 animate-pulse'
                  : 'bg-slate-400'
            }`}
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {status === 'connected'
                ? 'Live Sync Connected'
                : status === 'connecting'
                  ? 'Ready (Syncing Live Channel...)'
                  : 'Offline · Tap Reconnect'}
            </p>
            <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
              Auronix Sync · WebSocket + Live SSE + Poll Backup
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={status === 'connected' ? onDisconnect : onConnect}
          className="glass-pill px-4 min-h-[38px] rounded-full text-xs font-semibold text-slate-900 dark:text-white active:scale-95 transition-transform cursor-pointer shrink-0"
        >
          {status === 'connected' ? 'Disconnect' : 'Reconnect'}
        </button>
      </div>

      {error && (
        <div className="rounded-2xl bg-[#FA243C]/12 border border-[#FA243C]/30 px-4 py-3 text-xs font-medium text-[#FA243C]">
          {error}
        </div>
      )}

      {/* Lobby View */}
      {!room ? (
        <div className="space-y-6 animate-view-enter">
          <div className="space-y-2">
            <label
              htmlFor="lt-display-name"
              className="block text-sm font-semibold text-slate-800 dark:text-neutral-200"
            >
              Display name
            </label>
            <input
              id="lt-display-name"
              type="text"
              value={displayName}
              maxLength={32}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Enter your name..."
              className="glass-input w-full h-12 px-4 rounded-2xl text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FA243C]"
            />
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              The name everyone in the room sees
            </p>
          </div>

          <button
            type="button"
            onClick={() => onCreateRoom(effectiveName)}
            className="w-full h-12 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-semibold text-sm hover:opacity-95 active:scale-[0.98] transition-transform cursor-pointer shadow-lg"
          >
            Create room
          </button>

          <div className="relative flex items-center justify-center py-1">
            <div className="w-full border-t border-black/[0.08] dark:border-white/[0.08]" />
            <span className="px-4 text-xs font-medium text-slate-500 dark:text-neutral-400 bg-transparent whitespace-nowrap">
              or join with a code
            </span>
            <div className="w-full border-t border-black/[0.08] dark:border-white/[0.08]" />
          </div>

          {/* 8-Box Room Code Input */}
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            {codeChars.map((ch, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="text"
                autoCapitalize="characters"
                maxLength={2}
                value={ch}
                onChange={(e) => handleBoxChange(idx, e.target.value)}
                onKeyDown={(e) => handleBoxKeyDown(idx, e)}
                onPaste={handleBoxPaste}
                aria-label={`Room code character ${idx + 1}`}
                className="glass-input w-9 h-12 sm:w-12 sm:h-14 text-center font-mono-tabular text-base sm:text-lg font-bold uppercase rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FA243C] transition-shadow"
              />
            ))}
          </div>

          <button
            type="button"
            disabled={!isCodeComplete}
            onClick={() => onJoinRoom(joinedCode, effectiveName)}
            className="w-full h-12 rounded-full bg-[#FA243C] text-white font-semibold text-sm hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-35 cursor-pointer shadow-lg shadow-[#FA243C]/25"
          >
            Join room
          </button>

          <p className="text-center text-xs text-slate-500 dark:text-neutral-400">
            Powered by Auronix Live Sync · Syncs tracks, play/pause, chat, and timestamp live.
          </p>
        </div>
      ) : (
        /* Active Room View */
        <div className="space-y-6 animate-view-enter">
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-neutral-400">
                  Room code
                </p>
                <p className="font-mono-tabular text-3xl sm:text-4xl font-bold tracking-wider text-slate-900 dark:text-white mt-1">
                  {formatRoomCode(room.code)}
                </p>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1.5">
                  {isHost
                    ? `You are the host · ${room.participants.length} listening`
                    : `Joined live session · ${room.participants.length} listening`}
                </p>
              </div>
              {!isHost && (
                <button
                  type="button"
                  onClick={onResync}
                  className="glass-pill inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-full text-xs font-semibold text-[#FA243C] active:scale-95 transition-transform cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sync Now</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCopyCode}
                className="glass-pill w-11 h-11 rounded-full flex items-center justify-center text-slate-700 dark:text-white active:scale-90 transition-transform cursor-pointer"
                title="Copy room code"
                aria-label="Copy room code"
              >
                {copiedCode ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={handleShareRoom}
                className="glass-pill inline-flex items-center gap-2 px-4 h-11 rounded-full text-xs font-semibold text-slate-700 dark:text-white active:scale-95 transition-transform cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Invite Link</span>
              </button>
            </div>
          </div>

          {/* Current Room Track Sync Preview */}
          <div className="glass-card rounded-2xl p-4 flex items-center gap-3.5">
            {room.track ? (
              <>
                <CoverArt
                  src={room.track.thumbnail}
                  alt={room.track.title}
                  className="w-12 h-12 shrink-0 shadow"
                  roundedClass="rounded-xl"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FA243C]">
                    {room.isPlaying ? 'Now Syncing · Playing' : 'Room Paused'}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {room.track.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                    {room.track.artistText}
                  </p>
                </div>
                {!isHost ? (
                  <button
                    type="button"
                    onClick={onResync}
                    className="px-4 min-h-[38px] rounded-full bg-[#FA243C] text-white text-xs font-semibold shrink-0 cursor-pointer hover:brightness-110 active:scale-95 transition-transform"
                  >
                    Play Sync
                  </button>
                ) : (
                  room.isPlaying && (
                    <div className="flex items-end gap-0.5 h-4 pr-1 shrink-0" aria-hidden="true">
                      <span className="eq-bar w-0.5 h-full bg-[#FA243C] rounded-full" />
                      <span className="eq-bar w-0.5 h-3 bg-[#FA243C] rounded-full" style={{ animationDelay: '0.2s' }} />
                      <span className="eq-bar w-0.5 h-3.5 bg-[#FA243C] rounded-full" style={{ animationDelay: '0.4s' }} />
                    </div>
                  )
                )}
              </>
            ) : (
              <div className="flex items-center gap-3 text-slate-500 dark:text-neutral-400 py-1">
                <Disc3 className="w-5 h-5 text-[#FA243C]" />
                <p className="text-xs font-medium">
                  {isHost
                    ? 'Play any song in Auronix to stream it together with everyone in this room.'
                    : 'Waiting for host to play a track...'}
                </p>
              </div>
            )}
          </div>

          {/* Participants List */}
          <div className="glass-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#FA243C]" />
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  In the room
                </span>
                <span className="px-2 py-0.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] font-mono-tabular text-[11px] font-semibold text-slate-700 dark:text-neutral-200">
                  {room.participants.length}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {room.participants.map((p) => {
                const isSelf = p.id === participantId;
                return (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]"
                  >
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#FA243C]/85 to-[#991B2D] text-white font-bold text-sm flex items-center justify-center shrink-0 uppercase">
                      {p.name.charAt(0) || 'L'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {p.name}
                        </span>
                        {p.isHost && (
                          <span className="px-2 py-0.5 rounded-full bg-[#FA243C]/15 text-[#FA243C] text-[10px] font-bold">
                            host
                          </span>
                        )}
                      </div>
                      {isSelf && (
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                          you
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Reactions & Chat */}
          <div className="glass-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-neutral-300">
                Room Vibe &amp; Chat
              </p>
              <div className="flex items-center gap-1">
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onSendMessage(emoji)}
                    className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-sm flex items-center justify-center active:scale-75 transition-transform cursor-pointer"
                    aria-label={`Send ${emoji} reaction`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {messages.length > 0 && (
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`text-xs ${
                      m.kind === 'system'
                        ? 'text-slate-500 dark:text-neutral-400 italic'
                        : 'text-slate-800 dark:text-neutral-200'
                    }`}
                  >
                    {m.kind === 'chat' ? (
                      <>
                        <span className="font-semibold text-[#FA243C]">{m.senderName}: </span>
                        <span>{m.text}</span>
                      </>
                    ) : (
                      <span>{m.text}</span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatText.trim()) return;
                onSendMessage(chatText.trim());
                setChatText('');
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={chatText}
                maxLength={180}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Say something to the room..."
                className="glass-input flex-1 h-10 px-4 rounded-full text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FA243C]"
              />
              <button
                type="submit"
                disabled={!chatText.trim()}
                className="w-10 h-10 rounded-full bg-[#FA243C] text-white flex items-center justify-center disabled:opacity-40 active:scale-90 transition-transform cursor-pointer shrink-0"
                aria-label="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onLeaveRoom}
              className="glass-pill inline-flex items-center gap-2 px-5 h-11 rounded-full text-xs font-semibold text-slate-900 dark:text-white hover:text-[#FA243C] active:scale-95 transition-transform cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Leave room</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
