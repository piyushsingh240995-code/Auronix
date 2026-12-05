import { CheckCircle2, Download, Heart, ListPlus, Pause, Play, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import type { TrackItem } from '../types/music';
import { SNAPPY_SPRING } from '../utils/motionPresets';
import { CoverArt } from './CoverArt';

interface TrackRowProps {
  track: TrackItem;
  index?: number;
  isCurrent: boolean;
  isPlaying: boolean;
  isLiked: boolean;
  isDownloaded?: boolean;
  compact?: boolean;
  onPlay: (track: TrackItem) => void;
  onToggleLike: (track: TrackItem) => void;
  onAddToQueue: (track: TrackItem) => void;
  onOpenPlaylistPicker: (track: TrackItem) => void;
  onDownload: (track: TrackItem) => void;
  onArtistClick?: (artistId?: string, artistName?: string) => void;
}

export function TrackRow({
  track,
  index,
  isCurrent,
  isPlaying,
  isLiked,
  isDownloaded = false,
  compact = false,
  onPlay,
  onToggleLike,
  onAddToQueue,
  onOpenPlaylistPicker,
  onDownload,
  onArtistClick,
}: TrackRowProps) {
  const firstArtist = track.artists[0];

  return (
    <motion.div
      whileTap={{ scale: 0.993 }}
      transition={SNAPPY_SPRING}
      className={`group flex items-center gap-3.5 px-3 py-2 rounded-[10px] transition-colors duration-150 ${
        isCurrent
          ? 'bg-[#FA243C]/10 dark:bg-white/[0.09]'
          : !compact
            ? 'odd:bg-black/[0.014] dark:odd:bg-white/[0.018] hover:bg-black/[0.045] dark:hover:bg-white/[0.065]'
            : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.055]'
      }`}
    >
      {typeof index === 'number' && !compact && (
        <div className="w-6 text-center shrink-0">
          {isCurrent && isPlaying ? (
            <div className="flex items-end justify-center gap-0.5 h-3.5" aria-label="Playing">
              <span className="eq-bar w-0.5 h-full bg-[#FA243C] rounded-full" style={{ animationDelay: '0ms' }} />
              <span className="eq-bar w-0.5 h-full bg-[#FA243C] rounded-full" style={{ animationDelay: '180ms' }} />
              <span className="eq-bar w-0.5 h-full bg-[#FA243C] rounded-full" style={{ animationDelay: '340ms' }} />
            </div>
          ) : (
            <>
              <span
                className={`font-mono-tabular text-xs ${
                  isCurrent ? 'text-[#FA243C] font-semibold' : 'text-slate-400 dark:text-neutral-500'
                } group-hover:hidden`}
              >
                {index + 1}
              </span>
              <button
                type="button"
                onClick={() => onPlay(track)}
                className="hidden group-hover:inline-flex items-center justify-center text-[#FA243C] cursor-pointer"
                aria-label={`Play ${track.title}`}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
              </button>
            </>
          )}
        </div>
      )}

      <motion.button
        type="button"
        whileTap={{ scale: 0.9 }}
        transition={SNAPPY_SPRING}
        onClick={() => onPlay(track)}
        className={`relative ${compact ? 'w-11 h-11' : 'w-10 h-10'} shrink-0 cursor-pointer rounded-[8px] overflow-hidden ring-1 ring-inset ring-black/10 dark:ring-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FA243C]`}
        aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
      >
        <CoverArt
          src={track.thumbnail}
          alt={track.title}
          className="w-full h-full"
          roundedClass="rounded-[8px]"
        />
        <div
          className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity duration-200 ${
            isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          {isCurrent && isPlaying ? (
            <Pause className="w-4 h-4 text-white fill-current" />
          ) : (
            <Play className="w-4 h-4 text-white fill-current ml-0.5" />
          )}
        </div>
      </motion.button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => onPlay(track)}
            className={`text-left text-[13.5px] font-medium truncate cursor-pointer ${
              isCurrent ? 'text-[#FA243C] font-semibold' : 'text-slate-900 dark:text-white'
            }`}
          >
            {track.title}
          </button>
          {isDownloaded && (
            <span title="Available offline" className="inline-flex shrink-0">
              <CheckCircle2
                className="w-3.5 h-3.5 text-emerald-500"
                aria-label="Available offline"
              />
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
          {firstArtist?.id && onArtistClick ? (
            <button
              type="button"
              onClick={() => onArtistClick(firstArtist.id, firstArtist.name)}
              className="hover:underline hover:text-slate-900 dark:hover:text-white truncate cursor-pointer"
            >
              {track.artistText}
            </button>
          ) : (
            <span className="truncate">{track.artistText}</span>
          )}
          {!compact && track.album?.name && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate hidden sm:inline">{track.album.name}</span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <motion.button
          type="button"
          whileTap={{ scale: 0.78 }}
          animate={isLiked ? { scale: [1, 1.32, 0.94, 1] } : { scale: 1 }}
          transition={{ duration: 0.28 }}
          onClick={() => onToggleLike(track)}
          className={`min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
            isLiked
              ? 'text-[#FA243C]'
              : 'text-slate-400 hover:text-slate-900 dark:hover:text-white opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
          }`}
          aria-label={isLiked ? `Remove ${track.title} from liked songs` : `Like ${track.title}`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.84 }}
          transition={SNAPPY_SPRING}
          onClick={() => onDownload(track)}
          className={`min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
            isDownloaded
              ? 'text-emerald-500 hover:text-emerald-400'
              : 'text-slate-400 hover:text-slate-900 dark:hover:text-white opacity-75 sm:opacity-65 sm:group-hover:opacity-100 focus:opacity-100'
          }`}
          title="Download (FLAC, M4A, MP3, MP4)"
          aria-label={`Download ${track.title}`}
        >
          <Download className="w-4 h-4" />
        </motion.button>

        {!compact && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.84 }}
            transition={SNAPPY_SPRING}
            onClick={() => onAddToQueue(track)}
            className="hidden sm:flex min-w-[32px] min-h-[32px] items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            title="Add to queue"
            aria-label={`Add ${track.title} to queue`}
          >
            <ListPlus className="w-4 h-4" />
          </motion.button>
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.84 }}
          transition={SNAPPY_SPRING}
          onClick={() => onOpenPlaylistPicker(track)}
          className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-slate-400 hover:text-[#FA243C] opacity-80 sm:opacity-70 sm:group-hover:opacity-100 focus:opacity-100 transition-colors cursor-pointer"
          title="Add to playlist"
          aria-label={`Add ${track.title} to playlist`}
        >
          <Plus className="w-4 h-4" />
        </motion.button>

        <span className="font-mono-tabular text-xs text-slate-400 dark:text-neutral-500 w-10 text-right">
          {track.durationText || 'Full'}
        </span>
      </div>
    </motion.div>
  );
}
