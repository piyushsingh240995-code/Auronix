import {
  ChevronLeft,
  ChevronRight,
  ListMusic,
  Play,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { APPLE_EASE, GENTLE_SPRING, SNAPPY_SPRING } from '../utils/motionPresets';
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
    scrollRef.current?.scrollBy({ left: dir * 680, behavior: 'smooth' });
  };

  return (
    <section className="space-y-4">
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
            className="w-7 h-7 rounded-md hover:bg-black/[0.06] dark:hover:bg-white/[0.09] flex items-center justify-center text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            aria-label={`Scroll ${title} left`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            className="w-7 h-7 rounded-md hover:bg-black/[0.06] dark:hover:bg-white/[0.09] flex items-center justify-center text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            aria-label={`Scroll ${title} right`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-5 overflow-x-auto no-scrollbar pb-2 pt-1 snap-x snap-mandatory"
      >
        {items.map((item) => (
          <motion.button
            key={item.id}
            type="button"
            whileHover={{ y: -5 }}
            whileTap={{ scale: 0.96 }}
            transition={SNAPPY_SPRING}
            onClick={() => onCardClick(item)}
            className="group w-40 sm:w-[188px] shrink-0 text-left snap-start cursor-pointer focus-visible:outline-none"
          >
            <div
              className={`relative aspect-square mb-2.5 overflow-hidden ${
                item.kind === 'artist' ? 'rounded-full' : 'rounded-[12px]'
              } shadow-[0_10px_28px_rgba(0,0,0,0.16)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.52)] ring-1 ring-inset ring-black/10 dark:ring-white/10`}
            >
              <CoverArt
                src={item.thumbnail}
                alt={item.title}
                className="w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
                roundedClass={item.kind === 'artist' ? 'rounded-full' : 'rounded-[12px]'}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
              <div className="absolute right-2.5 bottom-2.5 w-9 h-9 rounded-full bg-white/25 backdrop-blur-xl hover:bg-[#FA243C] text-white flex items-center justify-center shadow-lg ring-1 ring-white/30 opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                <Play className="w-4 h-4 fill-current ml-0.5" />
              </div>
            </div>
            <h3 className="text-[13.5px] font-semibold text-slate-900 dark:text-white truncate leading-snug">
              {item.title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
              {item.subtitle || (item.kind === 'album' ? 'Album' : item.kind === 'playlist' ? 'Playlist' : 'Artist')}
            </p>
          </motion.button>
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
    <div className="space-y-11 pb-12">
      {/* Apple Music Segmented Mood Control Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/[0.06] dark:border-white/[0.07] pb-4">
        <div className="glass-card inline-flex items-center gap-1 p-1 rounded-xl overflow-x-auto no-scrollbar max-w-full">
          {MOOD_TABS.map((mood) => {
            const isActive = activeMood === mood.id;
            return (
              <button
                key={mood.id}
                type="button"
                onClick={() => handleSelectMood(mood)}
                className={`relative px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="home-mood-active"
                    transition={SNAPPY_SPRING}
                    className="absolute inset-0 rounded-lg bg-white dark:bg-white/[0.18] shadow-sm"
                  />
                )}
                <span className="relative z-10">{mood.label}</span>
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
                <section className="space-y-4">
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
              <div className="h-[300px] sm:h-[340px] rounded-2xl liquid-skeleton" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-60 rounded-2xl liquid-skeleton" />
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

          {/* Editorial Apple Music Listen Now Hero */}
          {!loading && activeHero && (
            <section className="relative overflow-hidden rounded-2xl bg-neutral-950 shadow-[0_24px_70px_rgba(0,0,0,0.3)] dark:shadow-[0_28px_80px_rgba(0,0,0,0.65)] ring-1 ring-inset ring-black/10 dark:ring-white/[0.09]">
              <AnimatePresence>
                <motion.img
                  key={`hero-bg-${activeHero.id}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.65 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.7, ease: APPLE_EASE }}
                  src={activeHero.thumbnail}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover animate-ambient-drift blur-[90px] saturate-200"
                />
              </AnimatePresence>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/88 via-black/62 to-black/30" />

              <div className="relative z-10 p-6 sm:p-10 min-h-[280px] sm:min-h-[330px] flex flex-col md:flex-row md:items-center justify-between gap-8">
                <div className="space-y-4 max-w-xl">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeHero.id}
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.24, ease: APPLE_EASE }}
                      className="space-y-3"
                    >
                      <p className="text-xs font-semibold text-[#FA243C]">
                        {activeHero.kind === 'album' ? 'Featured Album' : 'Featured Spotlight'}
                      </p>
                      <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-[1.07] text-balance">
                        {activeHero.title}
                      </h1>
                      <p className="text-sm sm:text-base text-white/75 line-clamp-2 max-w-lg">
                        {activeHero.subtitle || 'Full-length high-resolution playback with synced lyrics'}
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  <div className="pt-2 flex flex-wrap items-center gap-4">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.94 }}
                      transition={SNAPPY_SPRING}
                      onClick={() => onCardClick(activeHero)}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#FA243C] hover:brightness-110 text-white text-sm font-semibold shadow-lg shadow-[#FA243C]/30 cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Listen Now</span>
                    </motion.button>

                    {spotlightCards.length > 1 && (
                      <div className="flex items-center gap-2">
                        {spotlightCards.slice(0, 4).map((card, i) => {
                          const selected = heroIndex % Math.min(4, spotlightCards.length) === i;
                          return (
                            <motion.button
                              key={card.id}
                              type="button"
                              whileTap={{ scale: 0.88 }}
                              onClick={() => setHeroIndex(i)}
                              className={`w-9 h-9 rounded-lg overflow-hidden transition-all cursor-pointer ring-2 ${
                                selected
                                  ? 'ring-white scale-105 opacity-100'
                                  : 'ring-white/25 opacity-55 hover:opacity-90'
                              }`}
                              aria-label={`Spotlight ${card.title}`}
                              title={card.title}
                            >
                              <CoverArt src={card.thumbnail} alt={card.title} className="w-full h-full" roundedClass="rounded-none" />
                            </motion.button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Crisp Framed Showcase Artwork */}
                <AnimatePresence mode="wait" initial={false}>
                  <motion.button
                    key={activeHero.id}
                    type="button"
                    initial={{ opacity: 0, scale: 0.93 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={GENTLE_SPRING}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => onCardClick(activeHero)}
                    className="group relative self-center md:self-auto w-44 h-44 sm:w-56 sm:h-56 lg:w-64 lg:h-64 shrink-0 rounded-2xl overflow-hidden shadow-[0_24px_65px_rgba(0,0,0,0.65)] ring-1 ring-white/20 cursor-pointer"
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
                  </motion.button>
                </AnimatePresence>
              </div>
            </section>
          )}

          {/* Top Picks Editorial Grid (Smooth Measured Gradient Scrim — Clean Uncut Artwork) */}
          {!loading && editorialCards.length > 0 && (
            <section className="space-y-4">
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
                  <motion.button
                    key={card.id}
                    type="button"
                    whileHover={{ y: -5 }}
                    whileTap={{ scale: 0.97 }}
                    transition={SNAPPY_SPRING}
                    onClick={() => onCardClick(card)}
                    className="group relative w-full overflow-hidden rounded-2xl aspect-[16/10] bg-neutral-900 text-left cursor-pointer shadow-[0_12px_32px_rgba(0,0,0,0.18)] dark:shadow-[0_16px_42px_rgba(0,0,0,0.5)] ring-1 ring-inset ring-black/10 dark:ring-white/10"
                  >
                    <CoverArt
                      src={card.thumbnail}
                      alt={card.title}
                      className="w-full h-full transition-transform duration-500 group-hover:scale-105"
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
                      <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-xl group-hover:bg-[#FA243C] text-white flex items-center justify-center shrink-0 transition-colors shadow-lg">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </section>
          )}

          {/* Your Playlists Shelf */}
          <section className="space-y-4">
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
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={onOpenNewPlaylist}
                className="glass-pill inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg hover:!bg-[#FA243C] text-slate-800 dark:text-white hover:text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Playlist</span>
              </motion.button>
            </div>

            <div className="flex gap-5 overflow-x-auto no-scrollbar pb-1 pt-1">
              {userPlaylists.map((pl) => (
                <motion.button
                  key={pl.id}
                  type="button"
                  whileHover={{ y: -5 }}
                  whileTap={{ scale: 0.96 }}
                  transition={SNAPPY_SPRING}
                  onClick={() => onOpenUserPlaylist(pl.id)}
                  className="group w-40 sm:w-[176px] shrink-0 text-left cursor-pointer"
                >
                  <div className="relative aspect-square mb-2.5 overflow-hidden rounded-[12px] shadow-[0_10px_28px_rgba(0,0,0,0.16)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.52)] ring-1 ring-inset ring-black/10 dark:ring-white/10">
                    <PlaylistShelfCover playlist={pl} />
                    <div className="absolute right-2.5 bottom-2.5 w-9 h-9 rounded-full bg-white/25 backdrop-blur-xl group-hover:bg-[#FA243C] text-white flex items-center justify-center shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </div>
                  </div>
                  <h3 className="text-[13.5px] font-semibold text-slate-900 dark:text-white truncate">
                    {pl.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                    {pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'}
                  </p>
                </motion.button>
              ))}

              <button
                type="button"
                onClick={onOpenNewPlaylist}
                className="group w-40 sm:w-[176px] shrink-0 text-left cursor-pointer"
              >
                <div className="aspect-square mb-2.5 rounded-[12px] border border-dashed border-slate-300 dark:border-white/20 bg-black/[0.02] dark:bg-white/[0.03] group-hover:border-[#FA243C] flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-neutral-400 group-hover:text-[#FA243C] transition-colors">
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
                  <section key={section.id} className="space-y-4">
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
}
