import {
  ChevronLeft,
  Disc3,
  Download,
  Heart,
  ListMusic,
  ListPlus,
  MessageSquareQuote,
  Moon,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sun,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { RepeatMode, TrackItem } from '../types/music';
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
  onArtistClick: (artistId?: string, artistName?: string) => void;
  onOpenCredits: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Authentic macOS Apple Music Unified Transport + LCD Window Toolbar (Desktop md+) */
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
  onArtistClick,
  onOpenCredits,
}: ApplePlayerChromeProps) {
  const effectiveDuration = track ? (duration > 0 ? duration : track.durationSec || 240) : 240;
  const pct = track ? Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100)) : 0;

  return (
    <header className="hidden md:flex sticky top-0 z-30 h-[62px] px-5 lg:px-8 items-center justify-between gap-6 bg-white/82 dark:bg-[#19191D]/82 backdrop-blur-3xl border-b border-black/[0.06] dark:border-white/[0.07]">
      {/* Left Zone: Navigation Back + Precision Transport Controls */}
      <div className="flex items-center gap-1 lg:gap-1.5 shrink-0">
        {canGoBack && (
          <button
            type="button"
            onClick={onGoBack}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-neutral-300 hover:bg-black/[0.06] dark:hover:bg-white/[0.09] mr-1.5 transition-colors cursor-pointer"
            aria-label="Go back"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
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
        </button>

        <button
          type="button"
          onClick={onPrev}
          disabled={!track}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-700 dark:text-neutral-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] disabled:opacity-35 transition-colors cursor-pointer"
          aria-label="Previous track"
        >
          <SkipBack className="w-4 h-4 fill-current" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          disabled={!track}
          className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm hover:scale-105 active:scale-95 transition-transform disabled:opacity-35 cursor-pointer"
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
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-700 dark:text-neutral-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] disabled:opacity-35 transition-colors cursor-pointer"
          aria-label="Next track"
        >
          <SkipForward className="w-4 h-4 fill-current" />
        </button>

        <button
          type="button"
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
        </button>
      </div>

      {/* Center Zone: Signature Apple Music Frosted LCD Window */}
      <div className="flex-1 max-w-[520px] h-[46px] rounded-[11px] bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] overflow-hidden relative flex items-center">
        {track?.thumbnail && (
          <img
            src={track.thumbnail}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover blur-2xl opacity-15 dark:opacity-25 saturate-150"
          />
        )}

        {!track ? (
          <div className="relative z-10 w-full flex items-center justify-center gap-2 text-slate-400 dark:text-neutral-400">
            <Music className="w-4 h-4 text-[#FA243C]" />
            <span className="text-xs font-semibold tracking-tight text-slate-600 dark:text-neutral-300">
              RonzaiMusic
            </span>
          </div>
        ) : (
          <div className="relative z-10 w-full h-full flex items-center">
            <button
              type="button"
              onClick={onToggleLyrics}
              className="w-[46px] h-[46px] shrink-0 cursor-pointer overflow-hidden border-r border-black/[0.07] dark:border-white/[0.08]"
              aria-label="Open Now Playing"
            >
              <CoverArt
                src={track.thumbnail}
                alt={track.title}
                className="w-full h-full"
                roundedClass="rounded-none"
              />
            </button>

            <div className="min-w-0 flex-1 px-3.5 flex flex-col justify-center">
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
                  className="text-[11px] text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white truncate text-left leading-tight cursor-pointer"
                >
                  {track.artistText}
                </button>
              )}
            </div>

            <div className="flex items-center gap-0.5 pr-1.5 shrink-0">
              <button
                type="button"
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
              </button>
              <button
                type="button"
                onClick={() => onOpenPlaylistPicker(track)}
                className="w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                title="Add to Playlist"
                aria-label="Add to Playlist"
              >
                <ListPlus className="w-3.5 h-3.5" />
              </button>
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

      {/* Right Zone: Volume + Quick Utilities + Theme Toggle */}
      <div className="flex items-center gap-1 lg:gap-1.5 shrink-0">
        <div className="hidden lg:flex items-center gap-1.5 mr-1">
          <button
            type="button"
            onClick={onToggleMute}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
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
            className="ronzai-slider w-16 h-1 rounded-full bg-slate-200 dark:bg-white/20"
            aria-label="Volume"
          />
        </div>

        {track && (
          <button
            type="button"
            onClick={() => onDownload(track)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-neutral-400 hover:text-[#FA243C] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            title="Download (FLAC, M4A, MP3, MP4)"
            aria-label="Download current track"
          >
            <Download className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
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
        </button>

        {track && (
          <button
            type="button"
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
          </button>
        )}

        <button
          type="button"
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
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenCredits}
          className="ml-1 w-7 h-7 rounded-full bg-[#FA243C] text-white text-[11px] font-bold flex items-center justify-center shrink-0 hover:brightness-110 transition-all cursor-pointer"
          title="Senpai Ronzai (Piyush Singh) · Settings"
          aria-label="Credits & Settings"
        >
          SR
        </button>
      </div>
    </header>
  );
}

/** iOS Apple Music Floating Frosted Mini-Player (< md Mobile View) */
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
  if (!track) return null;

  const effectiveDuration = duration > 0 ? duration : track.durationSec || 240;
  const pct = Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));

  return (
    <div className="md:hidden fixed bottom-2.5 inset-x-3 z-40 rounded-2xl bg-white/92 dark:bg-[#222227]/92 backdrop-blur-3xl border border-black/[0.08] dark:border-white/[0.12] shadow-[0_14px_40px_rgba(0,0,0,0.38)] overflow-hidden">
      <div className="h-[58px] px-2.5 flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onToggleLyrics}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
        >
          <CoverArt
            src={track.thumbnail}
            alt={track.title}
            className="w-10 h-10 shrink-0 shadow-sm"
            roundedClass="rounded-[10px]"
          />
          <div className="min-w-0 flex-1">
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
            className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
              isLiked ? 'text-[#FA243C]' : 'text-slate-500 dark:text-neutral-300'
            }`}
            aria-label={isLiked ? 'Unlike' : 'Like'}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onOpenPlaylistPicker(track)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-slate-500 dark:text-neutral-300 cursor-pointer"
            aria-label="Add to playlist"
          >
            <ListPlus className="w-4 h-4" />
          </button>

          <button
            type="button"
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
          </button>

          <button
            type="button"
            onClick={onNext}
            className="w-10 h-10 rounded-full flex items-center justify-center text-slate-700 dark:text-neutral-200 cursor-pointer"
            aria-label="Next"
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>
        </div>
      </div>

      <div className="h-[2.5px] w-full bg-black/10 dark:bg-white/10">
        <div className="h-full bg-[#FA243C] transition-all duration-150" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
