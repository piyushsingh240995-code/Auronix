import { Innertube, Log, Parser, UniversalCache } from 'youtubei.js';
import type {
  AlbumDetail,
  ArtistDetail,
  BrowseCardItem,
  HomeResponse,
  HomeSection,
  LyricLine,
  LyricsPayload,
  MusicArtistRef,
  PlaylistDetail,
  SearchResponse,
  TrackItem,
} from '../types/music';

// Silence non-fatal JIT schema introspection notices (e.g. TextBadge) from youtubei.js
Log.setLevel(Log.Level.ERROR);
Parser.setParserErrorHandler(() => {});

const REGION_CACHE = new Map<string, Promise<Innertube>>();

const SUPPORTED_REGIONS = new Set(['IN', 'US', 'GB', 'JP', 'KR', 'DE', 'BR']);

export function normalizeRegion(region?: string): string {
  const upper = (region || 'IN').toUpperCase();
  return SUPPORTED_REGIONS.has(upper) ? upper : 'IN';
}

export async function getInnertube(region?: string): Promise<Innertube> {
  const loc = normalizeRegion(region);
  let pending = REGION_CACHE.get(loc);
  if (!pending) {
    pending = Innertube.create({
      cache: new UniversalCache(false),
      generate_session_locally: true,
      location: loc,
      lang: 'en',
    }).catch((err) => {
      REGION_CACHE.delete(loc);
      throw err;
    });
    REGION_CACHE.set(loc, pending);
  }
  return pending;
}

function pickBestThumbnail(thumbs: any): string {
  const list = Array.isArray(thumbs)
    ? thumbs
    : Array.isArray(thumbs?.contents)
      ? thumbs.contents
      : [];
  if (list.length === 0) return '';
  const sorted = [...list].sort((a, b) => (b?.width || 0) - (a?.width || 0));
  const rawUrl: string = sorted[0]?.url || '';
  if (!rawUrl) return '';
  const clean = rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl;
  const upgraded = clean.replace(/=w\d+-h\d+[^&\s]*/i, '=w544-h544-l90-rj');
  return `/api/image?url=${encodeURIComponent(upgraded)}`;
}

export function parseDurationToSec(text?: string): number {
  if (!text) return 0;
  const parts = text
    .trim()
    .split(':')
    .map((n) => Number.parseInt(n, 10));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function formatSec(sec: number): string {
  if (!sec || sec <= 0) return '0:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function extractArtists(item: any): MusicArtistRef[] {
  if (Array.isArray(item?.artists) && item.artists.length > 0) {
    return item.artists
      .filter((a: any) => a?.name)
      .map((a: any) => ({
        name: String(a.name),
        id: a.channel_id || a.endpoint?.payload?.browseId || undefined,
      }));
  }
  if (Array.isArray(item?.authors) && item.authors.length > 0) {
    return item.authors
      .filter((a: any) => a?.name)
      .map((a: any) => ({
        name: String(a.name),
        id: a.channel_id || a.endpoint?.payload?.browseId || undefined,
      }));
  }
  const subtitleText = item?.subtitle?.text || '';
  if (subtitleText) {
    const cleaned = subtitleText
      .split('•')
      .map((s: string) => s.trim())
      .filter(Boolean);
    const candidate = cleaned.find(
      (part: string) => !/^\d+:\d+$/.test(part) && !/views|plays|song|video|album/i.test(part)
    );
    if (candidate) return [{ name: candidate }];
  }
  return [];
}

function parseResponsiveItem(item: any): { track?: TrackItem; card?: BrowseCardItem } {
  if (!item) return {};
  const title: string =
    item.title?.text ||
    item.flex_columns?.[0]?.title?.text ||
    item.name ||
    '';
  if (!title) return {};

  const itemType = String(item.item_type || '').toLowerCase();
  const rawId = String(item.id || '');
  const isCollectionId =
    rawId.startsWith('UC') ||
    rawId.startsWith('MPRE') ||
    rawId.startsWith('VL') ||
    rawId.startsWith('PL') ||
    rawId.startsWith('OLAK');

  const videoId: string | undefined =
    item.id && !isCollectionId
      ? rawId
      : item.endpoint?.payload?.videoId ||
        item.flex_columns?.[0]?.title?.runs?.[0]?.endpoint?.payload?.videoId ||
        item.overlay?.content?.endpoint?.payload?.videoId;

  const browseId: string | undefined =
    item.endpoint?.payload?.browseId ||
    item.flex_columns?.[0]?.title?.runs?.[0]?.endpoint?.payload?.browseId ||
    (isCollectionId ? rawId : undefined);

  const thumbnail = pickBestThumbnail(item.thumbnail || item.thumbnails);
  const artists = extractArtists(item);
  const artistText =
    artists.map((a) => a.name).join(', ') ||
    item.subtitle?.text ||
    item.flex_columns?.[1]?.title?.text ||
    'YouTube Music';

  const durationText: string =
    item.duration?.text ||
    (typeof item.duration?.seconds === 'number' ? formatSec(item.duration.seconds) : '') ||
    '';
  const durationSec =
    typeof item.duration?.seconds === 'number'
      ? item.duration.seconds
      : parseDurationToSec(durationText);

  if (videoId && (itemType === 'song' || itemType === 'video' || !browseId || itemType === '')) {
    const track: TrackItem = {
      videoId,
      title,
      artists,
      artistText,
      album: item.album?.name
        ? { name: item.album.name, id: item.album.id }
        : undefined,
      durationText: durationText || (durationSec > 0 ? formatSec(durationSec) : 'Full'),
      durationSec,
      thumbnail,
      isVideo: itemType === 'video',
      subtitle: item.subtitle?.text || artistText,
    };
    return {
      track,
      card: {
        id: videoId,
        kind: itemType === 'video' ? 'video' : 'song',
        title,
        subtitle: artistText,
        thumbnail,
        videoId,
        durationText: track.durationText,
        durationSec,
        artists,
      },
    };
  }

  if (browseId) {
    let kind: BrowseCardItem['kind'] = 'playlist';
    if (itemType === 'album' || browseId.startsWith('MPRE') || browseId.startsWith('OLAK')) {
      kind = 'album';
    } else if (itemType === 'artist' || browseId.startsWith('UC')) {
      kind = 'artist';
    }

    return {
      card: {
        id: browseId,
        kind,
        title,
        subtitle: item.subtitle?.text || artistText,
        thumbnail,
        browseId,
        artists,
      },
    };
  }

  return {};
}

function parseTwoRowItem(item: any): BrowseCardItem | null {
  if (!item) return null;
  const title: string = item.title?.text || '';
  if (!title) return null;

  const browseId: string | undefined = item.endpoint?.payload?.browseId;
  const videoId: string | undefined = item.endpoint?.payload?.videoId;
  const pageType: string =
    item.endpoint?.payload?.browseEndpointContextSupportedConfigs?.browseEndpointContextMusicConfig
      ?.pageType || '';

  let kind: BrowseCardItem['kind'] = 'playlist';
  if (videoId) kind = 'song';
  else if (pageType.includes('ALBUM') || browseId?.startsWith('MPRE') || browseId?.startsWith('OLAK')) {
    kind = 'album';
  } else if (pageType.includes('ARTIST') || browseId?.startsWith('UC')) {
    kind = 'artist';
  } else if (pageType.includes('PLAYLIST') || browseId?.startsWith('VL') || browseId?.startsWith('PL')) {
    kind = 'playlist';
  }

  const id = videoId || browseId;
  if (!id) return null;

  return {
    id,
    kind,
    title,
    subtitle: item.subtitle?.text || '',
    thumbnail: pickBestThumbnail(item.thumbnail || item.thumbnails),
    videoId,
    browseId,
  };
}

const REGION_CURATION: Record<
  string,
  { quick: string; playlists: string; albums: string; artists: string }
> = {
  IN: {
    quick: 'Arijit Singh Pritam Trending Hindi Songs',
    playlists: 'India Top Hits Bollywood',
    albums: 'Latest Bollywood Hindi Albums',
    artists: 'Arijit Singh AP Dhillon Shreya Ghoshal',
  },
  US: {
    quick: 'Billboard Hot 100 Top Hits',
    playlists: 'Today Top Hits Pop Rap',
    albums: 'New Pop R&B Albums',
    artists: 'The Weeknd Billie Eilish Drake',
  },
  GB: {
    quick: 'UK Top 40 Hits',
    playlists: 'UK Charts Pop Indie',
    albums: 'British New Releases Albums',
    artists: 'Dua Lipa Coldplay Central Cee',
  },
  JP: {
    quick: 'YOASOBI Kenshi Yonezu Ado Hits',
    playlists: 'Japan Top 50 J-Pop Anime',
    albums: 'J-Pop New Releases',
    artists: 'YOASOBI Fujii Kaze',
  },
  KR: {
    quick: 'NewJeans BTS Jungkook BLACKPINK Hits',
    playlists: 'K-Pop Top Charts',
    albums: 'K-Pop New Albums',
    artists: 'BTS NewJeans IU',
  },
  DE: {
    quick: 'Germany Top 50 Hits',
    playlists: 'Deutschpop Electronic Top Charts',
    albums: 'New Pop Electronic Albums',
    artists: 'Apache 207 Robin Schulz',
  },
  BR: {
    quick: 'Brazil Top 50 Hits',
    playlists: 'Brasil Top Hits Funk Sertanejo',
    albums: 'New Brazilian Albums',
    artists: 'Anitta Alok',
  },
};

export async function getHomeFeed(region?: string): Promise<HomeResponse> {
  const loc = normalizeRegion(region);
  const cfg = REGION_CURATION[loc] || REGION_CURATION.IN;
  const sections: HomeSection[] = [];

  // Fetch region-authentic playable songs, featured playlists, albums, and artists in parallel
  const [quickRes, plRes, albumRes, artistRes, homeFeedRes] = await Promise.allSettled([
    searchMusic(cfg.quick, 'song', loc),
    searchMusic(cfg.playlists, 'playlist', loc),
    searchMusic(cfg.albums, 'album', loc),
    searchMusic(cfg.artists, 'artist', loc),
    getInnertube(loc).then((yt) => yt.music.getHomeFeed()),
  ]);

  if (quickRes.status === 'fulfilled' && quickRes.value.songs.length > 0) {
    sections.push({
      id: 'home-quick-picks',
      title: 'Quick picks',
      strapline: 'Start radio from a song',
      layout: 'list',
      items: quickRes.value.songs.slice(0, 12).map((t) => ({
        id: t.videoId,
        kind: 'song' as const,
        title: t.title,
        subtitle: t.artistText,
        thumbnail: t.thumbnail,
        videoId: t.videoId,
        durationText: t.durationText,
        durationSec: t.durationSec,
        artists: t.artists,
      })),
    });
  }

  if (plRes.status === 'fulfilled' && plRes.value.playlists.length > 0) {
    sections.push({
      id: 'home-featured-playlists',
      title: 'Charts & Top Playlists',
      layout: 'carousel',
      items: plRes.value.playlists.slice(0, 14),
    });
  }

  if (albumRes.status === 'fulfilled' && albumRes.value.albums.length > 0) {
    sections.push({
      id: 'home-new-albums',
      title: 'Albums & Singles',
      layout: 'carousel',
      items: albumRes.value.albums.slice(0, 14),
    });
  }

  if (artistRes.status === 'fulfilled' && artistRes.value.artists.length > 0) {
    sections.push({
      id: 'home-artists',
      title: 'Featured Artists',
      layout: 'carousel',
      items: artistRes.value.artists.slice(0, 12),
    });
  }

  if (homeFeedRes.status === 'fulfilled') {
    for (const rawSection of homeFeedRes.value.sections || []) {
      const s = rawSection as any;
      const title = s?.header?.title?.text;
      if (!title) continue;
      const cards: BrowseCardItem[] = [];
      for (const item of s.contents || []) {
        if (item?.type === 'MusicTwoRowItem') {
          const card = parseTwoRowItem(item);
          if (card) cards.push(card);
        } else {
          const { card } = parseResponsiveItem(item);
          if (card) cards.push(card);
        }
      }
      if (cards.length > 0) {
        sections.push({
          id: `yt-home-${sections.length}`,
          title,
          strapline: s?.header?.strapline?.text || undefined,
          layout: 'carousel',
          items: cards.slice(0, 16),
        });
      }
    }
  }

  return { region: loc, sections };
}

export async function searchMusic(
  query: string,
  filter: 'all' | 'song' | 'video' | 'album' | 'artist' | 'playlist' = 'all',
  region?: string
): Promise<SearchResponse> {
  const yt = await getInnertube(region);
  const songs: TrackItem[] = [];
  const videos: TrackItem[] = [];
  const albums: BrowseCardItem[] = [];
  const artists: BrowseCardItem[] = [];
  const playlists: BrowseCardItem[] = [];

  const searchRes = await yt.music.search(
    query,
    filter === 'all' ? undefined : { type: filter }
  );

  for (const rawShelf of searchRes.contents || []) {
    const shelf = rawShelf as any;
    const shelfTitle = String(shelf?.header?.title?.text || '').toLowerCase();
    for (const item of shelf?.contents || []) {
      if (item?.type === 'MusicTwoRowItem') {
        const card = parseTwoRowItem(item);
        if (!card) continue;
        if (card.kind === 'album') albums.push(card);
        else if (card.kind === 'artist') artists.push(card);
        else if (card.kind === 'playlist') playlists.push(card);
        continue;
      }

      const { track, card } = parseResponsiveItem(item);
      if (track) {
        if (track.isVideo || shelfTitle.includes('video')) {
          videos.push({ ...track, isVideo: true });
        } else {
          songs.push(track);
        }
      } else if (card) {
        if (card.kind === 'album') albums.push(card);
        else if (card.kind === 'artist') artists.push(card);
        else if (card.kind === 'playlist') playlists.push(card);
      }
    }
  }

  if (filter === 'all' && songs.length < 6) {
    try {
      const songOnly = await yt.music.search(query, { type: 'song' });
      const seen = new Set(songs.map((s) => s.videoId));
      for (const shelf of (songOnly.contents || []) as any[]) {
        for (const item of shelf?.contents || []) {
          const { track } = parseResponsiveItem(item);
          if (track && !seen.has(track.videoId)) {
            seen.add(track.videoId);
            songs.push(track);
          }
        }
      }
    } catch {
      // Ignore secondary fetch error
    }
  }

  return {
    query,
    filter,
    songs: songs.slice(0, 30),
    videos: videos.slice(0, 20),
    albums: albums.slice(0, 15),
    artists: artists.slice(0, 15),
    playlists: playlists.slice(0, 15),
  };
}

export async function getSearchSuggestions(query: string, region?: string): Promise<string[]> {
  if (!query.trim()) return [];
  const yt = await getInnertube(region);
  const res = (await yt.music.getSearchSuggestions(query)) as any[];
  const out: string[] = [];
  for (const section of res || []) {
    for (const item of section?.contents || []) {
      const text = item?.suggestion?.text;
      if (text && !out.includes(text)) out.push(text);
    }
  }
  return out.slice(0, 8);
}

export async function getAlbumDetail(albumId: string, region?: string): Promise<AlbumDetail> {
  const yt = await getInnertube(region);
  const album = (await yt.music.getAlbum(albumId)) as any;
  const header = album?.header;
  const thumbnail = pickBestThumbnail(header?.thumbnail || header?.thumbnails);
  const title = header?.title?.text || 'Album';
  const artistText =
    header?.subtitle?.text ||
    header?.artists?.map((a: any) => a.name).join(', ') ||
    'Various Artists';

  const tracks: TrackItem[] = [];
  for (const item of album?.contents || []) {
    const { track } = parseResponsiveItem(item);
    if (track) {
      tracks.push({
        ...track,
        thumbnail: track.thumbnail || thumbnail,
        artistText: track.artistText === 'YouTube Music' ? artistText : track.artistText,
        album: { name: title, id: albumId },
      });
    }
  }

  return {
    id: albumId,
    title,
    artistText,
    year: header?.year?.text || undefined,
    trackCount: header?.second_subtitle?.text || `${tracks.length} tracks`,
    description: header?.description?.text || undefined,
    thumbnail,
    tracks,
  };
}

export async function getPlaylistDetail(playlistId: string, region?: string): Promise<PlaylistDetail> {
  const yt = await getInnertube(region);
  const cleanId = playlistId.startsWith('VL') ? playlistId.slice(2) : playlistId;
  const pl = (await yt.music.getPlaylist(cleanId)) as any;
  const header = pl?.header;
  const thumbnail = pickBestThumbnail(header?.thumbnail || header?.thumbnails);
  const tracks: TrackItem[] = [];

  for (const item of pl?.items || []) {
    const { track } = parseResponsiveItem(item);
    if (track) {
      tracks.push({
        ...track,
        thumbnail: track.thumbnail || thumbnail,
      });
    }
  }

  return {
    id: cleanId,
    title: header?.title?.text || 'Playlist',
    author: header?.author?.name || header?.subtitle?.text || undefined,
    trackCount: header?.second_subtitle?.text || `${tracks.length} tracks`,
    description: header?.description?.text || undefined,
    thumbnail: thumbnail || tracks[0]?.thumbnail || '',
    tracks,
  };
}

export async function getArtistDetail(artistId: string, region?: string): Promise<ArtistDetail> {
  const yt = await getInnertube(region);
  const artist = (await yt.music.getArtist(artistId)) as any;
  const header = artist?.header;
  const name = header?.title?.text || 'Artist';
  const thumbnail = pickBestThumbnail(header?.thumbnail || header?.thumbnails);
  const topSongs: TrackItem[] = [];
  const albums: BrowseCardItem[] = [];
  const singles: BrowseCardItem[] = [];
  const relatedArtists: BrowseCardItem[] = [];

  for (const rawSection of artist?.sections || []) {
    const secTitle = String(rawSection?.header?.title?.text || '').toLowerCase();
    for (const item of rawSection?.contents || []) {
      if (item?.type === 'MusicTwoRowItem') {
        const card = parseTwoRowItem(item);
        if (!card) continue;
        if (secTitle.includes('single')) singles.push(card);
        else if (secTitle.includes('album')) albums.push(card);
        else if (card.kind === 'artist' || secTitle.includes('fans')) relatedArtists.push(card);
        else albums.push(card);
      } else {
        const { track, card } = parseResponsiveItem(item);
        if (track) topSongs.push(track);
        else if (card?.kind === 'artist') relatedArtists.push(card);
        else if (card?.kind === 'album') albums.push(card);
      }
    }
  }

  return {
    id: artistId,
    name,
    subscribers: header?.subscription_button?.subscribe_count?.text || header?.subtitle?.text || undefined,
    description: header?.description?.text || undefined,
    thumbnail,
    topSongs: topSongs.slice(0, 20),
    albums: albums.slice(0, 16),
    singles: singles.slice(0, 16),
    relatedArtists: relatedArtists.slice(0, 12),
  };
}

export async function getUpNextTracks(videoId: string, region?: string): Promise<TrackItem[]> {
  const yt = await getInnertube(region);
  const upNext = (await yt.music.getUpNext(videoId)) as any;
  const tracks: TrackItem[] = [];
  const seen = new Set<string>([videoId]);

  for (const item of upNext?.contents || []) {
    const id = item?.video_id || item?.endpoint?.payload?.videoId;
    const title = item?.title?.text;
    if (!id || !title || seen.has(id)) continue;
    seen.add(id);
    const artists: MusicArtistRef[] = Array.isArray(item?.artists)
      ? item.artists.map((a: any) => ({ name: a.name, id: a.channel_id }))
      : [];
    const artistText = artists.map((a) => a.name).join(', ') || item?.byline?.text || 'YouTube Music';
    const durationText = item?.duration?.text || '';
    const durationSec = parseDurationToSec(durationText);

    tracks.push({
      videoId: id,
      title,
      artists,
      artistText,
      durationText: durationText || 'Full',
      durationSec,
      thumbnail: pickBestThumbnail(item?.thumbnail),
    });
  }

  return tracks.slice(0, 30);
}

export async function findAlternateVideoId(
  title: string,
  artist: string,
  excludeVideoIds: string[],
  region?: string
): Promise<string | null> {
  const excluded = new Set(excludeVideoIds);
  const yt = await getInnertube(region);

  const queries = [
    `${title} ${artist} audio`,
    `${title} ${artist} lyrics`,
    `${title} ${artist}`,
  ];

  for (const q of queries) {
    try {
      const res = await yt.search(q, { type: 'video' });
      for (const item of (res.results || []) as any[]) {
        const vid = item?.id;
        if (vid && !excluded.has(vid)) {
          return vid;
        }
      }
    } catch {
      // Try next query
    }
  }
  return null;
}

export function parseLrc(lrcText: string): LyricLine[] {
  const lines: LyricLine[] = [];
  const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

  for (const rawLine of lrcText.split(/\r?\n/)) {
    const matches = [...rawLine.matchAll(regex)];
    if (matches.length === 0) continue;
    const text = rawLine.replace(regex, '').trim();
    for (const match of matches) {
      const min = Number.parseInt(match[1], 10);
      const sec = Number.parseInt(match[2], 10);
      const msRaw = match[3] || '0';
      const ms = Number.parseInt(msRaw.padEnd(3, '0').slice(0, 3), 10);
      const timeSec = min * 60 + sec + ms / 1000;
      lines.push({ timeSec, text: text || '♪' });
    }
  }

  return lines.sort((a, b) => a.timeSec - b.timeSec);
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function cleanTrackTitle(title: string): string {
  return decodeHtmlEntities(title)
    .replace(/\(feat\..*?\)/gi, '')
    .replace(/\(ft\..*?\)/gi, '')
    .replace(/\(with\s+.*?\)/gi, '')
    .replace(/\(from\s*["'“].*?["'”]\)/gi, '')
    .replace(/\(from\s+[^)]+\)/gi, '')
    .replace(/\[.*?\]/g, '')
    .replace(/-\s*from\s+["']?[^|]+$/gi, '')
    .replace(/official\s*(music\s*)?(video|audio|lyric\s*video|visualizer)/gi, '')
    .replace(/full\s*(song|video|audio)/gi, '')
    .replace(/\|.*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeText(raw: string): string {
  return decodeHtmlEntities(raw)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(raw: string): string[] {
  return normalizeText(raw)
    .split(' ')
    .filter((w) => w.length > 0);
}

const DERIVATIVE_KEYWORDS = [
  'karaoke',
  'nightcore',
  'instrumental',
  'tribute',
  'originally performed',
  'covers culture',
  'zzang',
  '8d audio',
  '8d',
  'slowed',
  'reverb',
  'lofi',
  'lo fi',
  'remix',
  'mashup',
  'ringtone',
  'bgm',
  'remake',
  'parody',
  'sped up',
  'speed up',
  'cover',
  'acoustic version',
  'piano version',
  'violin',
  'flute version',
  'techno',
  'ambient version',
  'chipmunk',
];

const GENERIC_CHANNEL_PATTERNS = [
  't series',
  'tseries',
  'sony music',
  'sonymusic',
  'zee music',
  'zeemusic',
  'yrf',
  'yash raj',
  'tips official',
  'saregama',
  'youtube music',
  'various artists',
  'speed records',
  'white hill',
  'desimusicfactory',
  'desi music factory',
  'topic',
];

function isGenericLabelOrChannel(artistStr: string): boolean {
  const norm = normalizeText(artistStr);
  if (!norm) return true;
  return GENERIC_CHANNEL_PATTERNS.some((p) => norm.includes(p));
}

function hasUnrequestedDerivativeTag(
  reqTitle: string,
  reqArtist: string,
  candTitle: string,
  candArtist: string
): boolean {
  const reqCombined = ` ${normalizeText(reqTitle)} ${normalizeText(reqArtist)} `;
  const candCombined = ` ${normalizeText(candTitle)} ${normalizeText(candArtist)} `;
  for (const kw of DERIVATIVE_KEYWORDS) {
    if (candCombined.includes(` ${kw} `) && !reqCombined.includes(` ${kw} `)) {
      return true;
    }
  }
  return false;
}

function scoreTrackCandidate(params: {
  reqTitle: string;
  reqArtists: string[];
  reqIsLabelOnly: boolean;
  expectedDurationSec?: number;
  candTitle: string;
  candArtist: string;
  candDurationSec?: number;
}): number {
  const {
    reqTitle,
    reqArtists,
    reqIsLabelOnly,
    expectedDurationSec,
    candTitle,
    candArtist,
    candDurationSec,
  } = params;

  const cleanCandTitle = cleanTrackTitle(candTitle);
  const normReqTitle = normalizeText(reqTitle);
  const normCandTitle = normalizeText(cleanCandTitle);
  const fullCandTitle = normalizeText(candTitle);

  if (!normReqTitle || !normCandTitle) return -1;

  if (hasUnrequestedDerivativeTag(reqTitle, reqArtists.join(' '), candTitle, candArtist)) {
    return -1;
  }

  // Reject short previews/snippets (< 45s) unless requested song is also very short
  if (candDurationSec && candDurationSec < 45 && (!expectedDurationSec || expectedDurationSec > 45)) {
    return -1;
  }

  // Duration tolerance check
  if (expectedDurationSec && expectedDurationSec > 45 && candDurationSec && candDurationSec > 0) {
    const diff = Math.abs(candDurationSec - expectedDurationSec);
    const maxAllowed = Math.max(25, expectedDurationSec * 0.25);
    if (diff > maxAllowed) {
      return -1;
    }
  }

  // Title matching using whole-word tokens
  const reqTokens = tokenize(reqTitle);
  const candTokens = new Set(tokenize(cleanCandTitle));
  const fullCandTokens = new Set(tokenize(candTitle));

  if (reqTokens.length === 0) return -1;

  const matchedTokens = reqTokens.filter((t) => candTokens.has(t) || fullCandTokens.has(t));
  const tokenCoverage = matchedTokens.length / reqTokens.length;

  let titleScore = 0;
  if (normCandTitle === normReqTitle || fullCandTitle === normReqTitle) {
    titleScore = 60;
  } else if (tokenCoverage >= 1 && candTokens.size <= reqTokens.length + 2) {
    titleScore = 48;
  } else if (tokenCoverage >= 0.8 && reqTokens.length >= 2) {
    titleScore = 36;
  } else {
    return -1;
  }

  // Strict artist verification (unless YT track only exposed a record label channel)
  const normCandArtist = normalizeText(candArtist);
  const candArtistWords = new Set(tokenize(candArtist));
  let artistMatched = false;
  let artistScore = 0;

  for (const a of reqArtists) {
    const normA = normalizeText(a);
    if (!normA || isGenericLabelOrChannel(normA)) continue;
    if (normCandArtist.includes(normA)) {
      artistMatched = true;
      artistScore = 40;
      break;
    }
    const aTokens = tokenize(normA).filter((w) => w.length >= 3);
    if (aTokens.length > 0 && aTokens.every((w) => candArtistWords.has(w))) {
      artistMatched = true;
      artistScore = 36;
      break;
    }
    // Single distinctive stage name match (>= 4 chars) if multi-word name
    if (aTokens.some((w) => w.length >= 5 && candArtistWords.has(w))) {
      artistMatched = true;
      artistScore = 28;
      break;
    }
  }

  if (!artistMatched) {
    if (reqIsLabelOnly && titleScore >= 48) {
      // Allow label-only uploads ONLY on exact full-title + close duration match
      if (
        expectedDurationSec &&
        expectedDurationSec > 45 &&
        candDurationSec &&
        Math.abs(candDurationSec - expectedDurationSec) <= 12
      ) {
        artistScore = 15;
      } else {
        return -1;
      }
    } else {
      return -1;
    }
  }

  let durationBonus = 0;
  if (expectedDurationSec && candDurationSec) {
    const diff = Math.abs(candDurationSec - expectedDurationSec);
    if (diff <= 5) durationBonus = 15;
    else if (diff <= 15) durationBonus = 8;
  }

  return titleScore + artistScore + durationBonus;
}

export interface ResolvedAudioDownload {
  url: string;
  permaUrl?: string;
  safeBaseName: string;
  matchedTitle: string;
  matchedArtist: string;
  source: 'jiosaavn' | 'audius';
  sourceExt: 'm4a' | 'mp3';
}

export async function resolveAudioDownloadUrl(
  title: string,
  artist: string,
  expectedDurationSec?: number
): Promise<ResolvedAudioDownload | null> {
  // Handle "Artist - Song Title" YouTube video naming cleanly
  let workingTitle = title;
  let workingArtist = artist;
  if (title.includes(' - ') && isGenericLabelOrChannel(artist)) {
    const [maybeArtist, ...rest] = title.split(' - ');
    if (maybeArtist && rest.length > 0) {
      workingArtist = `${maybeArtist.trim()}, ${artist}`;
      workingTitle = rest.join(' - ').trim();
    }
  }

  const cleanTitle = cleanTrackTitle(workingTitle);
  const parsedArtists = workingArtist
    .split(/,|&|\band\b|feat\.?|ft\.?|x\s+/i)
    .map((a) => a.trim())
    .filter(Boolean);
  const primaryArtist = parsedArtists.find((a) => !isGenericLabelOrChannel(a)) || parsedArtists[0] || '';
  const reqIsLabelOnly = parsedArtists.every((a) => isGenericLabelOrChannel(a));

  const queryCandidates = Array.from(
    new Set(
      [
        `${cleanTitle} ${primaryArtist}`.trim(),
        cleanTitle,
      ].filter(Boolean)
    )
  );

  // 1. Search JioSaavn and strictly score top 10 results
  for (const q of queryCandidates) {
    try {
      const searchRes = await fetch(
        `https://www.jiosaavn.com/api.php?__call=search.getResults&_format=json&_marker=0&n=10&q=${encodeURIComponent(q)}`,
        {
          headers: { 'User-Agent': 'Mozilla/5.0' },
          signal: AbortSignal.timeout(5500),
        }
      );
      if (!searchRes.ok) continue;
      const searchJson = (await searchRes.json()) as any;
      const results = Array.isArray(searchJson?.results) ? searchJson.results : [];
      if (results.length === 0) continue;

      const scored: { item: any; score: number }[] = [];
      for (const item of results) {
        const candTitle = String(item?.song || item?.title || '');
        const candArtist = [
          item?.singers,
          item?.primary_artists,
          item?.more_info?.singers,
          ...(Array.isArray(item?.more_info?.artistMap?.primary_artists)
            ? item.more_info.artistMap.primary_artists.map((a: any) => a?.name)
            : []),
        ]
          .filter(Boolean)
          .join(', ');
        const candDur = Number(item?.duration || 0);

        const score = scoreTrackCandidate({
          reqTitle: cleanTitle || workingTitle,
          reqArtists: parsedArtists,
          reqIsLabelOnly,
          expectedDurationSec,
          candTitle,
          candArtist,
          candDurationSec: candDur,
        });
        if (score >= 60) {
          scored.push({ item, score });
        }
      }

      scored.sort((a, b) => b.score - a.score);

      for (const candidate of scored.slice(0, 3)) {
        const songId = candidate.item?.id;
        if (!songId) continue;

        const detailsRes = await fetch(
          `https://www.jiosaavn.com/api.php?__call=song.getDetails&_format=json&_marker=0&pids=${encodeURIComponent(songId)}`,
          {
            headers: { 'User-Agent': 'Mozilla/5.0' },
            signal: AbortSignal.timeout(5000),
          }
        );
        if (!detailsRes.ok) continue;
        const detailsJson = (await detailsRes.json()) as any;
        const songDetail = detailsJson?.[songId];
        const encUrl = songDetail?.encrypted_media_url;
        if (!encUrl) continue;

        // Re-verify using richer song.getDetails artist fields
        const detailArtist = [
          songDetail?.primary_artists,
          songDetail?.singers,
          songDetail?.featured_artists,
        ]
          .filter(Boolean)
          .join(', ');
        const detailTitle = String(songDetail?.song || candidate.item?.song || cleanTitle);
        const detailDur = Number(songDetail?.duration || candidate.item?.duration || 0);

        const verifiedScore = scoreTrackCandidate({
          reqTitle: cleanTitle || workingTitle,
          reqArtists: parsedArtists,
          reqIsLabelOnly,
          expectedDurationSec,
          candTitle: detailTitle,
          candArtist: detailArtist || candidate.item?.singers || '',
          candDurationSec: detailDur,
        });
        if (verifiedScore < 60) continue;

        const authRes = await fetch(
          `https://www.jiosaavn.com/api.php?__call=song.generateAuthToken&url=${encodeURIComponent(encUrl)}&bitrate=320&api_version=4&_format=json&ctx=web6dot0&_marker=0`,
          {
            headers: { 'User-Agent': 'Mozilla/5.0' },
            signal: AbortSignal.timeout(5000),
          }
        );
        if (!authRes.ok) continue;
        const authJson = (await authRes.json()) as any;
        const authUrl: string | undefined = authJson?.auth_url;
        if (!authUrl) continue;

        const cleanOutTitle = decodeHtmlEntities(detailTitle);
        const cleanOutArtist = decodeHtmlEntities(
          String(songDetail?.primary_artists || primaryArtist || 'Auronix')
        )
          .split(',')[0]
          .trim();

        const safeBaseName = `${cleanOutTitle} - ${cleanOutArtist}`
          .replace(/[^\w\s-]/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 80);

        const permaUrl: string | undefined =
          typeof songDetail?.perma_url === 'string'
            ? songDetail.perma_url
            : typeof candidate.item?.perma_url === 'string'
              ? candidate.item.perma_url
              : undefined;

        return {
          url: authUrl,
          permaUrl,
          safeBaseName: safeBaseName || 'track',
          matchedTitle: cleanOutTitle,
          matchedArtist: cleanOutArtist,
          source: 'jiosaavn',
          sourceExt: 'm4a',
        };
      }
    } catch {
      // Try next query candidate
    }
  }

  // 2. Secondary exact-match check on Audius (handles verified electronic/indie originals)
  try {
    const audiusQuery = `${cleanTitle} ${primaryArtist}`.trim();
    const audiusRes = await fetch(
      `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(audiusQuery)}&limit=8`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (audiusRes.ok) {
      const audiusJson = (await audiusRes.json()) as any;
      const items = Array.isArray(audiusJson?.data) ? audiusJson.data : [];
      for (const item of items) {
        if (!item?.is_streamable || !item?.id) continue;
        const candTitle = String(item.title || '');
        const candArtist = String(item.user?.name || '');
        const candDur = Number(item.duration || 0);
        const score = scoreTrackCandidate({
          reqTitle: cleanTitle || workingTitle,
          reqArtists: parsedArtists,
          reqIsLabelOnly: false, // Audius must match explicit artist
          expectedDurationSec,
          candTitle,
          candArtist,
          candDurationSec: candDur,
        });
        if (score >= 80) {
          const safeBaseName = `${candTitle} - ${candArtist}`
            .replace(/[^\w\s-]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 80);
          return {
            url: `https://api.audius.co/v1/tracks/${encodeURIComponent(item.id)}/stream`,
            permaUrl: item.permalink ? `https://audius.co${item.permalink}` : undefined,
            safeBaseName: safeBaseName || 'track',
            matchedTitle: candTitle,
            matchedArtist: candArtist,
            source: 'audius',
            sourceExt: 'mp3',
          };
        }
      }
    }
  } catch {
    // Ignore Audius error
  }

  return null;
}

export async function getTrackLyrics(
  videoId: string,
  title: string,
  artist: string,
  durationSec?: number,
  region?: string
): Promise<LyricsPayload> {
  const cleanTitle = cleanTrackTitle(title);
  const primaryArtist = artist.split(',')[0].split('&')[0].trim();

  if (cleanTitle && primaryArtist) {
    try {
      const url = new URL('https://lrclib.net/api/get');
      url.searchParams.set('track_name', cleanTitle);
      url.searchParams.set('artist_name', primaryArtist);
      if (durationSec && durationSec > 0) {
        url.searchParams.set('duration', String(Math.round(durationSec)));
      }
      const res = await fetch(url.toString(), {
        headers: { 'User-Agent': 'Auronix/1.0 (Piyush Singh / Senpai Ronzai)' },
        signal: AbortSignal.timeout(4500),
      });
      if (res.ok) {
        const data = (await res.json()) as any;
        if (data?.syncedLyrics) {
          const lines = parseLrc(data.syncedLyrics);
          if (lines.length > 0) {
            return {
              source: 'lrclib-synced',
              synced: true,
              lines,
              plainText: data.plainLyrics || lines.map((l) => l.text).join('\n'),
              attribution: 'Synced lyrics via LRCLIB',
            };
          }
        }
        if (data?.plainLyrics) {
          return {
            source: 'lrclib-plain',
            synced: false,
            lines: [],
            plainText: data.plainLyrics,
            attribution: 'Lyrics via LRCLIB',
          };
        }
      }
    } catch {
      // Proceed to LRCLIB search
    }

    try {
      const searchUrl = new URL('https://lrclib.net/api/search');
      searchUrl.searchParams.set('q', `${cleanTitle} ${primaryArtist}`);
      const res = await fetch(searchUrl.toString(), {
        headers: { 'User-Agent': 'Auronix/1.0 (Piyush Singh / Senpai Ronzai)' },
        signal: AbortSignal.timeout(4500),
      });
      if (res.ok) {
        const items = (await res.json()) as any[];
        if (Array.isArray(items) && items.length > 0) {
          const withSynced = items.find((i) => Boolean(i?.syncedLyrics));
          if (withSynced) {
            const lines = parseLrc(withSynced.syncedLyrics);
            if (lines.length > 0) {
              return {
                source: 'lrclib-synced',
                synced: true,
                lines,
                plainText: withSynced.plainLyrics || lines.map((l) => l.text).join('\n'),
                attribution: 'Synced lyrics via LRCLIB',
              };
            }
          }
          const withPlain = items.find((i) => Boolean(i?.plainLyrics));
          if (withPlain) {
            return {
              source: 'lrclib-plain',
              synced: false,
              lines: [],
              plainText: withPlain.plainLyrics,
              attribution: 'Lyrics via LRCLIB',
            };
          }
        }
      }
    } catch {
      // Proceed to YouTube Music lyrics
    }
  }

  try {
    const yt = await getInnertube(region);
    const ytLyrics = (await yt.music.getLyrics(videoId)) as any;
    const text = ytLyrics?.description?.text;
    if (text && typeof text === 'string' && text.trim().length > 0) {
      return {
        source: 'ytmusic',
        synced: false,
        lines: [],
        plainText: text.trim(),
        attribution: ytLyrics?.footer?.text || 'Lyrics via YouTube Music',
      };
    }
  } catch {
    // No lyrics found
  }

  return {
    source: 'none',
    synced: false,
    lines: [],
    plainText: '',
  };
}
