import {
  ChevronLeft,
  ChevronRight,
  ListMusic,
  Play,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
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

function HorizontalShelf({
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
    scrollRef.current?.scrollBy({ left: dir * 640, behavior: 'smooth' });
  };

  return (
    <section className="space-y-3.5">
      <div className="flex items-end justify-between gap-4">
        <div>
          {strapline && (
            <p className="text-xs font-medium text-slate-500 dark:text-neutral-400 mb-0.5">
              {strapline}
            </p>
          )}
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-1">
            <span>{title}</span>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-neutral-500" />
          </h2>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/10 dark:hover:bg-white/[0.14] flex items-center justify-center text-slate-600 dark:text-neutral-300 transition-colors cursor-pointer"
            aria-label={`Scroll ${title} left`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/10 dark:hover:bg-white/[0.14] flex items-center justify-center text-slate-600 dark:text-neutral-300 transition-colors cursor-pointer"
            aria-label={`Scroll ${title} right`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-5 overflow-x-auto no-scrollbar pb-2 snap-x snap-mandatory"
      >
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onCardClick(item)}
            className="group w-40 sm:w-48 shrink-0 text-left snap-start cursor-pointer focus-visible:outline-none transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1"
          >
            <div className="relative aspect-square mb-2.5 overflow-hidden rounded-2xl shadow-lg shadow-black/15 dark:shadow-black/50 ring-1 ring-inset ring-black/10 dark:ring-white/[0.09]">
              <CoverArt
                src={item.thumbnail}
                alt={item.title}
                className="w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                roundedClass={item.kind === 'artist' ? 'rounded-full' : 'rounded-2xl'}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
              <div className="absolute right-3 bottom-3 w-10 h-10 rounded-full bg-white/25 backdrop-blur-xl hover:bg-[#FA243C] text-white flex items-center justify-center shadow-xl ring-1 ring-white/30 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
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
}

function PlaylistShelfCover({ playlist }: { playlist: UserPlaylist }) {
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
}

export function HomeView({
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

  // Real high-res spotlight items from live YouTube Music feed (zero AI images)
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

  // Subtle auto-rotate spotlight hero every 9s if user hasn't switched moods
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
    <div className="space-y-10 pb-10">
      {/* Apple Music Segmented Header & Mood Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {MOOD_TABS.map((mood) => {
            const isActive = activeMood === mood.id;
            return (
              <button
                key={mood.id}
                type="button"
                onClick={() => handleSelectMood(mood)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#FA243C] text-white shadow-lg shadow-[#FA243C]/25'
                    : 'bg-black/[0.05] dark:bg-white/[0.07] text-slate-700 dark:text-neutral-200 hover:bg-black/10 dark:hover:bg-white/[0.13]'
                }`}
              >
                {mood.label}
              </button>
            );
          })}
        </div>

        <span className="text-xs font-medium text-slate-400 dark:text-neutral-500 shrink-0 hidden md:inline">
          Region · {region}
        </span>
      </div>

      {/* Mood Filtered View */}
      {activeMood !== 'all' && (
        <div className="space-y-8">
          {moodLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-14 rounded-2xl bg-black/[0.04] dark:bg-white/[0.05] animate-pulse" />
              ))}
            </div>
          ) : moodData ? (
            <>
              {moodData.songs.length > 0 && (
                <section className="space-y-3.5">
                  <div className="flex items-baseline justify-between">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                      {MOOD_TABS.find((m) => m.id === activeMood)?.label} Songs
                    </h2>
                    <button
                      type="button"
                      onClick={() => onPlayTrack(moodData.songs[0], moodData.songs)}
                      className="text-xs font-semibold text-[#FA243C] hover:opacity-80 cursor-pointer"
                    >
                      Play All
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {moodData.songs.slice(0, 12).map((track) => (
                      <div
                        key={track.videoId}
                        className="rounded-2xl bg-black/[0.025] dark:bg-white/[0.035] border border-black/[0.04] dark:border-white/[0.06] overflow-hidden"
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

      {/* Flagship Listen Now Home Stage */}
      {activeMood === 'all' && (
        <>
          {loading && (
            <div className="space-y-9">
              <div className="h-[300px] sm:h-[340px] rounded-3xl bg-black/[0.05] dark:bg-white/[0.06] animate-pulse" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-64 rounded-2xl bg-black/[0.05] dark:bg-white/[0.05] animate-pulse" />
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="h-16 rounded-2xl bg-black/[0.04] dark:bg-white/[0.04] animate-pulse" />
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
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FA243C] text-white text-xs font-semibold hover:opacity-90 cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Cinematic Full-Bleed Apple Music Hero Stage */}
          {!loading && activeHero && (
            <section className="relative overflow-hidden rounded-3xl min-h-[280px] sm:min-h-[340px] bg-neutral-950 border border-black/10 dark:border-white/[0.1] shadow-[0_28px_80px_rgba(0,0,0,0.35)] dark:shadow-[0_32px_90px_rgba(0,0,0,0.65)]">
              {/* Dynamic Ambient Artwork Color Bloom */}
              <img
                src={activeHero.thumbnail}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute inset-0 w-full h-full object-cover animate-ambient-drift blur-[95px] opacity-65 saturate-200"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/35" />

              <div className="relative z-10 p-6 sm:p-10 h-full flex flex-col md:flex-row md:items-center justify-between gap-8">
                <div className="space-y-4 max-w-xl">
                  <p className="text-xs font-semibold text-[#FA243C] tracking-wide">
                    {activeHero.kind === 'album' ? 'Featured Album' : 'Featured Spotlight'}
                  </p>
                  <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-[1.08] text-balance">
                    {activeHero.title}
                  </h1>
                  <p className="text-sm sm:text-base text-white/75 line-clamp-2">
                    {activeHero.subtitle || 'Full-length high-resolution audio & synced lyrics'}
                  </p>

                  <div className="pt-1 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onCardClick(activeHero)}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FA243C] hover:brightness-110 text-white text-sm font-semibold shadow-xl shadow-[#FA243C]/35 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Listen Now</span>
                    </button>

                    {spotlightCards.length > 1 && (
                      <div className="flex items-center gap-1.5 pl-1">
                        {spotlightCards.slice(0, 4).map((card, i) => (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => setHeroIndex(i)}
                            className={`h-2 rounded-full transition-all cursor-pointer ${
                              heroIndex % Math.min(4, spotlightCards.length) === i
                                ? 'w-7 bg-white'
                                : 'w-2 bg-white/35 hover:bg-white/60'
                            }`}
                            aria-label={`Spotlight ${card.title}`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Floating Framed Artwork */}
                <button
                  type="button"
                  onClick={() => onCardClick(activeHero)}
                  className="group relative self-center md:self-auto w-44 h-44 sm:w-56 sm:h-56 lg:w-64 lg:h-64 shrink-0 rounded-2xl overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.7)] ring-1 ring-white/25 cursor-pointer"
                >
                  <CoverArt
                    src={activeHero.thumbnail}
                    alt={activeHero.title}
                    className="w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                    roundedClass="rounded-2xl"
                  />
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-[#FA243C] text-white flex items-center justify-center shadow-2xl">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </div>
                  </div>
                </button>
              </div>
            </section>
          )}

          {/* Apple Music Top Picks for You (3 Showcase Cards with Frosted Glass Footers) */}
          {!loading && editorialCards.length > 0 && (
            <section className="space-y-3.5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                Top Picks for You
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {editorialCards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => onCardClick(card)}
                    className="group relative w-full overflow-hidden rounded-2xl aspect-[16/11] bg-neutral-900 text-left cursor-pointer shadow-lg shadow-black/15 dark:shadow-black/50 ring-1 ring-inset ring-black/10 dark:ring-white/10 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1"
                  >
                    <CoverArt
                      src={card.thumbnail}
                      alt={card.title}
                      className="w-full h-full transition-transform duration-500 group-hover:scale-105"
                      roundedClass="rounded-none"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-4 bg-black/55 backdrop-blur-2xl border-t border-white/15 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-white/70">
                          {card.kind === 'album' ? 'Featured Album' : 'Curated Playlist'}
                        </p>
                        <h3 className="text-[15px] font-bold text-white truncate mt-0.5">
                          {card.title}
                        </h3>
                        <p className="text-xs text-white/75 truncate">
                          {card.subtitle || 'Listen Now'}
                        </p>
                      </div>
                      <div className="w-9 h-9 rounded-full bg-white/20 group-hover:bg-[#FA243C] text-white flex items-center justify-center shrink-0 transition-colors shadow-lg">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Your Playlists Shelf — Visible on Home at All Times */}
          <section className="space-y-3.5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onOpenLibrary}
                className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-1 hover:opacity-80 cursor-pointer"
              >
                <span>Your Playlists</span>
                <ChevronRight className="w-4 h-4 text-slate-400 dark:text-neutral-500" />
              </button>
              <button
                type="button"
                onClick={onOpenNewPlaylist}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FA243C]/10 hover:bg-[#FA243C] text-[#FA243C] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Playlist</span>
              </button>
            </div>

            <div className="flex gap-4 overflow-x-auto no-scrollbar pb-1">
              {userPlaylists.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onOpenUserPlaylist(pl.id)}
                  className="group w-40 sm:w-44 shrink-0 text-left cursor-pointer transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1"
                >
                  <div className="relative aspect-square mb-2.5 overflow-hidden rounded-2xl shadow-lg shadow-black/15 dark:shadow-black/50 ring-1 ring-inset ring-black/10 dark:ring-white/[0.09]">
                    <PlaylistShelfCover playlist={pl} />
                    <div className="absolute right-2.5 bottom-2.5 w-9 h-9 rounded-full bg-black/55 backdrop-blur-xl group-hover:bg-[#FA243C] text-white flex items-center justify-center shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </div>
                  </div>
                  <h3 className="text-[13.5px] font-semibold text-slate-900 dark:text-white truncate">
                    {pl.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                    {pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'}
                  </p>
                </button>
              ))}

              <button
                type="button"
                onClick={onOpenNewPlaylist}
                className="group w-40 sm:w-44 shrink-0 text-left cursor-pointer"
              >
                <div className="aspect-square mb-2.5 rounded-2xl border border-dashed border-slate-300 dark:border-white/20 bg-black/[0.025] dark:bg-white/[0.03] group-hover:border-[#FA243C] flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-neutral-400 group-hover:text-[#FA243C] transition-colors">
                  <Plus className="w-8 h-8" />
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
                  <section key={section.id} className="space-y-3.5">
                    <div className="flex items-end justify-between">
                      <div>
                        {section.strapline && (
                          <p className="text-xs font-medium text-slate-500 dark:text-neutral-400 mb-0.5">
                            {section.strapline}
                          </p>
                        )}
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                          {section.title}
                        </h2>
                      </div>
                      {tracks.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onPlayTrack(tracks[0], tracks)}
                          className="text-xs font-semibold text-[#FA243C] hover:opacity-80 cursor-pointer"
                        >
                          Play All
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {tracks.map((track) => (
                        <div
                          key={track.videoId}
                          className="rounded-2xl bg-black/[0.025] dark:bg-white/[0.035] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] border border-black/[0.04] dark:border-white/[0.06] transition-colors overflow-hidden"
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
}
