import type { User } from 'firebase/auth';
import {
  ChevronLeft,
  Disc3,
  Download,
  FolderHeart,
  Heart,
  Home,
  ListMusic,
  ListPlus,
  LogIn,
  MessageSquareQuote,
  Moon,
  Music,
  Palette,
  Pause,
  Play,
  Radio,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Sun,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RepeatMode, TrackItem } from '../types/music';
import { UI_STYLES, type UiStyleId } from '../utils/libraryStorage';
import { APPLE_SPRING, DOCK_SPRING } from '../utils/motionPresets';
import { usePlaybackTime } from '../utils/playbackClock';
import { CoverArt } from './CoverArt';

export interface ApplePlayerChromeProps {
  track: TrackItem | null;
  isPlaying: boolean;
  isBuffering: boolean;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  isLiked: boolean;
  showLyricsView: boolean;
  showQueue: boolean;
  showVideo: boolean;
  theme: 'dark' | 'light';
  uiStyle: UiStyleId;
  inListenRoom: boolean;
  listenRoomParticipants: number;
  user: User | null;
  statusNote: string | null;
  canGoBack: boolean;
  onGoBack: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleLike: (track: TrackItem) => void;
  onOpenPlaylistPicker: (track: TrackItem) => void;
  onDownload: (track: TrackItem) => void;
  onToggleLyrics: () => void;
  onToggleQueue: () => void;
  onToggleVideo: () => void;
  onToggleTheme: () => void;
  onOpenStylePicker: () => void;
  onOpenListenTogether: () => void;
  onArtistClick: (artistId?: string, artistName?: string) => void;
  onOpenAccount: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

const LcdTrackTime = memo(function LcdTrackTime({ duration }: { duration: number }) {
  const currentTime = usePlaybackTime();
  return (
    <span className="font-mono-tabular text-[10.5px] text-slate-500 dark:text-neutral-400 shrink-0">
      {formatTime(currentTime)} / {formatTime(duration)}
    </span>
  );
});

const LcdProgressScrubber = memo(function LcdProgressScrubber({
  duration,
  onSeek,
}: {
  duration: number;
  onSeek: (sec: number) => void;
}) {
  const currentTime = usePlaybackTime();
  const pct = Math.min(100, Math.max(0, (currentTime / Math.max(1, duration)) * 100));

  return (
    <div
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        const rect = e.currentTarget.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        onSeek(ratio * duration);
      }}
      onPointerMove={(e) => {
        if (e.buttons !== 1 && e.pointerType === 'mouse') return;
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        onSeek(ratio * duration);
      }}
      className="absolute bottom-0 left-[46px] right-0 h-[4px] hover:h-[6px] transition-[height] bg-black/10 dark:bg-white/15 cursor-pointer touch-none"
      role="slider"
      aria-label="Seek track"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(currentTime)}
      tabIndex={0}
    >
      <div className="h-full bg-[#FA243C]" style={{ width: `${pct}%` }} />
    </div>
  );
});

const MiniPlayerProgressBar = memo(function MiniPlayerProgressBar({ duration }: { duration: number }) {
  const currentTime = usePlaybackTime();
  const pct = Math.min(100, Math.max(0, (currentTime / Math.max(1, duration)) * 100));
  return (
    <div className="h-[2.5px] w-full bg-black/10 dark:bg-white/10">
      <div className="h-full bg-[#FA243C]" style={{ width: `${pct}%` }} />
    </div>
  );
});

/** Authentic macOS Apple Music Unified Transport + Styled LCD Window Toolbar (Desktop md+) */
export const DesktopAppleToolbar = memo(function DesktopAppleToolbar({
  track,
  isPlaying,
  isBuffering,
  duration,
  volume,
  isMuted,
  shuffle,
  repeat,
  isLiked,
  showLyricsView,
  showQueue,
  showVideo,
  theme,
  uiStyle,
  inListenRoom,
  listenRoomParticipants,
  user,
  statusNote,
  canGoBack,
  onGoBack,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleLike,
  onOpenPlaylistPicker,
  onDownload,
  onToggleLyrics,
  onToggleQueue,
  onToggleVideo,
  onToggleTheme,
  onOpenStylePicker,
  onOpenListenTogether,
  onArtistClick,
  onOpenAccount,
}: ApplePlayerChromeProps) {
  const effectiveDuration = track ? (duration > 0 ? duration : track.durationSec || 240) : 240;
  const activeStyle = useMemo(
    () => UI_STYLES.find((s) => s.id === uiStyle) || UI_STYLES[0],
    [uiStyle]
  );

  return (
    <header className="glass-toolbar hidden md:flex sticky top-0 z-30 h-[62px] px-5 lg:px-8 items-center justify-between gap-4">
      {/* Left Zone: Navigation Back + Precision Transport Controls */}
      <div className="flex items-center gap-1 lg:gap-1.5 shrink-0">
        {canGoBack && (
          <button
            type="button"
            onClick={onGoBack}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-neutral-300 hover:bg-black/[0.06] dark:hover:bg-white/[0.09] mr-1 transition-[colors,transform] active:scale-90 cursor-pointer"
            aria-label="Go back"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleShuffle}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-[colors,transform] active:scale-90 cursor-pointer ${
            shuffle
              ? 'text-[#FA243C] bg-[#FA243C]/12'
              : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
          }`}
          title="Shuffle"
          aria-label="Toggle shuffle"
        >
          <Shuffle className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onPrev}
          disabled={!track}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-700 dark:text-neutral-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] disabled:opacity-35 transition-[colors,transform] active:scale-90 cursor-pointer"
          aria-label="Previous track"
        >
          <SkipBack className="w-4 h-4 fill-current" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          disabled={!track}
          className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm disabled:opacity-35 transition-transform hover:scale-105 active:scale-90 cursor-pointer"
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isBuffering ? (
            <Disc3 className="w-4 h-4 animate-spin text-[#FA243C]" />
          ) : isPlaying ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!track}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-700 dark:text-neutral-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] disabled:opacity-35 transition-[colors,transform] active:scale-90 cursor-pointer"
          aria-label="Next track"
        >
          <SkipForward className="w-4 h-4 fill-current" />
        </button>

        <button
          type="button"
          onClick={onCycleRepeat}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-[colors,transform] active:scale-90 cursor-pointer ${
            repeat !== 'off'
              ? 'text-[#FA243C] bg-[#FA243C]/12'
              : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
          }`}
          title={`Repeat: ${repeat}`}
          aria-label={`Repeat: ${repeat}`}
        >
          {repeat === 'one' ? <Repeat1 className="w-3.5 h-3.5" /> : <Repeat className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Center Zone: Signature Apple Music LCD Window (Zero-blur fast surface) */}
      <div className="glass-input flex-1 max-w-[500px] h-[46px] rounded-[11px] overflow-hidden relative flex items-center">
        {!track ? (
          <div className="relative z-10 w-full flex items-center justify-center gap-2 text-slate-400 dark:text-neutral-400">
            <Music className="w-4 h-4 text-[#FA243C]" />
            <span className="text-xs font-semibold tracking-tight text-slate-600 dark:text-neutral-300">
              Auronix
            </span>
          </div>
        ) : (
          <div className="relative z-10 w-full h-full flex items-center">
            <button
              type="button"
              onClick={onToggleLyrics}
              className="w-[46px] h-[46px] shrink-0 cursor-pointer overflow-hidden border-r border-black/[0.07] dark:border-white/[0.08] transition-transform active:scale-95"
              aria-label="Open Now Playing"
            >
              <CoverArt
                src={track.thumbnail}
                alt={track.title}
                className="w-full h-full"
                roundedClass="rounded-none"
              />
            </button>

            <div className="min-w-0 flex-1 px-3.5 flex flex-col justify-center overflow-hidden">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <button
                  type="button"
                  onClick={onToggleLyrics}
                  className="text-[12.5px] font-semibold text-slate-900 dark:text-white truncate text-left hover:underline cursor-pointer"
                >
                  {track.title}
                </button>
                <LcdTrackTime duration={effectiveDuration} />
              </div>
              {statusNote ? (
                <p className="text-[11px] text-[#FA243C] truncate leading-tight font-medium">
                  {statusNote}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => onArtistClick(track.artists[0]?.id, track.artistText)}
                  className="text-[11px] text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white truncate text-left leading-tight cursor-pointer block max-w-full"
                >
                  {track.artistText}
                </button>
              )}
            </div>

            <div className="flex items-center gap-0.5 pr-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onToggleLike(track)}
                className={`w-7 h-7 rounded-md flex items-center justify-center transition-[colors,transform] active:scale-75 cursor-pointer ${
                  isLiked
                    ? 'text-[#FA243C]'
                    : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
                title={isLiked ? 'Remove from Liked Songs' : 'Like'}
                aria-label={isLiked ? 'Unlike' : 'Like'}
              >
                <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => onOpenPlaylistPicker(track)}
                className="w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white transition-[colors,transform] active:scale-90 cursor-pointer"
                title="Add to Playlist"
                aria-label="Add to Playlist"
              >
                <ListPlus className="w-3.5 h-3.5" />
              </button>
            </div>

            <LcdProgressScrubber duration={effectiveDuration} onSeek={onSeek} />
          </div>
        )}
      </div>

      {/* Right Zone: Volume + Utilities + Listen Together + Sorted UI Style Picker + Theme + Auth */}
      <div className="flex items-center gap-1 lg:gap-1.5 shrink-0">
        <div className="hidden xl:flex items-center gap-1.5 mr-1">
          <button
            type="button"
            onClick={onToggleMute}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white transition-transform active:scale-90 cursor-pointer"
            aria-label={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={isMuted ? 0 : volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            className="ronzai-slider w-14 h-1 rounded-full bg-slate-200 dark:bg-white/20"
            aria-label="Volume"
          />
        </div>

        {track && (
          <button
            type="button"
            onClick={() => onDownload(track)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-neutral-400 hover:text-[#FA243C] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-[colors,transform] active:scale-90 cursor-pointer"
            title="Download (FLAC, M4A, MP3, MP4)"
            aria-label="Download current track"
          >
            <Download className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleLyrics}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-[colors,transform] active:scale-90 cursor-pointer ${
            showLyricsView
              ? 'bg-[#FA243C] text-white shadow-sm'
              : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
          }`}
          title="Lyrics"
          aria-label="Toggle Lyrics"
        >
          <MessageSquareQuote className="w-4 h-4" />
        </button>

        {track && (
          <button
            type="button"
            onClick={onToggleVideo}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-[colors,transform] active:scale-90 cursor-pointer ${
              showVideo
                ? 'bg-[#FA243C] text-white shadow-sm'
                : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
            }`}
            title="Music Video"
            aria-label="Toggle Music Video"
          >
            <Video className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleQueue}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-[colors,transform] active:scale-90 cursor-pointer ${
            showQueue
              ? 'bg-[#FA243C] text-white shadow-sm'
              : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
          }`}
          title="Playing Next Queue"
          aria-label="Toggle Queue"
        >
          <ListMusic className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenListenTogether}
          className={`relative h-8 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-[colors,transform] active:scale-95 cursor-pointer ${
            inListenRoom
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
          }`}
          title="Listen Together Room"
          aria-label="Listen Together"
        >
          <Radio className={`w-4 h-4 ${inListenRoom ? 'animate-pulse' : ''}`} />
          {inListenRoom && <span className="font-mono-tabular">{listenRoomParticipants}</span>}
        </button>

        {/* Single Clean Appearance & UI Effect Picker Trigger */}
        <button
          type="button"
          onClick={onOpenStylePicker}
          className="glass-pill h-8 px-2.5 rounded-lg flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-neutral-200 transition-transform active:scale-95 cursor-pointer"
          title={`UI Style: ${activeStyle.name} (click to switch effects)`}
          aria-label="Choose UI Effect"
        >
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white/40"
            style={{ backgroundColor: activeStyle.previewAccent }}
          />
          <Palette className="w-3.5 h-3.5 text-slate-500 dark:text-neutral-300" />
          <span className="hidden lg:inline">{activeStyle.shortName}</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-[colors,transform] active:scale-90 cursor-pointer"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenAccount}
          className="ml-0.5 h-8 rounded-full flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95 shrink-0"
          title={user ? `${user.displayName || 'Account'} · Synced` : 'Sign In with Google'}
          aria-label="Account & Sign In"
        >
          {user ? (
            user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User'}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover ring-2 ring-[#FA243C]/60"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-[#FA243C] text-white text-[11px] font-bold flex items-center justify-center uppercase">
                {(user.displayName || 'U').charAt(0)}
              </div>
            )
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-[#FA243C] text-white text-xs font-semibold hover:brightness-110 shadow-sm">
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </span>
          )}
        </button>
      </div>
    </header>
  );
});

/** Responsive Floating Mini-Player (< md Mobile View) */
export const MobileMiniPlayer = memo(function MobileMiniPlayer({
  track,
  isPlaying,
  isBuffering,
  duration,
  isLiked,
  onTogglePlay,
  onNext,
  onToggleLike,
  onOpenPlaylistPicker,
  onToggleLyrics,
}: Pick<
  ApplePlayerChromeProps,
  | 'track'
  | 'isPlaying'
  | 'isBuffering'
  | 'duration'
  | 'isLiked'
  | 'onTogglePlay'
  | 'onNext'
  | 'onToggleLike'
  | 'onOpenPlaylistPicker'
  | 'onToggleLyrics'
>) {
  const effectiveDuration = track ? (duration > 0 ? duration : track.durationSec || 240) : 240;

  return (
    <AnimatePresence>
      {track && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          transition={APPLE_SPRING}
          className="glass-dock md:hidden fixed bottom-[76px] inset-x-3 z-40 rounded-2xl overflow-hidden"
        >
          <div className="h-[58px] px-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onToggleLyrics}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer active:opacity-80"
            >
              <CoverArt
                src={track.thumbnail}
                alt={track.title}
                className="w-10 h-10 shadow-sm shrink-0"
                roundedClass="rounded-[10px]"
              />
              <div className="min-w-0 flex-1 overflow-hidden">
                <p className="text-[13px] font-semibold text-slate-900 dark:text-white truncate">
                  {track.title}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-neutral-400 truncate">
                  {track.artistText}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onToggleLike(track)}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform active:scale-75 cursor-pointer ${
                  isLiked ? 'text-[#FA243C]' : 'text-slate-500 dark:text-neutral-300'
                }`}
                aria-label={isLiked ? 'Unlike' : 'Like'}
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => onOpenPlaylistPicker(track)}
                className="w-10 h-10 rounded-full flex items-center justify-center text-slate-500 dark:text-neutral-300 transition-transform active:scale-90 cursor-pointer"
                aria-label="Add to playlist"
              >
                <ListPlus className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                className="w-10 h-10 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center shadow-sm transition-transform active:scale-90 cursor-pointer"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isBuffering ? (
                  <Disc3 className="w-4 h-4 animate-spin text-[#FA243C]" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                className="w-10 h-10 rounded-full flex items-center justify-center text-slate-700 dark:text-neutral-200 transition-transform active:scale-90 cursor-pointer"
                aria-label="Next"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>
            </div>
          </div>

          <MiniPlayerProgressBar duration={effectiveDuration} />
        </motion.div>
      )}
    </AnimatePresence>
  );
});

/** Interactive Slideable Bottom Dock + Search Pill (< md Mobile View) */
export const MobileLiquidDock = memo(function MobileLiquidDock({
  activeView,
  inListenRoom,
  onNavigate,
}: {
  activeView: string;
  inListenRoom: boolean;
  onNavigate: (view: 'home' | 'library' | 'listen-together' | 'search') => void;
}) {
  const navItems: {
    id: 'home' | 'library' | 'listen-together';
    label: string;
    icon: typeof Home;
  }[] = useMemo(
    () => [
      { id: 'home', label: 'Home', icon: Home },
      { id: 'library', label: 'Library', icon: FolderHeart },
      { id: 'listen-together', label: 'Listen', icon: Radio },
    ],
    []
  );

  const dockRef = useRef<HTMLDivElement | null>(null);
  const [slotWidth, setSlotWidth] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const dragStartRef = useRef<{
    pointerId: number;
    startClientX: number;
    moved: boolean;
    rectLeft: number;
    width: number;
    lastNavIdx: number;
  } | null>(null);

  const rawX = useMotionValue(0);
  const springX = useSpring(rawX, DOCK_SPRING);

  const activeIdx = navItems.findIndex((i) => i.id === activeView);
  const displayIdx = isDragging && hoveredIdx !== null ? hoveredIdx : activeIdx;

  const measureDock = useCallback(() => {
    const el = dockRef.current;
    if (!el) return 0;
    const innerWidth = Math.max(0, el.clientWidth - 8);
    const w = innerWidth / navItems.length;
    setSlotWidth(w);
    return w;
  }, [navItems.length]);

  useEffect(() => {
    measureDock();
    const el = dockRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const w = measureDock();
      if (!isDragging && activeIdx >= 0 && w > 0) {
        rawX.set(activeIdx * w);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [activeIdx, isDragging, measureDock, rawX]);

  useEffect(() => {
    if (isDragging) return;
    const w = slotWidth || measureDock();
    if (activeIdx >= 0 && w > 0) {
      rawX.set(activeIdx * w);
    }
  }, [activeIdx, isDragging, measureDock, rawX, slotWidth]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = dockRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const innerWidth = Math.max(1, rect.width - 8);
    const w = innerWidth / navItems.length;
    setSlotWidth(w);

    const relX = Math.max(0, Math.min(innerWidth, e.clientX - rect.left - 4));
    const idx = Math.max(0, Math.min(navItems.length - 1, Math.floor(relX / w)));

    el.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      moved: false,
      rectLeft: rect.left + 4,
      width: innerWidth,
      lastNavIdx: activeIdx,
    };

    setIsDragging(true);
    setHoveredIdx(idx);

    const targetX = Math.max(0, Math.min(innerWidth - w, relX - w / 2));
    rawX.set(targetX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStartRef.current;
    if (!state || state.pointerId !== e.pointerId) return;

    const w = state.width / navItems.length;
    const relX = Math.max(0, Math.min(state.width, e.clientX - state.rectLeft));
    if (Math.abs(e.clientX - state.startClientX) > 6) {
      state.moved = true;
    }

    const clampedX = Math.max(0, Math.min(state.width - w, relX - w / 2));
    rawX.set(clampedX);

    const idx = Math.max(0, Math.min(navItems.length - 1, Math.floor(relX / w)));
    setHoveredIdx(idx);

    if (state.moved && idx !== state.lastNavIdx) {
      state.lastNavIdx = idx;
      onNavigate(navItems[idx].id);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStartRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    dragStartRef.current = null;
    try {
      if (dockRef.current?.hasPointerCapture(e.pointerId)) {
        dockRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    const w = state.width / navItems.length;
    const relX = Math.max(0, Math.min(state.width, e.clientX - state.rectLeft));
    const idx = Math.max(0, Math.min(navItems.length - 1, Math.floor(relX / w)));

    setIsDragging(false);
    setHoveredIdx(null);
    rawX.set(idx * w);
    onNavigate(navItems[idx].id);
  };

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-2.5 inset-x-3 z-40 flex items-center gap-2.5 pointer-events-none select-none"
    >
      <div
        ref={dockRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        role="tablist"
        aria-label="Slide or tap to switch pages"
        className="glass-dock pointer-events-auto relative flex-1 h-[56px] rounded-full p-1 flex items-center touch-none cursor-grab active:cursor-grabbing"
      >
        {slotWidth > 0 && (displayIdx >= 0 || isDragging) && (
          <motion.div
            aria-hidden="true"
            style={{
              width: slotWidth,
              x: springX,
            }}
            animate={{
              scale: isDragging ? 1.07 : 1,
              opacity: displayIdx >= 0 || isDragging ? 1 : 0,
            }}
            transition={DOCK_SPRING}
            className="glass-lens pointer-events-none absolute top-1 bottom-1 left-1 rounded-full z-0"
          />
        )}

        {navItems.map((item, idx) => {
          const Icon = item.icon;
          const active = displayIdx === idx;
          return (
            <div
              key={item.id}
              role="tab"
              aria-selected={activeView === item.id}
              className={`relative z-10 flex-1 h-full rounded-full flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold transition-transform duration-150 ${
                active
                  ? 'text-[#FA243C] dark:text-white scale-[1.04]'
                  : 'text-slate-600 dark:text-neutral-300'
              }`}
            >
              <div className="relative">
                <Icon className={`w-4 h-4 transition-colors ${active ? 'text-[#FA243C]' : ''}`} />
                {item.id === 'listen-together' && inListenRoom && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                )}
              </div>
              <span>{item.label}</span>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onNavigate('search')}
        className={`glass-dock pointer-events-auto w-[56px] h-[56px] rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-90 cursor-pointer ${
          activeView === 'search' ? 'text-[#FA243C] ring-2 ring-[#FA243C]/45' : 'text-slate-800 dark:text-white'
        }`}
        aria-label="Browse and Search"
      >
        <Search className="w-5 h-5" />
      </button>
    </nav>
  );
});
