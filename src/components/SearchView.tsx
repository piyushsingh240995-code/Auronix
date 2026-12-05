import { Play, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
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
  { title: 'Bollywood & Hindi', query: 'Hindi Bollywood Hits', gradient: 'from-rose-600 to-orange-500' },
  { title: 'Global Pop', query: 'Global Pop Top Hits', gradient: 'from-indigo-600 to-sky-500' },
  { title: 'Punjabi Beats', query: 'Punjabi Top Hits', gradient: 'from-amber-600 to-rose-600' },
  { title: 'Hip-Hop & Rap', query: 'Hip Hop Rap Hits', gradient: 'from-zinc-700 to-neutral-900' },
  { title: 'Lo-Fi & Focus', query: 'Lofi Study Chill Beats', gradient: 'from-teal-700 to-emerald-500' },
  { title: 'J-Pop & Anime', query: 'YOASOBI J-Pop Anime Hits', gradient: 'from-fuchsia-600 to-pink-500' },
  { title: 'K-Pop Charts', query: 'K-Pop Top Hits', gradient: 'from-violet-600 to-purple-500' },
  { title: 'Acoustic Soul', query: 'Acoustic Unplugged Songs', gradient: 'from-amber-700 to-yellow-600' },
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

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          {initialQuery ? `Results for "${initialQuery}"` : 'Browse & Search'}
        </h1>
      </div>

      {initialQuery && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => handleFilterChange(f.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === f.id
                  ? 'bg-[#FA243C] text-white'
                  : 'bg-black/[0.05] dark:bg-white/[0.08] text-slate-700 dark:text-neutral-200 hover:bg-black/10 dark:hover:bg-white/[0.14]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* Browse Categories & Recent Searches when no active query */}
      {!initialQuery && !loading && (
        <div className="space-y-8">
          {searchHistory.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recent Searches</h2>
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="text-xs font-medium text-[#FA243C] hover:opacity-80 cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {searchHistory.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => onTriggerSearch(item)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/10 dark:hover:bg-white/[0.14] text-xs font-medium text-slate-800 dark:text-neutral-200 cursor-pointer"
                  >
                    <Search className="w-3 h-3 opacity-60" />
                    <span>{item}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Browse Categories</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {BROWSE_CATEGORIES.map((cat) => (
                <button
                  key={cat.title}
                  type="button"
                  onClick={() => onTriggerSearch(cat.query)}
                  className={`relative overflow-hidden rounded-2xl h-28 p-4 flex items-end text-left bg-gradient-to-br ${cat.gradient} shadow-md hover:scale-[1.02] transition-transform cursor-pointer`}
                >
                  <span className="text-base font-bold text-white tracking-tight">
                    {cat.title}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {loading && (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-14 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] animate-pulse"
            />
          ))}
        </div>
      )}

      {error && !loading && <p className="text-sm text-[#FA243C]">{error}</p>}

      {!loading && results && (
        <div className="space-y-9">
          {allTracks.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {filter === 'video' ? 'Music Videos' : 'Songs'}
                </h2>
                <button
                  type="button"
                  onClick={() => onPlayTrack(allTracks[0], allTracks)}
                  className="text-xs font-semibold text-[#FA243C] cursor-pointer"
                >
                  Play all
                </button>
              </div>
              <div className="space-y-0.5">
                {allTracks.map((track, idx) => (
                  <TrackRow
                    key={`${track.videoId}-${idx}`}
                    track={track}
                    index={idx}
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

          {results.artists.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Artists</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                {results.artists.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCardClick(item)}
                    className="group text-center rounded-2xl hover:bg-black/[0.04] dark:hover:bg-white/[0.05] p-3 transition-colors cursor-pointer"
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
                  </button>
                ))}
              </div>
            </section>
          )}

          {(results.albums.length > 0 || results.playlists.length > 0) && (
            <section className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                Albums &amp; Playlists
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                {[...results.albums, ...results.playlists].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCardClick(item)}
                    className="group text-left rounded-2xl hover:bg-black/[0.04] dark:hover:bg-white/[0.05] p-2.5 transition-colors cursor-pointer"
                  >
                    <div className="relative aspect-square rounded-xl overflow-hidden mb-2.5 shadow-md shadow-black/15 dark:shadow-black/40">
                      <CoverArt
                        src={item.thumbnail}
                        alt={item.title}
                        className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="absolute right-2 bottom-2 w-9 h-9 rounded-full bg-[#FA243C] text-white flex items-center justify-center shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </div>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                      {item.subtitle || item.kind}
                    </p>
                  </button>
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
