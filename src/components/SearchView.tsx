import { Play, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { APPLE_EASE, SNAPPY_SPRING } from '../utils/motionPresets';
import type { BrowseCardItem, SearchResponse, TrackItem } from '../types/music';
import { CoverArt } from './CoverArt';
import { TrackRow } from './TrackRow';

type SearchFilter = 'all' | 'song' | 'video' | 'album' | 'artist' | 'playlist';

interface SearchViewProps {
  initialQuery?: string;
  region: string;
  searchHistory: string[];
  currentVideoId?: string;
  isPlaying: boolean;
  likedIds: Set<string>;
  downloadedIds?: Set<string>;
  onSearchRecorded: (query: string) => void;
  onTriggerSearch: (query: string) => void;
  onClearHistory: () => void;
  onPlayTrack: (track: TrackItem, contextQueue?: TrackItem[]) => void;
  onToggleLike: (track: TrackItem) => void;
  onAddToQueue: (track: TrackItem) => void;
  onOpenPlaylistPicker: (track: TrackItem) => void;
  onDownload: (track: TrackItem) => void;
  onCardClick: (card: BrowseCardItem) => void;
  onArtistClick: (artistId?: string, artistName?: string) => void;
}

const FILTERS: { id: SearchFilter; label: string }[] = [
  { id: 'all', label: 'Top Results' },
  { id: 'song', label: 'Songs' },
  { id: 'video', label: 'Music Videos' },
  { id: 'album', label: 'Albums' },
  { id: 'artist', label: 'Artists' },
  { id: 'playlist', label: 'Playlists' },
];

const BROWSE_CATEGORIES = [
  {
    title: 'Bollywood & Hindi',
    sub: 'Cinema Hits & Romantic',
    query: 'Hindi Bollywood Hits',
    gradient: 'from-rose-600 via-red-600 to-orange-500',
  },
  {
    title: 'Global Pop',
    sub: 'Chart Leaders Worldwide',
    query: 'Global Pop Top Hits',
    gradient: 'from-indigo-600 via-blue-600 to-sky-500',
  },
  {
    title: 'Punjabi Beats',
    sub: 'High-Energy Bhangra & Trap',
    query: 'Punjabi Top Hits',
    gradient: 'from-amber-500 via-orange-600 to-rose-600',
  },
  {
    title: 'Hip-Hop & Rap',
    sub: 'Heavy 808s & Street Flow',
    query: 'Hip Hop Rap Hits',
    gradient: 'from-zinc-700 via-neutral-800 to-neutral-950',
  },
  {
    title: 'Lo-Fi & Focus',
    sub: 'Ambient Beats & Chill',
    query: 'Lofi Study Chill Beats',
    gradient: 'from-teal-700 via-emerald-600 to-cyan-600',
  },
  {
    title: 'J-Pop & Anime',
    sub: 'Tokyo Soundtracks & OP',
    query: 'YOASOBI J-Pop Anime Hits',
    gradient: 'from-fuchsia-600 via-pink-600 to-rose-500',
  },
  {
    title: 'K-Pop Charts',
    sub: 'Seoul Spotlight & Dance',
    query: 'K-Pop Top Hits',
    gradient: 'from-violet-600 via-purple-600 to-indigo-600',
  },
  {
    title: 'Acoustic Soul',
    sub: 'Unplugged & Intimate',
    query: 'Acoustic Unplugged Songs',
    gradient: 'from-amber-700 via-yellow-600 to-orange-600',
  },
];

export function SearchView({
  initialQuery = '',
  region,
  searchHistory,
  currentVideoId,
  isPlaying,
  likedIds,
  downloadedIds,
  onSearchRecorded,
  onTriggerSearch,
  onClearHistory,
  onPlayTrack,
  onToggleLike,
  onAddToQueue,
  onOpenPlaylistPicker,
  onDownload,
  onCardClick,
  onArtistClick,
}: SearchViewProps) {
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async (targetQuery: string, targetFilter: SearchFilter = filter) => {
    const clean = targetQuery.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    onSearchRecorded(clean);
    try {
      const res = await fetch(
        `/api/music/search?q=${encodeURIComponent(clean)}&filter=${targetFilter}&region=${encodeURIComponent(region)}`
      );
      if (!res.ok) throw new Error('Search failed');
      const data = (await res.json()) as SearchResponse;
      setResults(data);
    } catch {
      setError('Could not complete search. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      runSearch(initialQuery, 'all');
    } else {
      setResults(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handleFilterChange = (nextFilter: SearchFilter) => {
    setFilter(nextFilter);
    if (initialQuery.trim()) {
      runSearch(initialQuery, nextFilter);
    }
  };

  const allTracks = [...(results?.songs || []), ...(results?.videos || [])];
  const topArtist = results?.artists?.[0];
  const topTrack = allTracks[0];
  const showSplitHero = Boolean(filter === 'all' && (topArtist || topTrack) && allTracks.length > 0);

  return (
    <div className="space-y-8 pb-12">
      <div className="border-b border-black/[0.06] dark:border-white/[0.07] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-neutral-400 mb-1">
            {initialQuery ? 'Catalog Search' : 'Curated Genres'}
          </p>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            {initialQuery ? `Results for "${initialQuery}"` : 'Browse'}
          </h1>
        </div>

        {initialQuery && (
          <div className="glass-card inline-flex items-center gap-1 p-1 rounded-xl overflow-x-auto no-scrollbar max-w-full">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleFilterChange(f.id)}
                  className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="search-filter-active"
                      transition={SNAPPY_SPRING}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-white/[0.18] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{f.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Browse Categories & Recent Searches when no active query */}
      {!initialQuery && !loading && (
        <div className="space-y-10">
          {searchHistory.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                  Recent Searches
                </h2>
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="text-xs font-semibold text-[#FA243C] hover:opacity-80 cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {searchHistory.map((item) => (
                  <motion.button
                    key={item}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => onTriggerSearch(item)}
                    className="glass-pill inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-800 dark:text-neutral-200 transition-colors cursor-pointer"
                  >
                    <Search className="w-3 h-3 opacity-60" />
                    <span>{item}</span>
                  </motion.button>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-4">
            <h2 className="text-[21px] font-bold text-slate-900 dark:text-white tracking-tight">
              Browse Categories
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {BROWSE_CATEGORIES.map((cat, idx) => (
                <motion.button
                  key={cat.title}
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: Math.min(idx * 0.035, 0.25), ease: APPLE_EASE }}
                  whileHover={{ y: -4, scale: 1.015 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onTriggerSearch(cat.query)}
                  className={`group relative overflow-hidden rounded-2xl h-32 p-5 flex flex-col justify-between text-left bg-gradient-to-br ${cat.gradient} shadow-[0_12px_30px_rgba(0,0,0,0.16)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.45)] cursor-pointer`}
                >
                  {/* Vector Vinyl Disc Silhouette */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 120 120"
                    className="pointer-events-none absolute -right-5 -bottom-6 w-28 h-28 text-white/15 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110"
                    fill="currentColor"
                  >
                    <circle cx="60" cy="60" r="56" />
                    <circle cx="60" cy="60" r="42" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
                    <circle cx="60" cy="60" r="26" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
                    <circle cx="60" cy="60" r="14" fill="black" fillOpacity="0.25" />
                  </svg>

                  <span className="text-[11px] font-medium text-white/80 relative z-10">
                    {cat.sub}
                  </span>
                  <span className="text-lg font-bold text-white tracking-tight relative z-10">
                    {cat.title}
                  </span>
                </motion.button>
              ))}
            </div>
          </section>
        </div>
      )}

      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-14 rounded-xl liquid-skeleton"
            />
          ))}
        </div>
      )}

      {error && !loading && <p className="text-sm text-[#FA243C]">{error}</p>}

      {!loading && results && (
        <div className="space-y-10">
          {/* Desktop Split: Top Result + Top Songs */}
          {showSplitHero && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-5 flex flex-col space-y-3">
                <h2 className="text-[20px] font-bold text-slate-900 dark:text-white tracking-tight">
                  Top Result
                </h2>
                {topArtist ? (
                  <button
                    type="button"
                    onClick={() => onCardClick(topArtist)}
                    className="glass-card group flex-1 rounded-2xl p-6 flex flex-col justify-between text-left transition-colors cursor-pointer"
                  >
                    <CoverArt
                      src={topArtist.thumbnail}
                      alt={topArtist.title}
                      className="w-24 h-24 shadow-xl"
                      roundedClass="rounded-full"
                    />
                    <div className="mt-5 flex items-end justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-500 dark:text-neutral-400">
                          Artist
                        </p>
                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white truncate mt-0.5">
                          {topArtist.title}
                        </h3>
                        {topArtist.subtitle && (
                          <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-1">
                            {topArtist.subtitle}
                          </p>
                        )}
                      </div>
                      <div className="w-11 h-11 rounded-full bg-[#FA243C] text-white flex items-center justify-center shadow-lg shrink-0 group-hover:scale-105 transition-transform">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </div>
                    </div>
                  </button>
                ) : topTrack ? (
                  <button
                    type="button"
                    onClick={() => onPlayTrack(topTrack, allTracks)}
                    className="glass-card group flex-1 rounded-2xl p-6 flex flex-col justify-between text-left transition-colors cursor-pointer"
                  >
                    <CoverArt
                      src={topTrack.thumbnail}
                      alt={topTrack.title}
                      className="w-24 h-24 shadow-xl"
                      roundedClass="rounded-xl"
                    />
                    <div className="mt-5 flex items-end justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-500 dark:text-neutral-400">
                          Top Song
                        </p>
                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white truncate mt-0.5">
                          {topTrack.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-1">
                          {topTrack.artistText}
                        </p>
                      </div>
                      <div className="w-11 h-11 rounded-full bg-[#FA243C] text-white flex items-center justify-center shadow-lg shrink-0 group-hover:scale-105 transition-transform">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </div>
                    </div>
                  </button>
                ) : null}
              </div>

              <div className="lg:col-span-7 flex flex-col space-y-3">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-[20px] font-bold text-slate-900 dark:text-white tracking-tight">
                    Songs
                  </h2>
                  <button
                    type="button"
                    onClick={() => onPlayTrack(allTracks[0], allTracks)}
                    className="text-xs font-semibold text-[#FA243C] hover:opacity-80 cursor-pointer"
                  >
                    Play All
                  </button>
                </div>
                <div className="space-y-0.5">
                  {allTracks.slice(0, 5).map((track) => (
                    <TrackRow
                      key={track.videoId}
                      track={track}
                      compact
                      isCurrent={currentVideoId === track.videoId}
                      isPlaying={isPlaying}
                      isLiked={likedIds.has(track.videoId)}
                      isDownloaded={downloadedIds?.has(track.videoId)}
                      onPlay={(t) => onPlayTrack(t, allTracks)}
                      onToggleLike={onToggleLike}
                      onAddToQueue={onAddToQueue}
                      onOpenPlaylistPicker={onOpenPlaylistPicker}
                      onDownload={onDownload}
                      onArtistClick={onArtistClick}
                    />
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Remaining Songs List */}
          {allTracks.length > (showSplitHero ? 5 : 0) && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between border-b border-black/[0.06] dark:border-white/[0.07] pb-2">
                <h2 className="text-[20px] font-bold text-slate-900 dark:text-white tracking-tight">
                  {filter === 'video' ? 'Music Videos' : showSplitHero ? 'More Songs' : 'Songs'}
                </h2>
                {!showSplitHero && (
                  <button
                    type="button"
                    onClick={() => onPlayTrack(allTracks[0], allTracks)}
                    className="text-xs font-semibold text-[#FA243C] cursor-pointer"
                  >
                    Play All
                  </button>
                )}
              </div>
              <div className="space-y-0.5">
                {(showSplitHero ? allTracks.slice(5) : allTracks).map((track, idx) => (
                  <TrackRow
                    key={`${track.videoId}-${idx}`}
                    track={track}
                    index={showSplitHero ? idx + 5 : idx}
                    isCurrent={currentVideoId === track.videoId}
                    isPlaying={isPlaying}
                    isLiked={likedIds.has(track.videoId)}
                    isDownloaded={downloadedIds?.has(track.videoId)}
                    onPlay={(t) => onPlayTrack(t, allTracks)}
                    onToggleLike={onToggleLike}
                    onAddToQueue={onAddToQueue}
                    onOpenPlaylistPicker={onOpenPlaylistPicker}
                    onDownload={onDownload}
                    onArtistClick={onArtistClick}
                  />
                ))}
              </div>
            </section>
          )}

          {results.artists.length > (showSplitHero && topArtist ? 1 : 0) && (
            <section className="space-y-4">
              <h2 className="text-[20px] font-bold text-slate-900 dark:text-white tracking-tight border-b border-black/[0.06] dark:border-white/[0.07] pb-2">
                Artists
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-5">
                {results.artists.map((item) => (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.96 }}
                    transition={SNAPPY_SPRING}
                    onClick={() => onCardClick(item)}
                    className="group text-center rounded-2xl hover:bg-black/[0.03] dark:hover:bg-white/[0.04] p-3 transition-colors cursor-pointer"
                  >
                    <CoverArt
                      src={item.thumbnail}
                      alt={item.title}
                      className="w-28 h-28 mx-auto mb-3 shadow-lg"
                      roundedClass="rounded-full"
                    />
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                      {item.subtitle || 'Artist'}
                    </p>
                  </motion.button>
                ))}
              </div>
            </section>
          )}

          {(results.albums.length > 0 || results.playlists.length > 0) && (
            <section className="space-y-4">
              <h2 className="text-[20px] font-bold text-slate-900 dark:text-white tracking-tight border-b border-black/[0.06] dark:border-white/[0.07] pb-2">
                Albums &amp; Playlists
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-5">
                {[...results.albums, ...results.playlists].map((item) => (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileHover={{ y: -5 }}
                    whileTap={{ scale: 0.96 }}
                    transition={SNAPPY_SPRING}
                    onClick={() => onCardClick(item)}
                    className="group text-left cursor-pointer"
                  >
                    <div className="relative aspect-square rounded-[12px] overflow-hidden mb-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.16)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.5)] ring-1 ring-inset ring-black/10 dark:ring-white/10">
                      <CoverArt
                        src={item.thumbnail}
                        alt={item.title}
                        className="w-full h-full transition-transform duration-500 group-hover:scale-[1.05]"
                      />
                      <div className="absolute right-2.5 bottom-2.5 w-9 h-9 rounded-full bg-white/25 backdrop-blur-xl group-hover:bg-[#FA243C] text-white flex items-center justify-center shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </div>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                      {item.subtitle || item.kind}
                    </p>
                  </motion.button>
                ))}
              </div>
            </section>
          )}

          {allTracks.length === 0 &&
            results.albums.length === 0 &&
            results.artists.length === 0 &&
            results.playlists.length === 0 && (
              <div className="rounded-2xl p-10 text-center bg-black/[0.03] dark:bg-white/[0.03]">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  No matches found for "{results.query}"
                </p>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                  Try a different spelling or switch filter to Top Results.
                </p>
              </div>
            )}
        </div>
      )}
    </div>
  );
}
