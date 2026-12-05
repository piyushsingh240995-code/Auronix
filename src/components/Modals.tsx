import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Cloud,
  Disc3,
  Download,
  Droplets,
  Film,
  Headphones,
  Loader2,
  LogIn,
  LogOut,
  Music,
  Play,
  Plus,
  Radio,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { DownloadFormat, TrackItem, UserPlaylist } from '../types/music';
import { APPLE_SPRING, SNAPPY_SPRING } from '../utils/motionPresets';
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
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm"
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
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={onLoadRadio}
                  disabled={loadingRadio}
                  className="glass-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-slate-700 dark:text-neutral-200 cursor-pointer disabled:opacity-50"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>{loadingRadio ? 'Loading...' : 'Fill Radio'}</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={onClose}
                  className="p-2 rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  aria-label="Close queue"
                >
                  <X className="w-4 h-4" />
                </motion.button>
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
                    <motion.div
                      key={`${item.videoId}-${idx}`}
                      whileTap={{ scale: 0.985 }}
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
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.85 }}
                          onClick={() => onRemoveIndex(idx)}
                          className="p-1.5 text-slate-400 hover:text-[#FA243C] cursor-pointer"
                          aria-label={`Remove ${item.title} from queue`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </motion.button>
                      )}
                    </motion.div>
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
            transition={{ duration: 0.18 }}
            onClick={onCloseCreate}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={APPLE_SPRING}
              onClick={(e) => e.stopPropagation()}
              className="glass-modal w-full max-w-md rounded-3xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">New Playlist</h2>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={onCloseCreate}
                  className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </motion.button>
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
                    className="glass-input w-full h-10 px-3 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FA243C]"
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
                    className="glass-input w-full h-10 px-3 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FA243C]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={onCloseCreate}
                    className="px-4 py-2 rounded-full text-xs font-medium text-slate-600 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/[0.06] cursor-pointer"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.94 }}
                    className="px-5 py-2 rounded-full bg-[#FA243C] hover:opacity-90 text-white text-xs font-semibold cursor-pointer"
                  >
                    Create
                  </motion.button>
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
            transition={{ duration: 0.18 }}
            onClick={onClosePicker}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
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
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={onClosePicker}
                  className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  aria-label="Close picker"
                >
                  <X className="w-4 h-4" />
                </motion.button>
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
                  className="glass-input flex-1 h-9 px-3 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FA243C]"
                />
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.94 }}
                  disabled={!quickName.trim()}
                  className="h-9 px-3.5 rounded-xl bg-[#FA243C] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer shrink-0"
                >
                  Create &amp; Add
                </motion.button>
              </form>

              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {playlists.map((pl) => {
                  const already = pl.tracks.some((t) => t.videoId === pickerTrack.videoId);
                  return (
                    <motion.button
                      key={pl.id}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        onAddTrackToPlaylist(pl.id, pickerTrack);
                        onClosePicker();
                      }}
                      className="glass-card w-full flex items-center justify-between p-2.5 rounded-xl text-left cursor-pointer"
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
                    </motion.button>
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
          transition={{ duration: 0.18 }}
          onClick={() => !downloadingFormat && onClose()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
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
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={() => !downloadingFormat && onClose()}
                disabled={Boolean(downloadingFormat)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer disabled:opacity-40"
                aria-label="Close download modal"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            {/* Verification banner */}
            {checking ? (
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] text-xs text-slate-600 dark:text-neutral-300">
                <Loader2 className="w-4 h-4 animate-spin text-[#FA243C] shrink-0" />
                <span>Verifying exact studio master match...</span>
              </div>
            ) : availability.checked && availability.available ? (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  Matched: <strong>{availability.matchedTitle}</strong> · {availability.matchedArtist}
                </span>
              </motion.div>
            ) : availability.checked ? (
              <div className="px-3.5 py-3 rounded-xl bg-[#FA243C]/10 text-xs text-[#FA243C] leading-relaxed">
                {availability.error}
              </div>
            ) : null}

            {/* Strictly 4 format options: FLAC, M4A, MP3, MP4 */}
            <div className="space-y-2">
              {FORMAT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isBusy = downloadingFormat === opt.id;
                const alreadySaved = downloadedFormatsForTrack.includes(opt.id);
                const disabled = checking || !availability.available || Boolean(downloadingFormat);

                return (
                  <motion.button
                    key={opt.id}
                    type="button"
                    whileTap={!disabled ? { scale: 0.98 } : undefined}
                    disabled={disabled}
                    onClick={() => onConfirmDownload(track, opt.id)}
                    className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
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
                  </motion.button>
                );
              })}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-neutral-400 text-center">
              Downloads save both to your device and RonzaiMusic Offline Library.
            </p>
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
  liquidGlass: boolean;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onToggleLiquidGlass: () => void;
  onOpenSettings: () => void;
}

export function AccountModal({
  open,
  user,
  signingIn,
  authError,
  liquidGlass,
  onClose,
  onSignIn,
  onSignOut,
  onToggleLiquidGlass,
  onOpenSettings,
}: AccountModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={APPLE_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="glass-modal w-full max-w-md rounded-3xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FA243C]">
                  RonzaiMusic Account
                </p>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {user ? 'Cloud Sync Active' : 'Sign in to Sync'}
                </h2>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={onClose}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                aria-label="Close account dialog"
              >
                <X className="w-4 h-4" />
              </motion.button>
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
                    {user.displayName || 'RonzaiMusic Listener'}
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
                  Sign in with Google to sync your custom playlists, liked songs, Liquid Glass preferences, and display name across sessions and Listen Together rooms.
                </p>
              </div>
            )}

            {authError && (
              <div className="rounded-xl bg-[#FA243C]/12 border border-[#FA243C]/30 px-3.5 py-2.5 text-xs text-[#FA243C]">
                {authError}
              </div>
            )}

            {/* Quick Liquid Glass Switch */}
            <div className="glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Droplets className="w-4 h-4 text-sky-500 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">Liquid Glass UI</p>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    {liquidGlass ? 'Refractive glass active' : 'Classic solid mode'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={liquidGlass}
                onClick={onToggleLiquidGlass}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  liquidGlass ? 'bg-[#FA243C]' : 'bg-black/15 dark:bg-white/20'
                }`}
              >
                <motion.span
                  animate={{ x: liquidGlass ? 22 : 2 }}
                  transition={SNAPPY_SPRING}
                  className="inline-block h-5 w-5 rounded-full bg-white shadow-sm"
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                className="glass-pill px-4 h-10 rounded-full text-xs font-semibold text-slate-700 dark:text-neutral-200 cursor-pointer"
              >
                All Settings
              </motion.button>

              {user ? (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-5 h-10 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </motion.button>
              ) : (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  disabled={signingIn}
                  onClick={onSignIn}
                  className="inline-flex items-center gap-2 px-5 h-10 rounded-full bg-[#FA243C] text-white text-xs font-semibold hover:brightness-110 disabled:opacity-50 cursor-pointer shadow-lg shadow-[#FA243C]/25"
                >
                  {signingIn ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <LogIn className="w-4 h-4" />
                  )}
                  <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
                </motion.button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
