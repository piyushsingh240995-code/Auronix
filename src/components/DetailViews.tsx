import {
  ArrowLeft,
  Check,
  Download,
  Globe,
  HardDriveDownload,
  Heart,
  History,
  ListMusic,
  Loader2,
  Moon,
  Pause,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Shuffle,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  AlbumDetail,
  ArtistDetail,
  BrowseCardItem,
  DownloadFormat,
  DownloadedTrackMeta,
  PlaylistDetail,
  SearchResponse,
  TrackItem,
  UserPlaylist,
} from '../types/music';
import { formatBytes } from '../utils/downloadStore';
import type { AppSettings } from '../utils/libraryStorage';
import { CoverArt } from './CoverArt';
import { TrackRow } from './TrackRow';

interface CollectionHeaderProps {
  badge?: string;
  title: string;
  subtitle?: string;
  meta?: string;
  thumbnail?: string;
  collageThumbnails?: string[];
  roundArt?: boolean;
  iconFallback?: 'liked' | 'history' | 'playlist';
  onBack?: () => void;
  onPlayAll?: () => void;
  onShufflePlay?: () => void;
  extraActions?: React.ReactNode;
}

function CollectionCover({
  title,
  thumbnail,
  collageThumbnails,
  roundArt,
  iconFallback,
}: Pick<CollectionHeaderProps, 'title' | 'thumbnail' | 'collageThumbnails' | 'roundArt' | 'iconFallback'>) {
  if (collageThumbnails && collageThumbnails.length >= 4 && !roundArt) {
    return (
      <div className="w-40 h-40 sm:w-52 sm:h-52 shrink-0 rounded-xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.45)] grid grid-cols-2 grid-rows-2 bg-neutral-900 ring-1 ring-inset ring-black/10 dark:ring-white/10">
        {collageThumbnails.slice(0, 4).map((src, i) => (
          <img
            key={`${src}-${i}`}
            src={src}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ))}
      </div>
    );
  }

  if (!thumbnail && iconFallback === 'liked') {
    return (
      <div className="w-40 h-40 sm:w-52 sm:h-52 shrink-0 rounded-xl bg-gradient-to-br from-[#FA243C] to-[#9E1426] text-white flex items-center justify-center shadow-[0_20px_50px_rgba(0,0,0,0.4)]">
        <Heart className="w-16 h-16 fill-current" />
      </div>
    );
  }

  if (!thumbnail && iconFallback === 'history') {
    return (
      <div className="w-40 h-40 sm:w-52 sm:h-52 shrink-0 rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 text-white flex items-center justify-center shadow-[0_20px_50px_rgba(0,0,0,0.4)]">
        <History className="w-16 h-16" />
      </div>
    );
  }

  if (!thumbnail && iconFallback === 'playlist') {
    return (
      <div className="w-40 h-40 sm:w-52 sm:h-52 shrink-0 rounded-xl bg-gradient-to-br from-[#FA243C]/90 to-[#781221] text-white flex items-center justify-center shadow-[0_20px_50px_rgba(0,0,0,0.4)]">
        <ListMusic className="w-16 h-16" />
      </div>
    );
  }

  return (
    <CoverArt
      src={thumbnail}
      alt={title}
      className="w-40 h-40 sm:w-52 sm:h-52 shrink-0 shadow-[0_20px_50px_rgba(0,0,0,0.45)] ring-1 ring-inset ring-black/10 dark:ring-white/10"
      roundedClass={roundArt ? 'rounded-full' : 'rounded-xl'}
    />
  );
}

/** Cinematic Apple Music Frosted Artwork Hero Stage */
function CollectionHeader({
  badge,
  title,
  subtitle,
  meta,
  thumbnail,
  collageThumbnails,
  roundArt,
  iconFallback,
  onBack,
  onPlayAll,
  onShufflePlay,
  extraActions,
}: CollectionHeaderProps) {
  const heroBg = thumbnail || collageThumbnails?.[0];

  return (
    <div className="relative overflow-hidden rounded-3xl border border-black/[0.07] dark:border-white/[0.09] bg-white/85 dark:bg-[#1E1E24]/85 p-6 sm:p-8 shadow-2xl">
      {heroBg && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={heroBg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover animate-ambient-drift blur-[105px] opacity-35 dark:opacity-45 saturate-200"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-white/60 to-white/35 dark:from-[#16161B]/95 dark:via-[#16161B]/70 dark:to-[#16161B]/45" />
        </div>
      )}

      <div className="relative z-10 space-y-5">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-xs font-semibold text-slate-800 dark:text-white hover:bg-black/10 dark:hover:bg-white/[0.18] cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end gap-6 sm:gap-8">
          <CollectionCover
            title={title}
            thumbnail={thumbnail}
            collageThumbnails={collageThumbnails}
            roundArt={roundArt}
            iconFallback={iconFallback}
          />

          <div className="space-y-2.5 min-w-0 flex-1">
            {badge && (
              <p className="text-xs font-bold uppercase tracking-wider text-[#FA243C]">
                {badge}
              </p>
            )}
            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-tight leading-[1.08] text-balance">
              {title}
            </h1>
            {subtitle && (
              <p className="text-base font-medium text-slate-700 dark:text-neutral-200 line-clamp-2">
                {subtitle}
              </p>
            )}
            {meta && (
              <p className="text-xs text-slate-500 dark:text-neutral-400 font-medium">{meta}</p>
            )}

            {(onPlayAll || onShufflePlay || extraActions) && (
              <div className="pt-3 flex flex-wrap items-center gap-2.5">
                {onPlayAll && (
                  <button
                    type="button"
                    onClick={onPlayAll}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#FA243C] hover:brightness-110 text-white text-xs sm:text-sm font-semibold cursor-pointer shadow-lg shadow-[#FA243C]/30 whitespace-nowrap shrink-0"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play</span>
                  </button>
                )}
                {onShufflePlay && (
                  <button
                    type="button"
                    onClick={onShufflePlay}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-black/[0.07] dark:bg-white/[0.12] hover:bg-black/10 dark:hover:bg-white/[0.18] text-slate-900 dark:text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Shuffle className="w-4 h-4 text-[#FA243C]" />
                    <span>Shuffle</span>
                  </button>
                )}
                {extraActions}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Dedicated Apple Music Library & Playlists Hub (accessible across Mobile & Desktop!) */
interface PlaylistsHubViewProps {
  playlists: UserPlaylist[];
  likedCount: number;
  downloadsCount: number;
  historyCount: number;
  onOpenPlaylist: (id: string) => void;
  onCreatePlaylist: () => void;
  onDeletePlaylist: (id: string) => void;
  onOpenSection: (view: 'liked' | 'downloads' | 'history') => void;
}

export function PlaylistsHubView({
  playlists,
  likedCount,
  downloadsCount,
  historyCount,
  onOpenPlaylist,
  onCreatePlaylist,
  onDeletePlaylist,
  onOpenSection,
}: PlaylistsHubViewProps) {
  return (
    <div className="space-y-8 pb-8">
      <div className="flex items-center justify-between pb-3 border-b border-black/[0.07] dark:border-white/[0.08]">
        <h1 className="text-[32px] font-bold text-slate-900 dark:text-white tracking-tight leading-none">
          Library
        </h1>
        <button
          type="button"
          onClick={onCreatePlaylist}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#FA243C] hover:opacity-90 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>New Playlist</span>
        </button>
      </div>

      {/* Apple Music Library Rows */}
      <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07] border-y border-black/[0.06] dark:border-white/[0.07]">
        {[
          { id: 'liked' as const, label: 'Liked Songs', count: `${likedCount} songs`, icon: Heart },
          {
            id: 'downloads' as const,
            label: 'Downloaded',
            count: `${downloadsCount} offline files`,
            icon: HardDriveDownload,
          },
          { id: 'history' as const, label: 'Recently Played', count: `${historyCount} tracks`, icon: History },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenSection(item.id)}
              className="w-full flex items-center justify-between py-3.5 px-2 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Icon className="w-5 h-5 text-[#FA243C]" />
                <span className="text-base font-medium text-slate-900 dark:text-white">
                  {item.label}
                </span>
              </span>
              <span className="font-mono-tabular text-xs text-slate-400 dark:text-neutral-500">
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Playlists Grid */}
      <section className="space-y-4">
        <h2 className="text-[19px] font-bold text-slate-900 dark:text-white tracking-tight">
          All Playlists ({playlists.length})
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {playlists.map((pl) => {
            const distinct: string[] = [];
            for (const t of pl.tracks) {
              if (t.thumbnail && !distinct.includes(t.thumbnail)) {
                distinct.push(t.thumbnail);
                if (distinct.length >= 4) break;
              }
            }
            const single = pl.cover || pl.tracks[0]?.thumbnail;

            return (
              <div key={pl.id} className="group space-y-2">
                <div className="relative aspect-square rounded-[10px] overflow-hidden shadow-md ring-1 ring-inset ring-black/10 dark:ring-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => onOpenPlaylist(pl.id)}
                    className="w-full h-full block cursor-pointer"
                    aria-label={`Open playlist ${pl.name}`}
                  >
                    {distinct.length >= 4 ? (
                      <div className="w-full h-full grid grid-cols-2 grid-rows-2">
                        {distinct.map((src, i) => (
                          <img
                            key={`${src}-${i}`}
                            src={src}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ))}
                      </div>
                    ) : single ? (
                      <CoverArt
                        src={single}
                        alt={pl.name}
                        className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                        roundedClass="rounded-none"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#FA243C]/85 to-[#781221] flex items-center justify-center text-white">
                        <ListMusic className="w-10 h-10 opacity-90" />
                      </div>
                    )}
                  </button>

                  {pl.id !== 'senpai-favorites' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePlaylist(pl.id);
                      }}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white hover:bg-[#FA243C] opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                      title="Delete playlist"
                      aria-label={`Delete playlist ${pl.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenPlaylist(pl.id)}
                  className="block w-full text-left cursor-pointer"
                >
                  <p className="text-[13px] font-medium text-slate-900 dark:text-white truncate">
                    {pl.name}
                  </p>
                  <p className="text-[12px] text-slate-500 dark:text-neutral-400 truncate">
                    {pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'}
                  </p>
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={onCreatePlaylist}
            className="group text-left space-y-2 cursor-pointer"
          >
            <div className="aspect-square rounded-[10px] border border-dashed border-slate-300 dark:border-white/20 bg-black/[0.025] dark:bg-white/[0.03] group-hover:border-[#FA243C] flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-neutral-400 group-hover:text-[#FA243C] transition-colors">
              <Plus className="w-8 h-8" />
              <span className="text-xs font-semibold">New Playlist</span>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}

interface AlbumOrPlaylistViewProps {
  mode: 'album' | 'playlist';
  data: AlbumDetail | PlaylistDetail;
  currentVideoId?: string;
  isPlaying: boolean;
  likedIds: Set<string>;
  downloadedIds?: Set<string>;
  onBack: () => void;
  onPlayTrack: (track: TrackItem, queue: TrackItem[]) => void;
  onShufflePlay?: (tracks: TrackItem[]) => void;
  onToggleLike: (track: TrackItem) => void;
  onAddToQueue: (track: TrackItem) => void;
  onOpenPlaylistPicker: (track: TrackItem) => void;
  onDownload: (track: TrackItem) => void;
  onArtistClick: (artistId?: string, artistName?: string) => void;
}

export function AlbumOrPlaylistView({
  mode,
  data,
  currentVideoId,
  isPlaying,
  likedIds,
  downloadedIds,
  onBack,
  onPlayTrack,
  onShufflePlay,
  onToggleLike,
  onAddToQueue,
  onOpenPlaylistPicker,
  onDownload,
  onArtistClick,
}: AlbumOrPlaylistViewProps) {
  const subtitle =
    mode === 'album' ? (data as AlbumDetail).artistText : (data as PlaylistDetail).author;
  const metaParts = [
    mode === 'album' ? (data as AlbumDetail).year : undefined,
    data.trackCount || `${data.tracks.length} tracks`,
  ].filter(Boolean);

  return (
    <div className="space-y-6 pb-8">
      <CollectionHeader
        badge={mode === 'album' ? 'Album' : 'Playlist'}
        title={data.title}
        subtitle={subtitle}
        meta={metaParts.join(' · ')}
        thumbnail={data.thumbnail}
        onBack={onBack}
        onPlayAll={data.tracks.length > 0 ? () => onPlayTrack(data.tracks[0], data.tracks) : undefined}
        onShufflePlay={
          data.tracks.length > 1 && onShufflePlay ? () => onShufflePlay(data.tracks) : undefined
        }
      />

      {data.tracks.length === 0 ? (
        <div className="rounded-xl p-10 text-center bg-black/[0.03] dark:bg-white/[0.03]">
          <p className="text-sm font-medium text-slate-700 dark:text-neutral-300">
            No playable tracks found in this collection.
          </p>
        </div>
      ) : (
        <div className="space-y-0.5">
          {data.tracks.map((track, idx) => (
            <TrackRow
              key={`${track.videoId}-${idx}`}
              track={track}
              index={idx}
              isCurrent={currentVideoId === track.videoId}
              isPlaying={isPlaying}
              isLiked={likedIds.has(track.videoId)}
              isDownloaded={downloadedIds?.has(track.videoId)}
              onPlay={(t) => onPlayTrack(t, data.tracks)}
              onToggleLike={onToggleLike}
              onAddToQueue={onAddToQueue}
              onOpenPlaylistPicker={onOpenPlaylistPicker}
              onDownload={onDownload}
              onArtistClick={onArtistClick}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface ArtistViewProps {
  artist: ArtistDetail;
  currentVideoId?: string;
  isPlaying: boolean;
  likedIds: Set<string>;
  downloadedIds?: Set<string>;
  onBack: () => void;
  onPlayTrack: (track: TrackItem, queue: TrackItem[]) => void;
  onShufflePlay?: (tracks: TrackItem[]) => void;
  onToggleLike: (track: TrackItem) => void;
  onAddToQueue: (track: TrackItem) => void;
  onOpenPlaylistPicker: (track: TrackItem) => void;
  onDownload: (track: TrackItem) => void;
  onCardClick: (card: BrowseCardItem) => void;
}

export function ArtistView({
  artist,
  currentVideoId,
  isPlaying,
  likedIds,
  downloadedIds,
  onBack,
  onPlayTrack,
  onShufflePlay,
  onToggleLike,
  onAddToQueue,
  onOpenPlaylistPicker,
  onDownload,
  onCardClick,
}: ArtistViewProps) {
  return (
    <div className="space-y-8 pb-8">
      <CollectionHeader
        badge="Artist"
        title={artist.name}
        subtitle={artist.subscribers}
        meta={artist.description ? artist.description.slice(0, 140) : undefined}
        thumbnail={artist.thumbnail}
        roundArt
        onBack={onBack}
        onPlayAll={
          artist.topSongs.length > 0
            ? () => onPlayTrack(artist.topSongs[0], artist.topSongs)
            : undefined
        }
        onShufflePlay={
          artist.topSongs.length > 1 && onShufflePlay
            ? () => onShufflePlay(artist.topSongs)
            : undefined
        }
      />

      {artist.topSongs.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[19px] font-bold text-slate-900 dark:text-white tracking-tight">
            Top Songs
          </h2>
          <div className="space-y-0.5">
            {artist.topSongs.map((track, idx) => (
              <TrackRow
                key={`${track.videoId}-${idx}`}
                track={track}
                index={idx}
                isCurrent={currentVideoId === track.videoId}
                isPlaying={isPlaying}
                isLiked={likedIds.has(track.videoId)}
                isDownloaded={downloadedIds?.has(track.videoId)}
                onPlay={(t) => onPlayTrack(t, artist.topSongs)}
                onToggleLike={onToggleLike}
                onAddToQueue={onAddToQueue}
                onOpenPlaylistPicker={onOpenPlaylistPicker}
                onDownload={onDownload}
              />
            ))}
          </div>
        </section>
      )}

      {(artist.albums.length > 0 || artist.singles.length > 0) && (
        <section className="space-y-4">
          <h2 className="text-[19px] font-bold text-slate-900 dark:text-white tracking-tight">
            Albums &amp; Singles
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {[...artist.albums, ...artist.singles].slice(0, 10).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onCardClick(item)}
                className="group text-left cursor-pointer"
              >
                <CoverArt
                  src={item.thumbnail}
                  alt={item.title}
                  className="w-full aspect-square mb-2 shadow-sm ring-1 ring-inset ring-black/10 dark:ring-white/[0.08]"
                />
                <h3 className="text-[13px] font-medium text-slate-900 dark:text-white truncate">
                  {item.title}
                </h3>
                <p className="text-[12px] text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                  {item.subtitle || 'Release'}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

interface LibraryViewProps {
  mode: 'liked' | 'history' | 'user-playlist';
  tracks: TrackItem[];
  playlist?: UserPlaylist;
  region?: string;
  suggestedTracks?: TrackItem[];
  currentVideoId?: string;
  isPlaying: boolean;
  likedIds: Set<string>;
  downloadedIds?: Set<string>;
  onPlayTrack: (track: TrackItem, queue: TrackItem[]) => void;
  onShufflePlay?: (tracks: TrackItem[]) => void;
  onToggleLike: (track: TrackItem) => void;
  onAddToQueue: (track: TrackItem) => void;
  onOpenPlaylistPicker: (track: TrackItem) => void;
  onDownload: (track: TrackItem) => void;
  onDeletePlaylist?: (id: string) => void;
  onAddTrackToPlaylist?: (playlistId: string, track: TrackItem) => void;
  onRemoveFromPlaylist?: (playlistId: string, videoId: string) => void;
  onArtistClick: (artistId?: string, artistName?: string) => void;
}

export function LibraryView({
  mode,
  tracks,
  playlist,
  region = 'IN',
  suggestedTracks = [],
  currentVideoId,
  isPlaying,
  likedIds,
  downloadedIds,
  onPlayTrack,
  onShufflePlay,
  onToggleLike,
  onAddToQueue,
  onOpenPlaylistPicker,
  onDownload,
  onDeletePlaylist,
  onAddTrackToPlaylist,
  onRemoveFromPlaylist,
  onArtistClick,
}: LibraryViewProps) {
  const [showAddSongs, setShowAddSongs] = useState(mode === 'user-playlist' && tracks.length === 0);
  const [finderQuery, setFinderQuery] = useState('');
  const [finderLoading, setFinderLoading] = useState(false);
  const [finderResults, setFinderResults] = useState<TrackItem[]>([]);

  useEffect(() => {
    setShowAddSongs(mode === 'user-playlist' && tracks.length === 0);
    setFinderQuery('');
    setFinderResults([]);
  }, [mode, playlist?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (mode !== 'user-playlist') return;
    const clean = finderQuery.trim();
    if (!clean) {
      setFinderResults([]);
      setFinderLoading(false);
      return;
    }

    let cancelled = false;
    setFinderLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/music/search?q=${encodeURIComponent(clean)}&filter=song&region=${encodeURIComponent(region)}`
        );
        if (!res.ok) throw new Error('Search failed');
        const data = (await res.json()) as SearchResponse;
        if (!cancelled) {
          setFinderResults(Array.isArray(data?.songs) ? data.songs.slice(0, 15) : []);
        }
      } catch {
        if (!cancelled) setFinderResults([]);
      } finally {
        if (!cancelled) setFinderLoading(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [finderQuery, mode, region]);

  const title =
    mode === 'liked' ? 'Liked Songs' : mode === 'history' ? 'Recently Played' : playlist?.name || 'Playlist';
  const subtitle =
    mode === 'liked'
      ? 'Personal Favorites'
      : mode === 'history'
        ? 'Playback History'
        : playlist?.description || 'RonzaiMusic Playlist';

  const collageThumbnails = useMemo(() => {
    const distinct: string[] = [];
    for (const t of tracks) {
      if (t.thumbnail && !distinct.includes(t.thumbnail)) {
        distinct.push(t.thumbnail);
        if (distinct.length >= 4) break;
      }
    }
    return distinct;
  }, [tracks]);

  const playlistTrackIds = useMemo(() => new Set(tracks.map((t) => t.videoId)), [tracks]);

  const displayedRecommendations = useMemo(() => {
    if (finderQuery.trim()) return finderResults;
    const filtered = suggestedTracks.filter((t) => !playlistTrackIds.has(t.videoId));
    return (filtered.length > 0 ? filtered : suggestedTracks).slice(0, 12);
  }, [finderQuery, finderResults, playlistTrackIds, suggestedTracks]);

  return (
    <div className="space-y-6 pb-8">
      <CollectionHeader
        badge={mode === 'liked' ? 'Collection' : mode === 'history' ? 'History' : 'Playlist'}
        title={title}
        subtitle={subtitle}
        meta={`${tracks.length} ${tracks.length === 1 ? 'song' : 'songs'}`}
        thumbnail={
          mode === 'user-playlist' ? playlist?.cover || tracks[0]?.thumbnail : tracks[0]?.thumbnail
        }
        collageThumbnails={mode === 'user-playlist' ? collageThumbnails : undefined}
        iconFallback={mode === 'liked' ? 'liked' : mode === 'history' ? 'history' : 'playlist'}
        onPlayAll={tracks.length > 0 ? () => onPlayTrack(tracks[0], tracks) : undefined}
        onShufflePlay={
          tracks.length > 1 && onShufflePlay ? () => onShufflePlay(tracks) : undefined
        }
        extraActions={
          mode === 'user-playlist' && playlist ? (
            <>
              <button
                type="button"
                onClick={() => setShowAddSongs((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  showAddSongs
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                    : 'bg-black/[0.06] dark:bg-white/[0.1] text-slate-900 dark:text-white hover:bg-black/10 dark:hover:bg-white/[0.16]'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>{showAddSongs ? 'Hide Finder' : 'Add Songs'}</span>
              </button>

              {onDeletePlaylist && playlist.id !== 'senpai-favorites' && (
                <button
                  type="button"
                  onClick={() => onDeletePlaylist(playlist.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-[10px] bg-black/[0.05] dark:bg-white/[0.08] text-xs font-medium text-slate-600 dark:text-neutral-300 hover:text-[#FA243C] cursor-pointer whitespace-nowrap shrink-0"
                  title="Delete playlist"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              )}
            </>
          ) : undefined
        }
      />

      {tracks.length === 0 ? (
        <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.03] p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {mode === 'user-playlist' ? 'This playlist is empty' : 'No tracks here yet'}
          </p>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            {mode === 'user-playlist'
              ? 'Search songs below or tap + on any track anywhere in RonzaiMusic.'
              : 'Tap the heart or + icon on any track to save it here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-0.5">
          {tracks.map((track, idx) => (
            <div key={`${track.videoId}-${idx}`} className="flex items-center gap-1">
              <div className="flex-1 min-w-0">
                <TrackRow
                  track={track}
                  index={idx}
                  isCurrent={currentVideoId === track.videoId}
                  isPlaying={isPlaying}
                  isLiked={likedIds.has(track.videoId)}
                  isDownloaded={downloadedIds?.has(track.videoId)}
                  onPlay={(t) => onPlayTrack(t, tracks)}
                  onToggleLike={onToggleLike}
                  onAddToQueue={onAddToQueue}
                  onOpenPlaylistPicker={onOpenPlaylistPicker}
                  onDownload={onDownload}
                  onArtistClick={onArtistClick}
                />
              </div>
              {mode === 'user-playlist' && playlist && onRemoveFromPlaylist && (
                <button
                  type="button"
                  onClick={() => onRemoveFromPlaylist(playlist.id, track.videoId)}
                  className="p-2 text-slate-400 hover:text-[#FA243C] cursor-pointer shrink-0"
                  title="Remove from playlist"
                  aria-label={`Remove ${track.title} from playlist`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Spotify-style Inline "Add songs to this playlist" Builder */}
      {mode === 'user-playlist' && playlist && showAddSongs && onAddTrackToPlaylist && (
        <section className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-black/[0.02] dark:bg-[#212124] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                Add songs to {playlist.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                Search any song or add directly from your recommendations
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddSongs(false)}
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              aria-label="Close song finder"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="relative max-w-lg">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={finderQuery}
              onChange={(e) => setFinderQuery(e.target.value)}
              placeholder="Search for songs or artists..."
              className="w-full h-10 pl-10 pr-9 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-[#18181A] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FA243C]"
            />
            {finderQuery && (
              <button
                type="button"
                onClick={() => setFinderQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {finderLoading ? (
            <div className="flex items-center gap-2 py-6 text-xs text-slate-500 dark:text-neutral-400">
              <Loader2 className="w-4 h-4 animate-spin text-[#FA243C]" />
              <span>Searching songs...</span>
            </div>
          ) : displayedRecommendations.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-neutral-400 py-4">
              {finderQuery.trim()
                ? `No songs matched "${finderQuery}". Try another title or artist.`
                : 'Type a song or artist above to search the full catalog.'}
            </p>
          ) : (
            <div className="space-y-1">
              {!finderQuery.trim() && (
                <p className="text-xs font-medium text-slate-500 dark:text-neutral-400 pb-1">
                  Recommended Tracks
                </p>
              )}
              {displayedRecommendations.map((item) => {
                const isAdded = playlistTrackIds.has(item.videoId);
                return (
                  <div
                    key={item.videoId}
                    className="group flex items-center justify-between gap-3 px-2.5 py-2 rounded-[10px] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onPlayTrack(item, displayedRecommendations)}
                        className="relative w-10 h-10 shrink-0 rounded-[8px] overflow-hidden shadow-sm cursor-pointer"
                        aria-label={`Preview ${item.title}`}
                      >
                        <CoverArt src={item.thumbnail} alt={item.title} className="w-full h-full" />
                        <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <Play className="w-3.5 h-3.5 text-white fill-current ml-0.5" />
                        </div>
                      </button>

                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-medium text-slate-900 dark:text-white truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                          {item.artistText}
                        </p>
                      </div>
                    </div>

                    <span className="hidden sm:inline font-mono-tabular text-xs text-slate-400 shrink-0">
                      {item.durationText}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        if (isAdded && onRemoveFromPlaylist) {
                          onRemoveFromPlaylist(playlist.id, item.videoId);
                        } else {
                          onAddTrackToPlaylist(playlist.id, item);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                        isAdded
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-[#FA243C]/15 hover:text-[#FA243C]'
                          : 'border border-slate-300 dark:border-white/20 text-slate-800 dark:text-white hover:border-[#FA243C] hover:bg-[#FA243C] hover:text-white'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

interface DownloadsViewProps {
  items: DownloadedTrackMeta[];
  currentVideoId?: string;
  activeLocalFormat?: DownloadFormat | null;
  isPlaying: boolean;
  onPlayOffline: (item: DownloadedTrackMeta, allItems: DownloadedTrackMeta[]) => void;
  onSaveToDisk: (item: DownloadedTrackMeta) => void;
  onDeleteOffline: (id: string) => void;
  onArtistClick: (artistId?: string, artistName?: string) => void;
}

const FORMAT_FILTERS: { id: 'all' | DownloadFormat; label: string }[] = [
  { id: 'all', label: 'All Formats' },
  { id: 'flac', label: 'FLAC Lossless' },
  { id: 'm4a', label: 'M4A' },
  { id: 'mp3', label: 'MP3' },
  { id: 'mp4', label: 'MP4 Video' },
];

export function DownloadsView({
  items,
  currentVideoId,
  activeLocalFormat,
  isPlaying,
  onPlayOffline,
  onSaveToDisk,
  onDeleteOffline,
  onArtistClick,
}: DownloadsViewProps) {
  const [formatFilter, setFormatFilter] = useState<'all' | DownloadFormat>('all');

  const filtered = useMemo(
    () => (formatFilter === 'all' ? items : items.filter((item) => item.format === formatFilter)),
    [formatFilter, items]
  );

  const totalBytes = useMemo(
    () => items.reduce((acc, item) => acc + (item.sizeBytes || 0), 0),
    [items]
  );

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-black/[0.07] dark:border-white/[0.08]">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <HardDriveDownload className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Downloads
            </h1>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
              Offline FLAC, M4A, MP3 &amp; MP4 library · {items.length} files · {formatBytes(totalBytes)}
            </p>
          </div>
        </div>

        {filtered.length > 0 && (
          <button
            type="button"
            onClick={() => onPlayOffline(filtered[0], filtered)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-[#FA243C] hover:opacity-90 text-white text-xs font-semibold cursor-pointer self-start sm:self-auto"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Play Offline</span>
          </button>
        )}
      </div>

      {items.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {FORMAT_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFormatFilter(f.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                formatFilter === f.id
                  ? 'bg-[#FA243C] text-white'
                  : 'bg-black/[0.05] dark:bg-white/[0.08] text-slate-700 dark:text-neutral-200 hover:bg-black/10 dark:hover:bg-white/[0.14]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.03] p-12 text-center space-y-2">
          <HardDriveDownload className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {items.length === 0 ? 'No downloaded tracks yet' : `No ${formatFilter.toUpperCase()} downloads`}
          </p>
          <p className="text-xs text-slate-500 dark:text-neutral-400 max-w-md mx-auto">
            Tap Download on any verified song to save it in Lossless FLAC, M4A, MP3, or MP4 for offline playback inside RonzaiMusic.
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          {filtered.map((item, idx) => {
            const isCurrent =
              currentVideoId === item.videoId &&
              (!activeLocalFormat || activeLocalFormat === item.format);
            const firstArtist = item.track.artists?.[0];
            return (
              <div
                key={item.id}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-[10px] transition-colors ${
                  isCurrent
                    ? 'bg-[#FA243C]/10 dark:bg-white/[0.09]'
                    : 'odd:bg-black/[0.018] dark:odd:bg-white/[0.022] hover:bg-black/[0.05] dark:hover:bg-white/[0.07]'
                }`}
              >
                <span className="font-mono-tabular text-xs text-slate-400 w-5 text-center shrink-0">
                  {idx + 1}
                </span>

                <button
                  type="button"
                  onClick={() => onPlayOffline(item, filtered)}
                  className="relative w-11 h-11 shrink-0 rounded-[8px] overflow-hidden shadow-sm cursor-pointer"
                  aria-label={`Play ${item.track.title}`}
                >
                  <CoverArt src={item.track.thumbnail} alt={item.track.title} className="w-full h-full" />
                  <div
                    className={`absolute inset-0 bg-black/50 flex items-center justify-center transition-opacity ${
                      isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    {isCurrent && isPlaying ? (
                      <Pause className="w-4 h-4 text-white fill-current" />
                    ) : (
                      <Play className="w-4 h-4 text-white fill-current ml-0.5" />
                    )}
                  </div>
                </button>

                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onPlayOffline(item, filtered)}
                    className={`block w-full text-left text-[13.5px] font-medium truncate cursor-pointer ${
                      isCurrent ? 'text-[#FA243C] font-semibold' : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {item.track.title}
                  </button>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                    {firstArtist?.id ? (
                      <button
                        type="button"
                        onClick={() => onArtistClick(firstArtist.id, firstArtist.name)}
                        className="hover:underline truncate cursor-pointer"
                      >
                        {item.track.artistText}
                      </button>
                    ) : (
                      <span className="truncate">{item.track.artistText}</span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular font-semibold text-emerald-600 dark:text-emerald-400 uppercase shrink-0">
                      {item.format}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular shrink-0">{formatBytes(item.sizeBytes)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSaveToDisk(item)}
                    className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-full text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
                    title={`Save ${item.format.toUpperCase()} copy to device`}
                    aria-label={`Save ${item.filename}`}
                  >
                    <Download className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteOffline(item.id)}
                    className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-full text-slate-400 hover:text-[#FA243C] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
                    title="Delete offline copy"
                    aria-label={`Delete ${item.filename}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface CreditsSettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
}

const REGIONS = [
  { code: 'IN', label: 'India' },
  { code: 'US', label: 'United States' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'JP', label: 'Japan' },
  { code: 'KR', label: 'South Korea' },
  { code: 'DE', label: 'Germany' },
  { code: 'BR', label: 'Brazil' },
];

export function CreditsSettingsView({ settings, onUpdateSettings }: CreditsSettingsViewProps) {
  return (
    <div className="max-w-3xl space-y-8 pb-10">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          Credits &amp; Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-neutral-400 mt-1">
          Configure region charts, playback engine, and application preferences.
        </p>
      </div>

      {/* Creator Credit Card (Zero AI Images, Exclusive Credit to Senpai Ronzai) */}
      <section className="rounded-xl bg-black/[0.025] dark:bg-[#212124] border border-black/[0.07] dark:border-white/[0.08] p-6 space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-[#FA243C] text-white font-bold text-lg flex items-center justify-center shrink-0 tracking-tight">
            SR
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Senpai Ronzai (Piyush Singh)
            </h2>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
              Creator &amp; Owner · RonzaiMusic
            </p>
          </div>
        </div>
        <p className="text-sm text-slate-600 dark:text-neutral-300 leading-relaxed">
          RonzaiMusic is inspired by SimpMusic and powered by YouTube Music core discovery, full-length playback, yt-dlp offline downloads in Lossless FLAC, M4A, MP3, and MP4, SponsorBlock segment skipping, and real-time synced lyrics via LRCLIB and YouTube Music.
        </p>
      </section>

      <section className="rounded-xl bg-black/[0.025] dark:bg-[#212124] border border-black/[0.07] dark:border-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.07]">
        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {settings.theme === 'dark' ? (
              <Moon className="w-5 h-5 text-neutral-400" />
            ) : (
              <Sun className="w-5 h-5 text-amber-500" />
            )}
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Appearance</p>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Switch between Dark and Light mode
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                ...settings,
                theme: settings.theme === 'dark' ? 'light' : 'dark',
              })
            }
            className="px-4 py-2 rounded-lg bg-black/[0.06] dark:bg-white/[0.1] text-xs font-semibold text-slate-900 dark:text-white hover:bg-black/10 dark:hover:bg-white/[0.16] cursor-pointer"
          >
            {settings.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-neutral-400" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Music Region</p>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Controls home charts, playlists, and top releases
              </p>
            </div>
          </div>
          <select
            value={settings.region}
            onChange={(e) => onUpdateSettings({ ...settings, region: e.target.value })}
            className="px-3.5 py-2 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-[#18181A] text-xs font-medium text-slate-900 dark:text-white cursor-pointer"
          >
            {REGIONS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label} ({r.code})
              </option>
            ))}
          </select>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-neutral-400" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                SponsorBlock Music Skip
              </p>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Automatically skip non-music intros, outros, and talking segments
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, sponsorBlock: !settings.sponsorBlock })}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              settings.sponsorBlock
                ? 'bg-[#FA243C] text-white'
                : 'bg-black/[0.06] dark:bg-white/[0.1] text-slate-600 dark:text-neutral-300'
            }`}
          >
            {settings.sponsorBlock ? 'Enabled' : 'Disabled'}
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Continuous Up Next Radio
            </p>
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              Automatically queue related songs when a single track ends
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, autoRadio: !settings.autoRadio })}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              settings.autoRadio
                ? 'bg-[#FA243C] text-white'
                : 'bg-black/[0.06] dark:bg-white/[0.1] text-slate-600 dark:text-neutral-300'
            }`}
          >
            {settings.autoRadio ? 'Enabled' : 'Disabled'}
          </button>
        </div>
      </section>
    </div>
  );
}
