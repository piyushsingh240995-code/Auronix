import {
  ChevronDown,
  Clock,
  Disc3,
  Download,
  Heart,
  ListMusic,
  ListPlus,
  Mic2,
  Pause,
  Play,
  Radio,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Video,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { APPLE_EASE, GENTLE_SPRING, SNAPPY_SPRING } from '../utils/motionPresets';
import type {
  DownloadFormat,
  EqPreset,
  LyricsPayload,
  RepeatMode,
  TrackItem,
} from '../types/music';
import { CoverArt } from './CoverArt';

interface LyricsViewProps {
  track: TrackItem | null;
  lyrics: LyricsPayload;
  loadingLyrics: boolean;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  isBuffering: boolean;
  isLiked: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  showVideo: boolean;
  activeLocalFormat?: DownloadFormat | null;
  eqPreset: EqPreset;
  eqPresets: EqPreset[];
  sleepMinutesLeft: number | null;
  queue: TrackItem[];
  queueIndex: number;
  onVideoSlotRectChange?: (rect: DOMRect | null) => void;
  onSelectQueueIndex: (index: number) => void;
  onToggleVideo: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onToggleLike: (track: TrackItem) => void;
  onOpenPlaylistPicker: (track: TrackItem) => void;
  onDownload: (track: TrackItem) => void;
  onDownloadLyrics: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onSelectEq: (id: string) => void;
  onSetSleepTimer: (mins: number | null) => void;
  onStartRadio: (track: TrackItem) => void;
  onArtistClick: (artistId?: string, artistName?: string) => void;
  onClose?: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function LyricsView({
  track,
  lyrics,
  loadingLyrics,
  currentTime,
  duration,
  isPlaying,
  isBuffering,
  isLiked,
  shuffle,
  repeat,
  showVideo,
  activeLocalFormat,
  eqPreset,
  eqPresets,
  sleepMinutesLeft,
  queue,
  queueIndex,
  onVideoSlotRectChange,
  onSelectQueueIndex,
  onToggleVideo,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleLike,
  onOpenPlaylistPicker,
  onDownload,
  onDownloadLyrics,
  onToggleShuffle,
  onCycleRepeat,
  onSelectEq,
  onSetSleepTimer,
  onStartRadio,
  onArtistClick,
  onClose,
}: LyricsViewProps) {
  const [rightTab, setRightTab] = useState<'lyrics' | 'upnext'>('lyrics');
  const [showSoundMenu, setShowSoundMenu] = useState(false);
  const activeLineRef = useRef<HTMLButtonElement | null>(null);
  const videoSlotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!onVideoSlotRectChange) return;
    const reportRect = () => {
      if (showVideo && videoSlotRef.current) {
        onVideoSlotRectChange(videoSlotRef.current.getBoundingClientRect());
      } else {
        onVideoSlotRectChange(null);
      }
    };
    reportRect();
    const timer = window.setTimeout(reportRect, 240);
    let ro: ResizeObserver | undefined;
    if (videoSlotRef.current && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(reportRect);
      ro.observe(videoSlotRef.current);
    }
    window.addEventListener('resize', reportRect);
    window.addEventListener('scroll', reportRect, true);
    return () => {
      window.clearTimeout(timer);
      ro?.disconnect();
      window.removeEventListener('resize', reportRect);
      window.removeEventListener('scroll', reportRect, true);
      onVideoSlotRectChange(null);
    };
  }, [showVideo, track?.videoId, onVideoSlotRectChange]);

  const activeIndex = useMemo(() => {
    if (!lyrics.synced || lyrics.lines.length === 0) return -1;
    let idx = -1;
    for (let i = 0; i < lyrics.lines.length; i++) {
      if (currentTime + 0.25 >= lyrics.lines[i].timeSec) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [lyrics, currentTime]);

  useEffect(() => {
    if (rightTab === 'lyrics' && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeIndex, rightTab]);

  if (!track) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[65vh] text-center px-6">
        <div className="w-16 h-16 rounded-2xl bg-black/[0.05] dark:bg-white/[0.06] flex items-center justify-center mb-4">
          <Mic2 className="w-7 h-7 text-slate-400" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Nothing playing yet</h2>
        <p className="text-sm text-slate-500 dark:text-neutral-400 max-w-md mt-2">
          Select any song to open full-screen playback and synced lyrics.
        </p>
      </div>
    );
  }

  const effectiveDuration = duration > 0 ? duration : track.durationSec || 240;

  return (
    <div className="relative overflow-hidden rounded-2xl min-h-[78vh] bg-white/75 dark:bg-[#0E0E12]/80 p-5 sm:p-8 lg:p-10 ring-1 ring-inset ring-black/[0.06] dark:ring-white/[0.08]">
      {/* Immersive Atmospheric Artwork Wash */}
      {track.thumbnail && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={track.thumbnail}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-150 blur-[110px] opacity-35 dark:opacity-55 saturate-200 animate-ambient-drift"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/80 to-white dark:from-black/30 dark:via-[#0B0B0E]/72 dark:to-[#0B0B0E]/95" />
        </div>
      )}

      <div className="relative z-10 space-y-6">
        {/* Top Mode Bar */}
        <div className="flex items-center justify-between gap-4">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/[0.06] dark:bg-white/[0.1] text-xs font-semibold text-slate-700 dark:text-white hover:bg-black/10 dark:hover:bg-white/[0.16] cursor-pointer whitespace-nowrap"
            >
              <ChevronDown className="w-4 h-4" />
              <span>Close</span>
            </button>
          ) : (
            <span className="text-xs font-semibold text-slate-500 dark:text-neutral-400">
              Now Playing{activeLocalFormat ? ` · Offline ${activeLocalFormat.toUpperCase()}` : ''}
            </span>
          )}

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/[0.06] dark:bg-white/[0.1]">
            <button
              type="button"
              onClick={() => showVideo && onToggleVideo()}
              className={`relative px-3.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                !showVideo
                  ? 'text-slate-900 dark:text-slate-950'
                  : 'text-slate-600 dark:text-neutral-300'
              }`}
            >
              {!showVideo && (
                <motion.span
                  layoutId="lyrics-mode-pill"
                  transition={SNAPPY_SPRING}
                  className="absolute inset-0 rounded-lg bg-white shadow-sm"
                />
              )}
              <span className="relative z-10">Song</span>
            </button>
            <button
              type="button"
              onClick={() => !showVideo && onToggleVideo()}
              className={`relative inline-flex items-center gap-1.5 px-3.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                showVideo
                  ? 'text-slate-900 dark:text-slate-950'
                  : 'text-slate-600 dark:text-neutral-300'
              }`}
            >
              {showVideo && (
                <motion.span
                  layoutId="lyrics-mode-pill"
                  transition={SNAPPY_SPRING}
                  className="absolute inset-0 rounded-lg bg-white shadow-sm"
                />
              )}
              <Video className="relative z-10 w-3 h-3" />
              <span className="relative z-10">Video</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
          {/* Left Column: Studio Cover Art & Transport */}
          <div className="lg:col-span-5 space-y-6 max-w-[420px] mx-auto w-full">
            <motion.div
              ref={videoSlotRef}
              animate={{ scale: isPlaying ? 1 : 0.94 }}
              transition={GENTLE_SPRING}
              className="relative aspect-square w-full rounded-2xl overflow-hidden shadow-[0_28px_70px_rgba(0,0,0,0.45)] bg-black ring-1 ring-white/15"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={track.videoId}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.25, ease: APPLE_EASE }}
                  className="w-full h-full"
                >
                  <CoverArt
                    src={track.thumbnail}
                    alt={track.title}
                    className="w-full h-full"
                    roundedClass="rounded-2xl"
                  />
                </motion.div>
              </AnimatePresence>
            </motion.div>

            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-white truncate tracking-tight">
                    {track.title}
                  </h1>
                  <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-neutral-300 mt-1 truncate">
                    <button
                      type="button"
                      onClick={() => onArtistClick(track.artists[0]?.id, track.artistText)}
                      className="hover:text-[#FA243C] truncate cursor-pointer"
                    >
                      {track.artistText}
                    </button>
                    {activeLocalFormat && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular text-xs font-semibold text-emerald-500 uppercase shrink-0">
                          {activeLocalFormat === 'flac' ? 'Lossless FLAC' : activeLocalFormat}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={() => onOpenPlaylistPicker(track)}
                    className="w-9 h-9 flex items-center justify-center rounded-lg bg-black/[0.06] dark:bg-white/[0.1] text-slate-700 dark:text-white hover:bg-black/10 dark:hover:bg-white/[0.18] transition-colors cursor-pointer"
                    title="Add to playlist"
                    aria-label="Add to playlist"
                  >
                    <ListPlus className="w-4 h-4" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={() => onDownload(track)}
                    className="w-9 h-9 flex items-center justify-center rounded-lg bg-black/[0.06] dark:bg-white/[0.1] text-slate-700 dark:text-white hover:bg-[#FA243C] hover:text-white transition-colors cursor-pointer"
                    title="Download (FLAC, M4A, MP3, MP4)"
                    aria-label="Download song"
                  >
                    <Download className="w-4 h-4" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.82 }}
                    animate={isLiked ? { scale: [1, 1.28, 1] } : { scale: 1 }}
                    transition={SNAPPY_SPRING}
                    onClick={() => onToggleLike(track)}
                    className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                      isLiked
                        ? 'bg-[#FA243C]/20 text-[#FA243C]'
                        : 'bg-black/[0.06] dark:bg-white/[0.1] text-slate-700 dark:text-white hover:text-[#FA243C]'
                    }`}
                    aria-label={isLiked ? 'Unlike song' : 'Like song'}
                  >
                    <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                  </motion.button>
                </div>
              </div>

              {/* Scrubber */}
              <div className="space-y-1.5">
                <input
                  type="range"
                  min={0}
                  max={effectiveDuration}
                  step={0.5}
                  value={Math.min(currentTime, effectiveDuration)}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  className="ronzai-slider w-full h-1.5 rounded-full bg-slate-300 dark:bg-white/20"
                  aria-label="Seek track position"
                />
                <div className="flex items-center justify-between text-xs font-mono-tabular text-slate-500 dark:text-neutral-400">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(effectiveDuration)}</span>
                </div>
              </div>

              {/* Transport */}
              <div className="flex items-center justify-between">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.86 }}
                  onClick={onToggleShuffle}
                  className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    shuffle
                      ? 'text-[#FA243C]'
                      : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  aria-label="Toggle shuffle"
                >
                  <Shuffle className="w-4 h-4" />
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.85 }}
                  onClick={onPrev}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-800 dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Previous track"
                >
                  <SkipBack className="w-6 h-6 fill-current" />
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.07 }}
                  whileTap={{ scale: 0.88 }}
                  transition={SNAPPY_SPRING}
                  onClick={onTogglePlay}
                  className="w-15 h-15 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center shadow-2xl cursor-pointer"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isBuffering ? (
                    <Disc3 className="w-7 h-7 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-6 h-6 fill-current" />
                  ) : (
                    <Play className="w-6 h-6 fill-current ml-0.5" />
                  )}
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.85 }}
                  onClick={onNext}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-800 dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Next track"
                >
                  <SkipForward className="w-6 h-6 fill-current" />
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.86 }}
                  onClick={onCycleRepeat}
                  className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    repeat !== 'off'
                      ? 'text-[#FA243C]'
                      : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  aria-label={`Repeat mode: ${repeat}`}
                >
                  {repeat === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
                </motion.button>
              </div>

              {/* Radio, EQ, Sleep Timer */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => onStartRadio(track)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/[0.06] dark:bg-white/[0.1] text-xs font-medium text-slate-700 dark:text-neutral-200 hover:bg-black/10 dark:hover:bg-white/[0.16] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Radio</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => setShowSoundMenu((s) => !s)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    showSoundMenu || eqPreset.id !== 'studio'
                      ? 'bg-[#FA243C]/20 text-[#FA243C]'
                      : 'bg-black/[0.06] dark:bg-white/[0.1] text-slate-700 dark:text-neutral-200'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{eqPreset.name.split(' ')[0]}</span>
                </motion.button>

                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/[0.06] dark:bg-white/[0.1] text-xs text-slate-700 dark:text-neutral-200">
                  <Clock className="w-3.5 h-3.5" />
                  <select
                    value={sleepMinutesLeft ?? ''}
                    onChange={(e) => onSetSleepTimer(e.target.value ? Number(e.target.value) : null)}
                    className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
                    aria-label="Sleep timer"
                  >
                    <option value="" className="bg-white dark:bg-neutral-900">Sleep Off</option>
                    <option value="15" className="bg-white dark:bg-neutral-900">15m</option>
                    <option value="30" className="bg-white dark:bg-neutral-900">30m</option>
                    <option value="60" className="bg-white dark:bg-neutral-900">60m</option>
                  </select>
                </div>
              </div>

              <AnimatePresence>
                {showSoundMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={SNAPPY_SPRING}
                    className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-2 rounded-xl bg-black/[0.05] dark:bg-white/[0.07]"
                  >
                    {eqPresets.map((preset) => (
                      <motion.button
                        key={preset.id}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => onSelectEq(preset.id)}
                        className={`px-2 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                          eqPreset.id === preset.id
                            ? 'bg-[#FA243C] text-white'
                            : 'text-slate-600 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/[0.08]'
                        }`}
                      >
                        {preset.name.split(' ')[0]}
                      </motion.button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Right Column: Apple Music Sing Synced Lyrics & Up Next */}
          <div className="lg:col-span-7 flex flex-col h-[560px]">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-black/[0.08] dark:border-white/[0.08]">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/[0.06] dark:bg-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setRightTab('lyrics')}
                  className={`relative inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    rightTab === 'lyrics'
                      ? 'text-slate-900 dark:text-slate-950'
                      : 'text-slate-600 dark:text-neutral-300'
                  }`}
                >
                  {rightTab === 'lyrics' && (
                    <motion.span
                      layoutId="lyrics-right-tab"
                      transition={SNAPPY_SPRING}
                      className="absolute inset-0 rounded-lg bg-white shadow-sm"
                    />
                  )}
                  <Mic2 className="relative z-10 w-3.5 h-3.5" />
                  <span className="relative z-10">Lyrics</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('upnext')}
                  className={`relative inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    rightTab === 'upnext'
                      ? 'text-slate-900 dark:text-slate-950'
                      : 'text-slate-600 dark:text-neutral-300'
                  }`}
                >
                  {rightTab === 'upnext' && (
                    <motion.span
                      layoutId="lyrics-right-tab"
                      transition={SNAPPY_SPRING}
                      className="absolute inset-0 rounded-lg bg-white shadow-sm"
                    />
                  )}
                  <ListMusic className="relative z-10 w-3.5 h-3.5" />
                  <span className="relative z-10">Up Next ({queue.length})</span>
                </button>
              </div>

              {rightTab === 'lyrics' && (lyrics.synced || lyrics.plainText) && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={onDownloadLyrics}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-neutral-300 hover:text-[#FA243C] cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save .LRC</span>
                </motion.button>
              )}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {rightTab === 'lyrics' ? (
                <motion.div
                  key="lyrics-tab"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: APPLE_EASE }}
                  className="flex-1 overflow-y-auto no-scrollbar pr-2"
                >
                  {loadingLyrics ? (
                    <div className="space-y-5 py-8">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-7 rounded-lg liquid-skeleton"
                          style={{ width: `${50 + ((i * 19) % 40)}%` }}
                        />
                      ))}
                    </div>
                  ) : lyrics.synced && lyrics.lines.length > 0 ? (
                    <div className="space-y-4 py-16">
                      {lyrics.lines.map((line, i) => {
                        const isActive = i === activeIndex;
                        const isPast = activeIndex > -1 && i < activeIndex;
                        return (
                          <motion.button
                            key={`${line.timeSec}-${i}`}
                            ref={isActive ? activeLineRef : undefined}
                            type="button"
                            onClick={() => onSeek(line.timeSec)}
                            animate={{
                              scale: isActive ? 1.02 : 1,
                              opacity: isActive ? 1 : isPast ? 0.34 : 0.56,
                            }}
                            whileHover={{ opacity: 0.92 }}
                            whileTap={{ scale: 0.99 }}
                            transition={GENTLE_SPRING}
                            className={`block w-full text-left cursor-pointer rounded-xl px-3.5 py-2 -mx-3.5 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] origin-left ${
                              isActive
                                ? 'text-2xl sm:text-4xl font-bold text-slate-950 dark:text-white tracking-tight'
                                : 'text-lg sm:text-xl font-semibold text-slate-800 dark:text-white'
                            }`}
                          >
                            {line.text}
                          </motion.button>
                        );
                      })}
                    </div>
                  ) : lyrics.plainText ? (
                    <div className="whitespace-pre-line text-lg sm:text-xl leading-relaxed text-slate-800 dark:text-white/85 font-semibold py-4">
                      {lyrics.plainText}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <Mic2 className="w-10 h-10 text-slate-400 dark:text-white/30 mb-3" />
                      <p className="text-sm font-semibold text-slate-700 dark:text-white/80">
                        Lyrics unavailable for this track
                      </p>
                      <p className="text-xs text-slate-500 dark:text-white/50 mt-1 max-w-xs">
                        Switch to the Up Next tab to view upcoming tracks.
                      </p>
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="upnext-tab"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: APPLE_EASE }}
                  className="flex-1 overflow-y-auto space-y-1 pr-1"
                >
                  {queue.map((item, idx) => {
                    const active = idx === queueIndex;
                    return (
                      <motion.button
                        key={`${item.videoId}-${idx}`}
                        type="button"
                        whileTap={{ scale: 0.985 }}
                        onClick={() => onSelectQueueIndex(idx)}
                        className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#FA243C]/12 dark:bg-white/[0.12]'
                            : 'hover:bg-black/5 dark:hover:bg-white/[0.05]'
                        }`}
                      >
                        <CoverArt src={item.thumbnail} alt={item.title} className="w-11 h-11" />
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm font-semibold truncate ${
                              active ? 'text-[#FA243C]' : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                            {item.artistText}
                          </p>
                        </div>
                        <span className="font-mono-tabular text-xs text-slate-400 shrink-0">
                          {item.durationText}
                        </span>
                      </motion.button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
