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
import { useEffect, useMemo, useRef, useState } from 'react';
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
    window.addEventListener('resize', reportRect);
    window.addEventListener('scroll', reportRect, true);
    return () => {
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
    <div className="relative overflow-hidden rounded-3xl min-h-[76vh] bg-white dark:bg-[#0D0D10] p-5 sm:p-8 lg:p-10 shadow-2xl border border-slate-200/60 dark:border-white/[0.07]">
      {/* Dynamic Apple Music / SimpMusic Blurred Cover Backdrop */}
      {track.thumbnail && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={track.thumbnail}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-150 blur-[110px] opacity-35 dark:opacity-55 saturate-200 animate-ambient-drift"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white/65 via-white/80 to-white dark:from-black/35 dark:via-[#0A0A0D]/70 dark:to-[#0A0A0D]/95" />
        </div>
      )}

      <div className="relative z-10 space-y-6">
        {/* Top Row */}
        <div className="flex items-center justify-between gap-4">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-xs font-semibold text-slate-700 dark:text-white hover:bg-black/10 dark:hover:bg-white/[0.16] cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
              <span>Close</span>
            </button>
          ) : (
            <span className="text-xs font-semibold text-slate-500 dark:text-neutral-400">
              Now Playing{activeLocalFormat ? ` · Offline ${activeLocalFormat.toUpperCase()}` : ''}
            </span>
          )}

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-full bg-black/[0.06] dark:bg-white/[0.1]">
              <button
                type="button"
                onClick={() => showVideo && onToggleVideo()}
                className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  !showVideo
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-neutral-300'
                }`}
              >
                Song
              </button>
              <button
                type="button"
                onClick={() => !showVideo && onToggleVideo()}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  showVideo
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-neutral-300'
                }`}
              >
                <Video className="w-3 h-3" />
                <span>Video</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Docked Artwork / Video Slot & Transport */}
          <div className="lg:col-span-5 space-y-6 max-w-[430px] mx-auto w-full">
            <div
              ref={videoSlotRef}
              className={`relative aspect-square w-full rounded-2xl overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.45)] transition-transform duration-500 bg-black ring-1 ring-white/10 ${
                isPlaying ? 'scale-100' : 'scale-[0.97]'
              }`}
            >
              <CoverArt
                src={track.thumbnail}
                alt={track.title}
                className="w-full h-full"
                roundedClass="rounded-2xl"
              />
            </div>

            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-white truncate">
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
                  <button
                    type="button"
                    onClick={() => onOpenPlaylistPicker(track)}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-slate-700 dark:text-white hover:bg-black/10 dark:hover:bg-white/[0.18] transition-colors cursor-pointer"
                    title="Add to playlist"
                    aria-label="Add to playlist"
                  >
                    <ListPlus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownload(track)}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-slate-700 dark:text-white hover:bg-[#FA243C] hover:text-white transition-colors cursor-pointer"
                    title="Download (FLAC, M4A, MP3, MP4)"
                    aria-label="Download song"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLike(track)}
                    className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                      isLiked
                        ? 'bg-[#FA243C]/20 text-[#FA243C]'
                        : 'bg-black/[0.06] dark:bg-white/[0.1] text-slate-700 dark:text-white hover:text-[#FA243C]'
                    }`}
                    aria-label={isLiked ? 'Unlike song' : 'Like song'}
                  >
                    <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                  </button>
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
                <button
                  type="button"
                  onClick={onToggleShuffle}
                  className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                    shuffle
                      ? 'text-[#FA243C]'
                      : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  aria-label="Toggle shuffle"
                >
                  <Shuffle className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onPrev}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-800 dark:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  aria-label="Previous track"
                >
                  <SkipBack className="w-6 h-6 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="w-16 h-16 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isBuffering ? (
                    <Disc3 className="w-7 h-7 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-7 h-7 fill-current" />
                  ) : (
                    <Play className="w-7 h-7 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onNext}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-800 dark:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  aria-label="Next track"
                >
                  <SkipForward className="w-6 h-6 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={onCycleRepeat}
                  className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                    repeat !== 'off'
                      ? 'text-[#FA243C]'
                      : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  aria-label={`Repeat mode: ${repeat}`}
                >
                  {repeat === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
                </button>
              </div>

              {/* Radio, Sound Profile, Sleep Timer */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onStartRadio(track)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-xs font-medium text-slate-700 dark:text-neutral-200 hover:bg-black/10 dark:hover:bg-white/[0.16] cursor-pointer"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Radio</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowSoundMenu((s) => !s)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    showSoundMenu || eqPreset.id !== 'studio'
                      ? 'bg-[#FA243C]/20 text-[#FA243C]'
                      : 'bg-black/[0.06] dark:bg-white/[0.1] text-slate-700 dark:text-neutral-200'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{eqPreset.name.split(' ')[0]}</span>
                </button>

                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-xs text-slate-700 dark:text-neutral-200">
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

              {showSoundMenu && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-2 rounded-2xl bg-black/[0.05] dark:bg-white/[0.07]">
                  {eqPresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectEq(preset.id)}
                      className={`px-2 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        eqPreset.id === preset.id
                          ? 'bg-[#FA243C] text-white'
                          : 'text-slate-600 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      {preset.name.split(' ')[0]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Apple Music Sing / SimpMusic Synced Lyrics & Up Next */}
          <div className="lg:col-span-7 flex flex-col h-[560px]">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200/70 dark:border-white/[0.08]">
              <div className="flex items-center gap-1 p-1 rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setRightTab('lyrics')}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    rightTab === 'lyrics'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-600 dark:text-neutral-300'
                  }`}
                >
                  <Mic2 className="w-3.5 h-3.5" />
                  <span>Lyrics</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('upnext')}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    rightTab === 'upnext'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-600 dark:text-neutral-300'
                  }`}
                >
                  <ListMusic className="w-3.5 h-3.5" />
                  <span>Up Next ({queue.length})</span>
                </button>
              </div>

              {rightTab === 'lyrics' && (lyrics.synced || lyrics.plainText) && (
                <button
                  type="button"
                  onClick={onDownloadLyrics}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-neutral-300 hover:text-[#FA243C] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save .LRC</span>
                </button>
              )}
            </div>

            {rightTab === 'lyrics' ? (
              <div className="flex-1 overflow-y-auto no-scrollbar pr-2">
                {loadingLyrics ? (
                  <div className="space-y-5 py-8">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-7 rounded-lg bg-slate-300/60 dark:bg-white/[0.08] animate-pulse"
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
                        <button
                          key={`${line.timeSec}-${i}`}
                          ref={isActive ? activeLineRef : undefined}
                          type="button"
                          onClick={() => onSeek(line.timeSec)}
                          className={`block w-full text-left transition-all duration-300 cursor-pointer rounded-2xl px-3.5 py-2 -mx-3.5 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] ${
                            isActive
                              ? 'text-2xl sm:text-4xl font-bold text-slate-950 dark:text-white tracking-tight scale-[1.01] origin-left'
                              : isPast
                                ? 'text-lg sm:text-xl font-semibold text-slate-400/70 dark:text-white/25 blur-[0.4px] hover:blur-none'
                                : 'text-lg sm:text-xl font-semibold text-slate-600/80 dark:text-white/45 blur-[0.2px] hover:blur-none'
                          }`}
                        >
                          {line.text}
                        </button>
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
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-1 pr-1">
                {queue.map((item, idx) => {
                  const active = idx === queueIndex;
                  return (
                    <button
                      key={`${item.videoId}-${idx}`}
                      type="button"
                      onClick={() => onSelectQueueIndex(idx)}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FA2D48]/15 dark:bg-white/[0.12]'
                          : 'hover:bg-black/5 dark:hover:bg-white/[0.05]'
                      }`}
                    >
                      <CoverArt src={item.thumbnail} alt={item.title} className="w-11 h-11" />
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-semibold truncate ${
                            active ? 'text-[#FA2D48]' : 'text-slate-900 dark:text-white'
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
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
