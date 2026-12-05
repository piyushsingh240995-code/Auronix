import {
  ChevronLeft,
  ChevronRight,
  ListMusic,
  Play,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BrowseCardItem,
  HomeSection,
  SearchResponse,
  TrackItem,
  UserPlaylist,
} from '../types/music';
import { CoverArt } from './CoverArt';
import { TrackRow } from './TrackRow';

interface HomeViewProps {
  sections: HomeSection[];
  loading: boolean;
  error: string | null;
  region: string;
  userPlaylists: UserPlaylist[];
  currentVideoId?: string;
  isPlaying: boolean;
  likedIds: Set<string>;
  downloadedIds?: Set<string>;
  onRetry: () => void;
  onCardClick: (card: BrowseCardItem) => void;
  onPlayTrack: (track: TrackItem, contextQueue?: TrackItem[]) => void;
  onToggleLike: (track: TrackItem) => void;
  onAddToQueue: (track: TrackItem) => void;
  onOpenPlaylistPicker: (track: TrackItem) => void;
  onDownload: (track: TrackItem) => void;
  onArtistClick: (artistId?: string, artistName?: string) => void;
  onOpenUserPlaylist: (id: string) => void;
  onOpenNewPlaylist: () => void;
  onOpenLibrary: () => void;
}

const MOOD_TABS = [
  { id: 'all', label: 'Listen Now', query: '' },
  { id: 'hits', label: 'Charts', query: 'Top 50 Hits' },
  { id: 'romance', label: 'Romance', query: 'Romantic Hindi Love Hits' },
  { id: 'chill', label: 'Chill', query: 'Chill Acoustic Lo-Fi' },
  { id: 'workout', label: 'Workout', query: 'Workout Gym Phonk Pop Hits' },
  { id: 'party', label: 'Party', query: 'Dance Party Club Anthems' },
  { id: 'drive', label: 'Late Night', query: 'Midnight Drive R&B Synth' },
];

const HorizontalShelf = memo(function HorizontalShelf({
  title,
  strapline,
  items,
  onCardClick,
}: {
  title: string;
  strapline?: string;
  items: BrowseCardItem[];
  onCardClick: (card: BrowseCardItem) => void;
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const scrollBy = (dir: -1 | 1) => {
    scrollRef.current?.scrollBy({ left: dir * 680, behavior: 'smooth' });
  };

  return (
    <section className="perf-section space-y-4">
      <div className="flex items-end justify-between gap-4 border-b border-black/[0.06] dark:border-white/[0.07] pb-2.5">
        <div>
          {strapline && (
            <p className="text-xs font-medium text-slate-500 dark:text-neutral-400 mb-0.5">
              {strapline}
            </p>
          )}
          <h2 className="text-[21px] font-bold text-slate-900 dark:text-white tracking-tight">
            {title}
          </h2>
        </div>

        <div className="hidden sm:flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            className="w-8 h-8 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.09] flex items-center justify-center text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            aria-label={`Scroll ${title} left`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            className="w-8 h-8 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.09] flex items-center justify-center text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            aria-label={`Scroll ${title} right`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar pb-2 pt-1 snap-x snap-mandatory"
      >
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onCardClick(item)}
            className="group w-38 sm:w-[184px] shrink-0 text-left snap-start cursor-pointer transition-transform duration-150 ease-out active:scale-[0.96] md:hover:-translate-y-1 focus-visible:outline-none"
          >
            <div
              className={`relative aspect-square mb-2.5 overflow-hidden ${
                item.kind === 'artist' ? 'rounded-full' : 'rounded-2xl'
              } shadow-[0_10px_24px_rgba(0,0,0,0.14)] dark:shadow-[0_12px_28px_rgba(0,0,0,0.48)] ring-1 ring-inset ring-black/10 dark:ring-white/10`}
            >
              <CoverArt
                src={item.thumbnail}
                alt={item.title}
                className="w-full h-full transition-transform duration-300 group-hover:scale-[1.04]"
                roundedClass={item.kind === 'artist' ? 'rounded-full' : 'rounded-2xl'}
              />
              <div className="hidden md:flex absolute right-2.5 bottom-2.5 w-9 h-9 rounded-full bg-black/60 group-hover:bg-[#FA243C] text-white items-center justify-center shadow-lg ring-1 ring-white/25 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150">
                <Play className="w-4 h-4 fill-current ml-0.5" />
              </div>
            </div>
            <h3 className="text-[13.5px] font-semibold text-slate-900 dark:text-white truncate leading-snug">
              {item.title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
              {item.subtitle || (item.kind === 'album' ? 'Album' : item.kind === 'playlist' ? 'Playlist' : 'Artist')}
            </p>
          </button>
        ))}
      </div>
    </section>
  );
});

const PlaylistShelfCover = memo(function PlaylistShelfCover({
  playlist,
}: {
  playlist: UserPlaylist;
}) {
  const distinct: string[] = [];
  for (const t of playlist.tracks) {
    if (t.thumbnail && !distinct.includes(t.thumbnail)) {
      distinct.push(t.thumbnail);
      if (distinct.length >= 4) break;
    }
  }

  if (distinct.length >= 4) {
    return (
      <div className="w-full h-full grid grid-cols-2 grid-rows-2">
        {distinct.slice(0, 4).map((src, i) => (
          <img
            key={`${src}-${i}`}
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ))}
      </div>
    );
  }

  const single = playlist.cover || playlist.tracks[0]?.thumbnail;
  if (single) {
    return <CoverArt src={single} alt={playlist.name} className="w-full h-full" roundedClass="rounded-none" />;
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-[#FA243C] via-[#C81931] to-[#650D1A] flex items-center justify-center text-white">
      <ListMusic className="w-10 h-10 opacity-90" />
    </div>
  );
});

export const HomeView = memo(function HomeView({
  sections,
  loading,
  error,
  region,
  userPlaylists,
  currentVideoId,
  isPlaying,
  likedIds,
  downloadedIds,
  onRetry,
  onCardClick,
  onPlayTrack,
  onToggleLike,
  onAddToQueue,
  onOpenPlaylistPicker,
  onDownload,
  onArtistClick,
  onOpenUserPlaylist,
  onOpenNewPlaylist,
  onOpenLibrary,
}: HomeViewProps) {
  const [activeMood, setActiveMood] = useState('all');
  const [moodLoading, setMoodLoading] = useState(false);
  const [moodData, setMoodData] = useState<SearchResponse | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);

  const handleSelectMood = async (tab: (typeof MOOD_TABS)[number]) => {
    setActiveMood(tab.id);
    if (!tab.query) {
      setMoodData(null);
      return;
    }
    setMoodLoading(true);
    try {
      const res = await fetch(
        `/api/music/search?q=${encodeURIComponent(tab.query)}&filter=all&region=${encodeURIComponent(region)}`
      );
      if (res.ok) {
        const data = (await res.json()) as SearchResponse;
        setMoodData(data);
      }
    } catch {
      // Ignore transient error
    } finally {
      setMoodLoading(false);
    }
  };

  const spotlightCards = useMemo(() => {
    const picked: BrowseCardItem[] = [];
    const seen = new Set<string>();
    for (const s of sections) {
      if (s.layout === 'carousel') {
        for (const item of s.items) {
          if (
            item.thumbnail &&
            (item.kind === 'playlist' || item.kind === 'album') &&
            !seen.has(item.id)
          ) {
            seen.add(item.id);
            picked.push(item);
            if (picked.length >= 6) break;
          }
        }
      }
      if (picked.length >= 6) break;
    }
    return picked;
  }, [sections]);

  useEffect(() => {
    if (spotlightCards.length <= 1 || activeMood !== 'all') return;
    const timer = window.setInterval(() => {
      setHeroIndex((idx) => (idx + 1) % Math.min(4, spotlightCards.length));
    }, 9000);
    return () => window.clearInterval(timer);
  }, [activeMood, spotlightCards.length]);

  const activeHero = spotlightCards[heroIndex % Math.max(1, spotlightCards.length)];
  const editorialCards = spotlightCards.slice(0, 3);

  return (
    <div className="space-y-10 pb-12">
      {/* Apple Music Segmented Mood Control Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/[0.06] dark:border-white/[0.07] pb-4">
        <div className="glass-card inline-flex items-center gap-1 p-1 rounded-2xl overflow-x-auto no-scrollbar max-w-full">
          {MOOD_TABS.map((mood) => {
            const isActive = activeMood === mood.id;
            return (
              <button
                key={mood.id}
                type="button"
                onClick={() => handleSelectMood(mood)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {mood.label}
              </button>
            );
          })}
        </div>

        <span className="text-xs font-medium text-slate-500 dark:text-neutral-400 shrink-0 hidden md:inline">
          Catalog · {region}
        </span>
      </div>

      {/* Mood Filtered View */}
      {activeMood !== 'all' && (
        <div className="space-y-9">
          {moodLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-14 rounded-xl liquid-skeleton" />
              ))}
            </div>
          ) : moodData ? (
            <>
              {moodData.songs.length > 0 && (
                <section className="perf-section space-y-4">
                  <div className="flex items-baseline justify-between border-b border-black/[0.06] dark:border-white/[0.07] pb-2.5">
                    <h2 className="text-[21px] font-bold text-slate-900 dark:text-white tracking-tight">
                      {MOOD_TABS.find((m) => m.id === activeMood)?.label} Songs
                    </h2>
                    <button
                      type="button"
                      onClick={() => onPlayTrack(moodData.songs[0], moodData.songs)}
                      className="text-xs font-semibold text-[#FA243C] hover:opacity-80 cursor-pointer whitespace-nowrap"
                    >
                      Play All
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-6 divide-y md:divide-y-0 divide-black/[0.05] dark:divide-white/[0.06]">
                    {moodData.songs.slice(0, 12).map((track) => (
                      <div
                        key={track.videoId}
                        className="border-b border-black/[0.05] dark:border-white/[0.06]"
                      >
                        <TrackRow
                          track={track}
                          compact
                          isCurrent={currentVideoId === track.videoId}
                          isPlaying={isPlaying}
                          isLiked={likedIds.has(track.videoId)}
                          isDownloaded={downloadedIds?.has(track.videoId)}
                          onPlay={(t) => onPlayTrack(t, moodData.songs)}
                          onToggleLike={onToggleLike}
                          onAddToQueue={onAddToQueue}
                          onOpenPlaylistPicker={onOpenPlaylistPicker}
                          onDownload={onDownload}
                          onArtistClick={onArtistClick}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {(moodData.playlists.length > 0 || moodData.albums.length > 0) && (
                <HorizontalShelf
                  title="Featured Collections"
                  items={[...moodData.playlists, ...moodData.albums].slice(0, 12)}
                  onCardClick={onCardClick}
                />
              )}
            </>
          ) : null}
        </div>
      )}

      {/* Flagship Listen Now Editorial Stage */}
      {activeMood === 'all' && (
        <>
          {loading && (
            <div className="space-y-10">
              <div className="h-[290px] sm:h-[330px] rounded-3xl liquid-skeleton" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-56 rounded-2xl liquid-skeleton" />
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="h-14 rounded-xl liquid-skeleton" />
                ))}
              </div>
            </div>
          )}

          {error && !loading && (
            <div className="rounded-2xl bg-[#FA243C]/10 border border-[#FA243C]/20 p-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Unable to load live charts
                </p>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">{error}</p>
              </div>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FA243C] text-white text-xs font-semibold hover:brightness-110 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Editorial Apple Music Listen Now Hero (Fast GPU Scrim, Zero Blur Lag) */}
          {!loading && activeHero && (
            <section className="relative overflow-hidden rounded-3xl bg-[#111218] shadow-[0_20px_55px_rgba(0,0,0,0.28)] dark:shadow-[0_24px_65px_rgba(0,0,0,0.62)] ring-1 ring-inset ring-white/10">
              {activeHero.thumbnail && (
                <img
                  src={activeHero.thumbnail}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-35 scale-105"
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/92 via-black/72 to-black/38" />
              <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#FA243C]/20" />

              <div className="relative z-10 p-6 sm:p-10 min-h-[270px] sm:min-h-[320px] flex flex-col md:flex-row md:items-center justify-between gap-7">
                <div className="space-y-4 max-w-xl">
                  <div key={activeHero.id} className="space-y-2.5 animate-view-enter">
                    <p className="text-xs font-semibold text-[#FA243C] tracking-wide uppercase">
                      {activeHero.kind === 'album' ? 'Featured Album' : 'Featured Spotlight'}
                    </p>
                    <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-[1.07] text-balance">
                      {activeHero.title}
                    </h1>
                    <p className="text-sm sm:text-base text-white/75 line-clamp-2 max-w-lg">
                      {activeHero.subtitle || 'Full-length high-resolution playback with synced lyrics'}
                    </p>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => onCardClick(activeHero)}
                      className="inline-flex items-center gap-2 px-6 min-h-[44px] rounded-full bg-[#FA243C] hover:brightness-110 active:scale-95 transition-transform text-white text-sm font-semibold shadow-lg shadow-[#FA243C]/30 cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Listen Now</span>
                    </button>

                    {spotlightCards.length > 1 && (
                      <div className="flex items-center gap-2">
                        {spotlightCards.slice(0, 4).map((card, i) => {
                          const selected = heroIndex % Math.min(4, spotlightCards.length) === i;
                          return (
                            <button
                              key={card.id}
                              type="button"
                              onClick={() => setHeroIndex(i)}
                              className={`w-10 h-10 rounded-xl overflow-hidden transition-all cursor-pointer ring-2 active:scale-90 ${
                                selected
                                  ? 'ring-white scale-105 opacity-100'
                                  : 'ring-white/25 opacity-55 hover:opacity-90'
                              }`}
                              aria-label={`Spotlight ${card.title}`}
                              title={card.title}
                            >
                              <CoverArt src={card.thumbnail} alt={card.title} className="w-full h-full" roundedClass="rounded-none" />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onCardClick(activeHero)}
                  className="group relative self-center md:self-auto w-44 h-44 sm:w-56 sm:h-56 lg:w-60 lg:h-60 shrink-0 rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.65)] ring-1 ring-white/20 active:scale-95 transition-transform cursor-pointer"
                >
                  <CoverArt
                    src={activeHero.thumbnail}
                    alt={activeHero.title}
                    className="w-full h-full transition-transform duration-300 group-hover:scale-105"
                    roundedClass="rounded-2xl"
                  />
                  <div className="hidden md:flex absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-[#FA243C] text-white flex items-center justify-center shadow-2xl">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </div>
                  </div>
                </button>
              </div>
            </section>
          )}

          {/* Top Picks Editorial Grid */}
          {!loading && editorialCards.length > 0 && (
            <section className="perf-section space-y-4">
              <div className="border-b border-black/[0.06] dark:border-white/[0.07] pb-2.5">
                <p className="text-xs font-medium text-slate-500 dark:text-neutral-400 mb-0.5">
                  Handpicked Releases
                </p>
                <h2 className="text-[21px] font-bold text-slate-900 dark:text-white tracking-tight">
                  Top Picks for You
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {editorialCards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => onCardClick(card)}
                    className="group relative w-full overflow-hidden rounded-2xl aspect-[16/10] bg-neutral-900 text-left cursor-pointer transition-transform duration-150 ease-out active:scale-[0.97] md:hover:-translate-y-1 shadow-[0_12px_28px_rgba(0,0,0,0.16)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.48)] ring-1 ring-inset ring-black/10 dark:ring-white/10"
                  >
                    <CoverArt
                      src={card.thumbnail}
                      alt={card.title}
                      className="w-full h-full transition-transform duration-300 group-hover:scale-105"
                      roundedClass="rounded-none"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/35 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-white/75">
                          {card.kind === 'album' ? 'Featured Album' : 'Curated Playlist'}
                        </p>
                        <h3 className="text-base font-bold text-white truncate mt-0.5 leading-snug">
                          {card.title}
                        </h3>
                        <p className="text-xs text-white/75 truncate mt-0.5">
                          {card.subtitle || 'Listen Now'}
                        </p>
                      </div>
                      <div className="w-9 h-9 rounded-full bg-black/55 group-hover:bg-[#FA243C] text-white flex items-center justify-center shrink-0 transition-colors shadow-lg">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Your Playlists Shelf */}
          <section className="perf-section space-y-4">
            <div className="flex items-end justify-between gap-4 border-b border-black/[0.06] dark:border-white/[0.07] pb-2.5">
              <button
                type="button"
                onClick={onOpenLibrary}
                className="text-left group cursor-pointer"
              >
                <p className="text-xs font-medium text-slate-500 dark:text-neutral-400 mb-0.5">
                  Personal Library
                </p>
                <h2 className="text-[21px] font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-1 group-hover:text-[#FA243C] transition-colors">
                  <span>Your Playlists</span>
                  <ChevronRight className="w-4 h-4 opacity-50" />
                </h2>
              </button>
              <button
                type="button"
                onClick={onOpenNewPlaylist}
                className="glass-pill inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl hover:!bg-[#FA243C] text-slate-800 dark:text-white hover:text-white text-xs font-semibold active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Playlist</span>
              </button>
            </div>

            <div className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar pb-1 pt-1">
              {userPlaylists.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onOpenUserPlaylist(pl.id)}
                  className="group w-38 sm:w-[176px] shrink-0 text-left cursor-pointer transition-transform duration-150 ease-out active:scale-[0.96] md:hover:-translate-y-1"
                >
                  <div className="relative aspect-square mb-2.5 overflow-hidden rounded-2xl shadow-[0_10px_24px_rgba(0,0,0,0.14)] dark:shadow-[0_12px_28px_rgba(0,0,0,0.48)] ring-1 ring-inset ring-black/10 dark:ring-white/10">
                    <PlaylistShelfCover playlist={pl} />
                    <div className="hidden md:flex absolute right-2.5 bottom-2.5 w-9 h-9 rounded-full bg-black/55 group-hover:bg-[#FA243C] text-white items-center justify-center shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </div>
                  </div>
                  <h3 className="text-[13.5px] font-semibold text-slate-900 dark:text-white truncate">
                    {pl.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                    {pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'}
                  </p>
                </button>
              ))}

              <button
                type="button"
                onClick={onOpenNewPlaylist}
                className="group w-38 sm:w-[176px] shrink-0 text-left cursor-pointer active:scale-95 transition-transform"
              >
                <div className="aspect-square mb-2.5 rounded-2xl border border-dashed border-slate-300 dark:border-white/20 bg-black/[0.02] dark:bg-white/[0.03] group-hover:border-[#FA243C] flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-neutral-400 group-hover:text-[#FA243C] transition-colors">
                  <Plus className="w-7 h-7" />
                  <span className="text-xs font-semibold">New Playlist</span>
                </div>
              </button>
            </div>
          </section>

          {!loading &&
            sections.map((section) => {
              if (section.layout === 'list') {
                const tracks: TrackItem[] = section.items
                  .filter((c) => Boolean(c.videoId))
                  .slice(0, 12)
                  .map((c) => ({
                    videoId: c.videoId!,
                    title: c.title,
                    artistText: c.subtitle || 'YouTube Music',
                    artists: c.artists || [],
                    durationText: c.durationText || 'Full',
                    durationSec: c.durationSec || 0,
                    thumbnail: c.thumbnail,
                    isVideo: c.kind === 'video',
                  }));

                return (
                  <section key={section.id} className="perf-section space-y-4">
                    <div className="flex items-end justify-between border-b border-black/[0.06] dark:border-white/[0.07] pb-2.5">
                      <div>
                        {section.strapline && (
                          <p className="text-xs font-medium text-slate-500 dark:text-neutral-400 mb-0.5">
                            {section.strapline}
                          </p>
                        )}
                        <h2 className="text-[21px] font-bold text-slate-900 dark:text-white tracking-tight">
                          {section.title}
                        </h2>
                      </div>
                      {tracks.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onPlayTrack(tracks[0], tracks)}
                          className="text-xs font-semibold text-[#FA243C] hover:opacity-80 cursor-pointer whitespace-nowrap"
                        >
                          Play All
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-6">
                      {tracks.map((track) => (
                        <div
                          key={track.videoId}
                          className="border-b border-black/[0.05] dark:border-white/[0.06]"
                        >
                          <TrackRow
                            track={track}
                            compact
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
                      ))}
                    </div>
                  </section>
                );
              }

              return (
                <HorizontalShelf
                  key={section.id}
                  title={section.title}
                  strapline={section.strapline}
                  items={section.items}
                  onCardClick={onCardClick}
                />
              );
            })}
        </>
      )}
    </div>
  );
});
