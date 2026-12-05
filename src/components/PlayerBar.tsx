import type { User } from 'firebase/auth';
import {
  ChevronLeft,
  Disc3,
  Download,
  Droplets,
  FolderHeart,
  Heart,
  Home,
  ListMusic,
  ListPlus,
  LogIn,
  MessageSquareQuote,
  Moon,
  Music,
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
import { AnimatePresence, motion } from 'motion/react';
import type { RepeatMode, TrackItem } from '../types/music';
import { APPLE_EASE, APPLE_SPRING, SNAPPY_SPRING } from '../utils/motionPresets';
import { CoverArt } from './CoverArt';

export interface ApplePlayerChromeProps {
  track: TrackItem | null;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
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
  liquidGlass: boolean;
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
  onToggleLiquidGlass: () => void;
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

/** Authentic macOS Apple Music Unified Transport + Liquid Glass LCD Window Toolbar (Desktop md+) */
export function DesktopAppleToolbar({
  track,
  isPlaying,
  isBuffering,
  currentTime,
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
  liquidGlass,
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
  onToggleLiquidGlass,
  onOpenListenTogether,
  onArtistClick,
  onOpenAccount,
}: ApplePlayerChromeProps) {
  const effectiveDuration = track ? (duration > 0 ? duration : track.durationSec || 240) : 240;
  const pct = track ? Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100)) : 0;

  return (
    <header className="glass-toolbar hidden md:flex sticky top-0 z-30 h-[62px] px-5 lg:px-8 items-center justify-between gap-4">
      {/* Left Zone: Navigation Back + Precision Transport Controls */}
      <div className="flex items-center gap-1 lg:gap-1.5 shrink-0">
        {canGoBack && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            onClick={onGoBack}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-neutral-300 hover:bg-black/[0.06] dark:hover:bg-white/[0.09] mr-1 transition-colors cursor-pointer"
            aria-label="Go back"
          >
            <ChevronLeft className="w-4 h-4" />
          </motion.button>
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          onClick={onToggleShuffle}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            shuffle
              ? 'text-[#FA243C] bg-[#FA243C]/12'
              : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
          }`}
          title="Shuffle"
          aria-label="Toggle shuffle"
        >
          <Shuffle className="w-3.5 h-3.5" />
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.86 }}
          onClick={onPrev}
          disabled={!track}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-700 dark:text-neutral-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] disabled:opacity-35 transition-colors cursor-pointer"
          aria-label="Previous track"
        >
          <SkipBack className="w-4 h-4 fill-current" />
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ scale: track ? 1.07 : 1 }}
          whileTap={{ scale: track ? 0.9 : 1 }}
          transition={SNAPPY_SPRING}
          onClick={onTogglePlay}
          disabled={!track}
          className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm disabled:opacity-35 cursor-pointer"
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isBuffering ? (
            <Disc3 className="w-4 h-4 animate-spin text-[#FA243C]" />
          ) : isPlaying ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.86 }}
          onClick={onNext}
          disabled={!track}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-700 dark:text-neutral-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] disabled:opacity-35 transition-colors cursor-pointer"
          aria-label="Next track"
        >
          <SkipForward className="w-4 h-4 fill-current" />
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          onClick={onCycleRepeat}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            repeat !== 'off'
              ? 'text-[#FA243C] bg-[#FA243C]/12'
              : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
          }`}
          title={`Repeat: ${repeat}`}
          aria-label={`Repeat: ${repeat}`}
        >
          {repeat === 'one' ? <Repeat1 className="w-3.5 h-3.5" /> : <Repeat className="w-3.5 h-3.5" />}
        </motion.button>
      </div>

      {/* Center Zone: Signature Apple Music Frosted LCD Window */}
      <div className="glass-input flex-1 max-w-[500px] h-[46px] rounded-[11px] overflow-hidden relative flex items-center">
        <AnimatePresence>
          {track?.thumbnail && (
            <motion.img
              key={`lcd-bg-${track.videoId}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.2 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: APPLE_EASE }}
              src={track.thumbnail}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover blur-2xl saturate-150"
            />
          )}
        </AnimatePresence>

        {!track ? (
          <div className="relative z-10 w-full flex items-center justify-center gap-2 text-slate-400 dark:text-neutral-400">
            <Music className="w-4 h-4 text-[#FA243C]" />
            <span className="text-xs font-semibold tracking-tight text-slate-600 dark:text-neutral-300">
              RonzaiMusic
            </span>
          </div>
        ) : (
          <div className="relative z-10 w-full h-full flex items-center">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onToggleLyrics}
              className="w-[46px] h-[46px] shrink-0 cursor-pointer overflow-hidden border-r border-black/[0.07] dark:border-white/[0.08]"
              aria-label="Open Now Playing"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={track.videoId}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.18, ease: APPLE_EASE }}
                  className="w-full h-full"
                >
                  <CoverArt
                    src={track.thumbnail}
                    alt={track.title}
                    className="w-full h-full"
                    roundedClass="rounded-none"
                  />
                </motion.div>
              </AnimatePresence>
            </motion.button>

            <div className="min-w-0 flex-1 px-3.5 flex flex-col justify-center overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={track.videoId}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: APPLE_EASE }}
                  className="min-w-0"
                >
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={onToggleLyrics}
                      className="text-[12.5px] font-semibold text-slate-900 dark:text-white truncate text-left hover:underline cursor-pointer"
                    >
                      {track.title}
                    </button>
                    <span className="font-mono-tabular text-[10.5px] text-slate-500 dark:text-neutral-400 shrink-0">
                      {formatTime(currentTime)} / {formatTime(effectiveDuration)}
                    </span>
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
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-0.5 pr-1.5 shrink-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.78 }}
                animate={isLiked ? { scale: [1, 1.28, 1] } : { scale: 1 }}
                transition={{ duration: 0.28 }}
                onClick={() => onToggleLike(track)}
                className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                  isLiked
                    ? 'text-[#FA243C]'
                    : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
                title={isLiked ? 'Remove from Liked Songs' : 'Like'}
                aria-label={isLiked ? 'Unlike' : 'Like'}
              >
                <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={() => onOpenPlaylistPicker(track)}
                className="w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                title="Add to Playlist"
                aria-label="Add to Playlist"
              >
                <ListPlus className="w-3.5 h-3.5" />
              </motion.button>
            </div>

            {/* Bottom Interactive Scrubber inside Apple Music LCD */}
            <div
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                onSeek(ratio * effectiveDuration);
              }}
              className="absolute bottom-0 left-[46px] right-0 h-[3px] hover:h-[5px] transition-all bg-black/10 dark:bg-white/15 cursor-pointer"
              role="slider"
              aria-label="Seek track"
              aria-valuemin={0}
              aria-valuemax={Math.round(effectiveDuration)}
              aria-valuenow={Math.round(currentTime)}
              tabIndex={0}
            >
              <div
                className="h-full bg-[#FA243C] transition-all duration-150"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Right Zone: Volume + Quick Utilities + Listen Together + Liquid Glass Toggle + Auth */}
      <div className="flex items-center gap-1 lg:gap-1.5 shrink-0">
        <div className="hidden xl:flex items-center gap-1.5 mr-1">
          <motion.button
            type="button"
            whileTap={{ scale: 0.86 }}
            onClick={onToggleMute}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            aria-label={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </motion.button>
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
          <motion.button
            type="button"
            whileTap={{ scale: 0.86 }}
            onClick={() => onDownload(track)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-neutral-400 hover:text-[#FA243C] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            title="Download (FLAC, M4A, MP3, MP4)"
            aria-label="Download current track"
          >
            <Download className="w-4 h-4" />
          </motion.button>
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.86 }}
          onClick={onToggleLyrics}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            showLyricsView
              ? 'bg-[#FA243C] text-white shadow-sm'
              : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
          }`}
          title="Lyrics"
          aria-label="Toggle Lyrics"
        >
          <MessageSquareQuote className="w-4 h-4" />
        </motion.button>

        {track && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.86 }}
            onClick={onToggleVideo}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              showVideo
                ? 'bg-[#FA243C] text-white shadow-sm'
                : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
            }`}
            title="Music Video"
            aria-label="Toggle Music Video"
          >
            <Video className="w-4 h-4" />
          </motion.button>
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.86 }}
          onClick={onToggleQueue}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            showQueue
              ? 'bg-[#FA243C] text-white shadow-sm'
              : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
          }`}
          title="Playing Next Queue"
          aria-label="Toggle Queue"
        >
          <ListMusic className="w-4 h-4" />
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={onOpenListenTogether}
          className={`relative h-8 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            inListenRoom
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
          }`}
          title="Listen Together Room"
          aria-label="Listen Together"
        >
          <Radio className={`w-4 h-4 ${inListenRoom ? 'animate-pulse' : ''}`} />
          {inListenRoom && <span className="font-mono-tabular">{listenRoomParticipants}</span>}
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={onToggleLiquidGlass}
          className={`h-8 px-2 rounded-lg flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            liquidGlass
              ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
              : 'text-slate-500 dark:text-neutral-400 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
          }`}
          title={liquidGlass ? 'Liquid Glass UI: ON (click to turn OFF)' : 'Liquid Glass UI: OFF (click to turn ON)'}
          aria-label="Toggle Liquid Glass UI"
        >
          <Droplets className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">{liquidGlass ? 'Glass On' : 'Glass Off'}</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.86, rotate: 20 }}
          onClick={onToggleTheme}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={onOpenAccount}
          className="ml-0.5 h-8 rounded-full flex items-center gap-1.5 cursor-pointer transition-all shrink-0"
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
        </motion.button>
      </div>
    </header>
  );
}

/** iOS 26 Liquid Glass Floating Mini-Player (< md Mobile View) */
export function MobileMiniPlayer({
  track,
  isPlaying,
  isBuffering,
  currentTime,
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
  | 'currentTime'
  | 'duration'
  | 'isLiked'
  | 'onTogglePlay'
  | 'onNext'
  | 'onToggleLike'
  | 'onOpenPlaylistPicker'
  | 'onToggleLyrics'
>) {
  const effectiveDuration = track ? (duration > 0 ? duration : track.durationSec || 240) : 240;
  const pct = track ? Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100)) : 0;

  return (
    <AnimatePresence>
      {track && (
        <motion.div
          initial={{ opacity: 0, y: 36, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 32, scale: 0.94 }}
          transition={APPLE_SPRING}
          className="glass-dock md:hidden fixed bottom-[76px] inset-x-3 z-40 rounded-2xl overflow-hidden"
        >
          <div className="h-[56px] px-2.5 flex items-center justify-between gap-2.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={onToggleLyrics}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={track.videoId}
                  initial={{ opacity: 0, scale: 0.88 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.88 }}
                  transition={{ duration: 0.18, ease: APPLE_EASE }}
                  className="shrink-0"
                >
                  <CoverArt
                    src={track.thumbnail}
                    alt={track.title}
                    className="w-10 h-10 shadow-sm"
                    roundedClass="rounded-[10px]"
                  />
                </motion.div>
              </AnimatePresence>
              <div className="min-w-0 flex-1 overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={track.videoId}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: APPLE_EASE }}
                  >
                    <p className="text-[13px] font-semibold text-slate-900 dark:text-white truncate">
                      {track.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-neutral-400 truncate">
                      {track.artistText}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.button>

            <div className="flex items-center gap-0.5 shrink-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.78 }}
                animate={isLiked ? { scale: [1, 1.28, 1] } : { scale: 1 }}
                transition={{ duration: 0.28 }}
                onClick={() => onToggleLike(track)}
                className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${
                  isLiked ? 'text-[#FA243C]' : 'text-slate-500 dark:text-neutral-300'
                }`}
                aria-label={isLiked ? 'Unlike' : 'Like'}
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={() => onOpenPlaylistPicker(track)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 dark:text-neutral-300 cursor-pointer"
                aria-label="Add to playlist"
              >
                <ListPlus className="w-4 h-4" />
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.86 }}
                transition={SNAPPY_SPRING}
                onClick={onTogglePlay}
                className="w-9 h-9 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center shadow-sm cursor-pointer"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isBuffering ? (
                  <Disc3 className="w-4 h-4 animate-spin text-[#FA243C]" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.86 }}
                onClick={onNext}
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-700 dark:text-neutral-200 cursor-pointer"
                aria-label="Next"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </motion.button>
            </div>
          </div>

          <div className="h-[2.5px] w-full bg-black/10 dark:bg-white/10">
            <div className="h-full bg-[#FA243C] transition-all duration-150" style={{ width: `${pct}%` }} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Floating Liquid Glass Bottom Navigation Capsule + Circular Search Pill (< md Mobile View) */
export function MobileLiquidDock({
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
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'library', label: 'Library', icon: FolderHeart },
    { id: 'listen-together', label: 'Listen', icon: Radio },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-2.5 inset-x-3 z-40 flex items-center gap-2.5 pointer-events-none"
    >
      <div className="glass-dock pointer-events-auto flex-1 h-[54px] rounded-full p-1 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => onNavigate(item.id)}
              className={`relative flex-1 h-full rounded-full flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'text-[#FA243C] dark:text-white'
                  : 'text-slate-600 dark:text-neutral-300'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-dock-active-pill"
                  transition={SNAPPY_SPRING}
                  className="absolute inset-0 rounded-full bg-black/[0.08] dark:bg-white/[0.17] shadow-sm"
                />
              )}
              <div className="relative z-10">
                <Icon className={`w-4 h-4 ${active ? 'text-[#FA243C]' : ''}`} />
                {item.id === 'listen-together' && inListenRoom && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                )}
              </div>
              <span className="relative z-10">{item.label}</span>
            </motion.button>
          );
        })}
      </div>

      <motion.button
        type="button"
        whileTap={{ scale: 0.88 }}
        transition={SNAPPY_SPRING}
        onClick={() => onNavigate('search')}
        className={`glass-dock pointer-events-auto w-[54px] h-[54px] rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
          activeView === 'search' ? 'text-[#FA243C] ring-2 ring-[#FA243C]/40' : 'text-slate-800 dark:text-white'
        }`}
        aria-label="Browse and Search"
      >
        <Search className="w-5 h-5" />
      </motion.button>
    </nav>
  );
}
