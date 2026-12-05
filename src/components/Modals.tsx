import type { User } from 'firebase/auth';
import {
  Check,
  CheckCircle2,
  Cloud,
  Disc3,
  Download,
  Film,
  Headphones,
  Loader2,
  LogIn,
  LogOut,
  Moon,
  Music,
  Palette,
  Play,
  Plus,
  Radio,
  Sparkles,
  Sun,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { DownloadFormat, TrackItem, UserPlaylist } from '../types/music';
import { UI_STYLES, type UiStyleId } from '../utils/libraryStorage';
import { APPLE_SPRING } from '../utils/motionPresets';
import { CoverArt } from './CoverArt';

interface QueueDrawerProps {
  open: boolean;
  queue: TrackItem[];
  currentIndex: number;
  loadingRadio: boolean;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
  onRemoveIndex: (index: number) => void;
  onLoadRadio: () => void;
}

export function QueueDrawer({
  open,
  queue,
  currentIndex,
  loadingRadio,
  onClose,
  onSelectIndex,
  onRemoveIndex,
  onLoadRadio,
}: QueueDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-black/60"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={APPLE_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="glass-modal w-full max-w-md border-l border-slate-200 dark:border-white/[0.08] h-full flex flex-col"
          >
            <div className="p-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Up Next Queue</h2>
                <p className="text-xs text-slate-500 dark:text-neutral-400">
                  {queue.length} tracks in session
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onLoadRadio}
                  disabled={loadingRadio}
                  className="glass-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-slate-700 dark:text-neutral-200 active:scale-95 transition-transform cursor-pointer disabled:opacity-50"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>{loadingRadio ? 'Loading...' : 'Fill Radio'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white active:scale-90 transition-transform cursor-pointer"
                  aria-label="Close queue"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1 pb-24">
              {queue.length === 0 ? (
                <div className="py-16 text-center px-6">
                  <p className="text-sm font-medium text-slate-700 dark:text-neutral-300">Queue is empty</p>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                    Play any track to populate Up Next radio automatically.
                  </p>
                </div>
              ) : (
                queue.map((item, idx) => {
                  const active = idx === currentIndex;
                  return (
                    <div
                      key={`${item.videoId}-${idx}`}
                      className={`flex items-center gap-3 p-2 rounded-xl transition-colors ${
                        active
                          ? 'bg-[#FA243C]/12'
                          : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectIndex(idx)}
                        className="relative w-10 h-10 shrink-0 cursor-pointer"
                        aria-label={`Play ${item.title}`}
                      >
                        <CoverArt src={item.thumbnail} alt={item.title} className="w-10 h-10" roundedClass="rounded-md" />
                        {!active && (
                          <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 flex items-center justify-center rounded-md transition-opacity">
                            <Play className="w-3.5 h-3.5 text-white fill-current" />
                          </div>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectIndex(idx)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p
                          className={`text-sm font-medium truncate ${
                            active ? 'text-[#FA243C]' : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                          {item.artistText}
                        </p>
                      </button>
                      <span className="font-mono-tabular text-xs text-slate-400 shrink-0">
                        {item.durationText}
                      </span>
                      {!active && (
                        <button
                          type="button"
                          onClick={() => onRemoveIndex(idx)}
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-[#FA243C] active:scale-90 cursor-pointer"
                          aria-label={`Remove ${item.title} from queue`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface PlaylistModalsProps {
  createOpen: boolean;
  pickerTrack: TrackItem | null;
  playlists: UserPlaylist[];
  onCloseCreate: () => void;
  onCreatePlaylist: (name: string, description: string, initialTrack?: TrackItem) => void;
  onClosePicker: () => void;
  onAddTrackToPlaylist: (playlistId: string, track: TrackItem) => void;
}

export function PlaylistModals({
  createOpen,
  pickerTrack,
  playlists,
  onCloseCreate,
  onCreatePlaylist,
  onClosePicker,
  onAddTrackToPlaylist,
}: PlaylistModalsProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [quickName, setQuickName] = useState('');

  return (
    <>
      <AnimatePresence>
        {createOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onCloseCreate}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={APPLE_SPRING}
              onClick={(e) => e.stopPropagation()}
              className="glass-modal w-full max-w-md rounded-3xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">New Playlist</h2>
                <button
                  type="button"
                  onClick={onCloseCreate}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white active:scale-90 cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!name.trim()) return;
                  onCreatePlaylist(name.trim(), description.trim());
                  setName('');
                  setDescription('');
                  onCloseCreate();
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-neutral-300 mb-1">
                    Playlist Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Late Night Mix"
                    className="glass-input w-full h-11 px-3 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FA243C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-neutral-300 mb-1">
                    Description (optional)
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Vibes, mood, or notes"
                    className="glass-input w-full h-11 px-3 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FA243C]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={onCloseCreate}
                    className="px-4 h-10 rounded-full text-xs font-medium text-slate-600 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/[0.06] active:scale-95 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 h-10 rounded-full bg-[#FA243C] hover:opacity-90 text-white text-xs font-semibold active:scale-95 cursor-pointer"
                  >
                    Create
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pickerTrack && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClosePicker}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={APPLE_SPRING}
              onClick={(e) => e.stopPropagation()}
              className="glass-modal w-full max-w-sm rounded-3xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <CoverArt
                    src={pickerTrack.thumbnail}
                    alt={pickerTrack.title}
                    className="w-11 h-11 shrink-0 shadow"
                    roundedClass="rounded-lg"
                  />
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Add to Playlist
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                      {pickerTrack.title}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClosePicker}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white active:scale-90 cursor-pointer"
                  aria-label="Close picker"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!quickName.trim()) return;
                  onCreatePlaylist(quickName.trim(), '', pickerTrack);
                  setQuickName('');
                  onClosePicker();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={quickName}
                  onChange={(e) => setQuickName(e.target.value)}
                  placeholder="New playlist name..."
                  className="glass-input flex-1 h-10 px-3 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FA243C]"
                />
                <button
                  type="submit"
                  disabled={!quickName.trim()}
                  className="h-10 px-3.5 rounded-xl bg-[#FA243C] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-40 active:scale-95 cursor-pointer shrink-0"
                >
                  Create &amp; Add
                </button>
              </form>

              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {playlists.map((pl) => {
                  const already = pl.tracks.some((t) => t.videoId === pickerTrack.videoId);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        onAddTrackToPlaylist(pl.id, pickerTrack);
                        onClosePicker();
                      }}
                      className="glass-card w-full flex items-center justify-between p-2.5 rounded-xl text-left active:scale-[0.98] transition-transform cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CoverArt
                          src={pl.cover || pl.tracks[0]?.thumbnail}
                          alt={pl.name}
                          className="w-9 h-9 shrink-0"
                          roundedClass="rounded-lg"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {pl.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-neutral-400">
                            {pl.tracks.length} tracks
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#FA243C] shrink-0">
                        {already ? 'Added' : <Plus className="w-4 h-4" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// Strictly ONLY these 4 requested formats: FLAC, M4A, MP3, MP4
const FORMAT_OPTIONS: {
  id: DownloadFormat;
  label: string;
  quality: string;
  detail: string;
  icon: typeof Sparkles;
  accent?: boolean;
}[] = [
  {
    id: 'flac',
    label: 'FLAC',
    quality: 'Lossless Studio',
    detail: 'Uncompressed lossless container with full dynamic detail',
    icon: Sparkles,
    accent: true,
  },
  {
    id: 'm4a',
    label: 'M4A',
    quality: '320kbps AAC',
    detail: 'Apple Music native high-efficiency master audio',
    icon: Headphones,
  },
  {
    id: 'mp3',
    label: 'MP3',
    quality: '320kbps CBR',
    detail: 'Universal audio with embedded album cover artwork',
    icon: Music,
  },
  {
    id: 'mp4',
    label: 'MP4',
    quality: '1080p Artwork Video',
    detail: 'Full HD square artwork video stream with AAC audio',
    icon: Film,
  },
];

interface DownloadFormatModalProps {
  track: TrackItem | null;
  downloadingFormat: DownloadFormat | null;
  downloadedFormatsForTrack: DownloadFormat[];
  onClose: () => void;
  onConfirmDownload: (track: TrackItem, format: DownloadFormat) => Promise<void>;
}

export function DownloadFormatModal({
  track,
  downloadingFormat,
  downloadedFormatsForTrack,
  onClose,
  onConfirmDownload,
}: DownloadFormatModalProps) {
  const [checking, setChecking] = useState(false);
  const [availability, setAvailability] = useState<{
    checked: boolean;
    available: boolean;
    matchedTitle?: string;
    matchedArtist?: string;
    error?: string;
  }>({ checked: false, available: false });

  useEffect(() => {
    if (!track) {
      setAvailability({ checked: false, available: false });
      return;
    }
    let cancelled = false;
    setChecking(true);
    setAvailability({ checked: false, available: false });

    const params = new URLSearchParams({
      videoId: track.videoId,
      title: track.title,
      artist: track.artistText,
      duration: String(track.durationSec || 0),
      format: 'flac',
      check: '1',
    });

    fetch(`/api/music/download?${params.toString()}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok && data?.available) {
          setAvailability({
            checked: true,
            available: true,
            matchedTitle: data.matchedTitle,
            matchedArtist: data.matchedArtist,
          });
        } else {
          setAvailability({
            checked: true,
            available: false,
            error:
              data?.error ||
              'Verified original studio master is unavailable for offline download on this track.',
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAvailability({
            checked: true,
            available: false,
            error: 'Network check failed. Please retry.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [track]);

  return (
    <AnimatePresence>
      {track && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={() => !downloadingFormat && onClose()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={APPLE_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="glass-modal w-full max-w-md rounded-3xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <CoverArt
                  src={track.thumbnail}
                  alt={track.title}
                  className="w-14 h-14 shadow-lg shrink-0"
                  roundedClass="rounded-xl"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FA243C]">
                    Download Track
                  </p>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                    {track.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                    {track.artistText}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !downloadingFormat && onClose()}
                disabled={Boolean(downloadingFormat)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white active:scale-90 cursor-pointer disabled:opacity-40"
                aria-label="Close download modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {checking ? (
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] text-xs text-slate-600 dark:text-neutral-300">
                <Loader2 className="w-4 h-4 animate-spin text-[#FA243C] shrink-0" />
                <span>Verifying exact studio master match...</span>
              </div>
            ) : availability.checked && availability.available ? (
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  Matched: <strong>{availability.matchedTitle}</strong> · {availability.matchedArtist}
                </span>
              </div>
            ) : availability.checked ? (
              <div className="px-3.5 py-3 rounded-xl bg-[#FA243C]/10 text-xs text-[#FA243C] leading-relaxed">
                {availability.error}
              </div>
            ) : null}

            <div className="space-y-2">
              {FORMAT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isBusy = downloadingFormat === opt.id;
                const alreadySaved = downloadedFormatsForTrack.includes(opt.id);
                const disabled = checking || !availability.available || Boolean(downloadingFormat);

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onConfirmDownload(track, opt.id)}
                    className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border text-left transition-transform active:scale-[0.98] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      opt.accent
                        ? 'border-[#FA243C]/35 bg-[#FA243C]/[0.08] hover:bg-[#FA243C]/[0.14]'
                        : 'glass-card'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          opt.accent
                            ? 'bg-[#FA243C] text-white'
                            : 'bg-black/[0.06] dark:bg-white/[0.08] text-slate-700 dark:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {opt.label}
                          </span>
                          <span className="text-xs font-semibold text-[#FA243C]">
                            {opt.quality}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                          {opt.detail}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isBusy ? (
                        <Disc3 className="w-5 h-5 text-[#FA243C] animate-spin" />
                      ) : alreadySaved ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Saved</span>
                        </span>
                      ) : (
                        <Download className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-neutral-400 text-center">
              Downloads save both to your device and Auronix Offline Library.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Sorted Multi-Effect UI Style Picker Modal */
interface StylePickerModalProps {
  open: boolean;
  uiStyle: UiStyleId;
  theme: 'dark' | 'light';
  onClose: () => void;
  onSelectStyle: (id: UiStyleId) => void;
  onToggleTheme: () => void;
}

export function StylePickerModal({
  open,
  uiStyle,
  theme,
  onClose,
  onSelectStyle,
  onToggleTheme,
}: StylePickerModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={APPLE_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="glass-modal w-full max-w-lg rounded-3xl p-5 sm:p-6 space-y-4 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FA243C]/12 text-[#FA243C] flex items-center justify-center shrink-0">
                  <Palette className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
                    Appearance &amp; UI Effects
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-neutral-400">
                    Pick a surface engine tuned for your device
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white active:scale-90 cursor-pointer"
                aria-label="Close UI style picker"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Crisp Light / Dark Mode Switcher */}
            <div className="glass-input p-1 rounded-2xl grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => theme !== 'light' && onToggleTheme()}
                className={`h-10 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold transition-all cursor-pointer ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>Light Mode</span>
              </button>
              <button
                type="button"
                onClick={() => theme !== 'dark' && onToggleTheme()}
                className={`h-10 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold transition-all cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-slate-900 text-white shadow-sm ring-1 ring-white/10'
                    : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-sky-400" />
                <span>Dark Mode</span>
              </button>
            </div>

            {/* Cleanly Sorted 5 Surface Effects */}
            <div className="space-y-2.5">
              {UI_STYLES.map((opt) => {
                const active = uiStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectStyle(opt.id)}
                    className={`w-full flex items-center gap-3.5 p-3 rounded-2xl text-left transition-all active:scale-[0.985] cursor-pointer ${
                      active
                        ? 'glass-card ring-2 ring-[#FA243C]'
                        : 'glass-card hover:opacity-95'
                    }`}
                  >
                    {/* Visual Mini Surface Swatch */}
                    <div
                      className="w-14 h-11 rounded-xl shrink-0 relative overflow-hidden ring-1 ring-white/20 flex items-center justify-center"
                      style={{ background: opt.previewBg }}
                    >
                      <div
                        className="w-7 h-4 rounded-md border border-white/30"
                        style={{
                          background:
                            opt.id === 'neumorphism'
                              ? 'rgba(255,255,255,0.12)'
                              : opt.id === 'liquid-glass'
                                ? 'rgba(255,255,255,0.22)'
                                : 'rgba(255,255,255,0.08)',
                        }}
                      />
                      <span
                        className="absolute bottom-1 right-1 w-2 h-2 rounded-full"
                        style={{ backgroundColor: opt.previewAccent }}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {opt.name}
                        </span>
                        {!opt.usesBlur && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <Zap className="w-2.5 h-2.5" />
                            Fast
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 line-clamp-1 mt-0.5">
                        {opt.tagline}
                      </p>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[#FA243C] text-white'
                          : 'border border-black/15 dark:border-white/20'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface AccountModalProps {
  open: boolean;
  user: User | null;
  signingIn: boolean;
  authError: string | null;
  uiStyle: UiStyleId;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenStylePicker: () => void;
  onOpenSettings: () => void;
}

export function AccountModal({
  open,
  user,
  signingIn,
  authError,
  uiStyle,
  onClose,
  onSignIn,
  onSignOut,
  onOpenStylePicker,
  onOpenSettings,
}: AccountModalProps) {
  const activeStyle = UI_STYLES.find((s) => s.id === uiStyle) || UI_STYLES[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={APPLE_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="glass-modal w-full max-w-md rounded-3xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FA243C]">
                  Auronix Account
                </p>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {user ? 'Cloud Sync Active' : 'Sign in to Sync'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white active:scale-90 cursor-pointer"
                aria-label="Close account dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {user ? (
              <div className="glass-card rounded-2xl p-4 flex items-center gap-3.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Profile'}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover ring-2 ring-[#FA243C]/60 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-[#FA243C] text-white font-bold text-lg flex items-center justify-center shrink-0 uppercase">
                    {(user.displayName || 'U').charAt(0)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {user.displayName || 'Auronix Listener'}
                  </p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Playlists, Likes &amp; Settings Synced</span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="glass-card rounded-2xl p-4 space-y-2">
                <p className="text-xs text-slate-600 dark:text-neutral-300 leading-relaxed">
                  Sign in with Google to sync your custom playlists, liked songs, theme preferences, and display name across sessions and Listen Together rooms.
                </p>
              </div>
            )}

            {authError && (
              <div className="rounded-xl bg-[#FA243C]/12 border border-[#FA243C]/30 px-3.5 py-2.5 text-xs text-[#FA243C]">
                {authError}
              </div>
            )}

            {/* Sorted UI Effect Switcher */}
            <div className="glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ring-1 ring-white/20"
                  style={{ background: activeStyle.previewBg }}
                >
                  <Palette className="w-4 h-4 text-white" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    UI Style · {activeStyle.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400 truncate">
                    Basic, Liquid Glass, Neumorphism &amp; more
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenStylePicker();
                }}
                className="glass-pill px-3.5 h-9 rounded-full text-xs font-semibold text-slate-800 dark:text-white active:scale-95 transition-transform cursor-pointer shrink-0"
              >
                Switch
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                className="glass-pill px-4 h-10 rounded-full text-xs font-semibold text-slate-700 dark:text-neutral-200 active:scale-95 transition-transform cursor-pointer"
              >
                All Settings
              </button>

              {user ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-5 h-10 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 active:scale-95 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={onSignIn}
                  className="inline-flex items-center gap-2 px-5 h-10 rounded-full bg-[#FA243C] text-white text-xs font-semibold hover:brightness-110 disabled:opacity-50 active:scale-95 cursor-pointer shadow-lg shadow-[#FA243C]/25"
                >
                  {signingIn ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <LogIn className="w-4 h-4" />
                  )}
                  <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
