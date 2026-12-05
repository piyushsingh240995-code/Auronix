import type { EqPreset, TrackItem, UserPlaylist } from '../types/music';

const KEYS = {
  LIKED: 'ronzaimusic_liked_v1',
  HISTORY: 'ronzaimusic_history_v1',
  PLAYLISTS: 'ronzaimusic_playlists_v1',
  SEARCH_HISTORY: 'ronzaimusic_searches_v1',
  SETTINGS: 'ronzaimusic_settings_v1',
};

export type UiStyleId =
  | 'clean'
  | 'liquid-glass'
  | 'neumorphism'
  | 'obsidian'
  | 'prism';

export interface UiStyleOption {
  id: UiStyleId;
  name: string;
  shortName: string;
  tagline: string;
  previewBg: string;
  previewAccent: string;
  usesBlur: boolean;
}

export const UI_STYLES: UiStyleOption[] = [
  {
    id: 'clean',
    name: 'Basic Clean',
    shortName: 'Basic',
    tagline: 'Crisp solid surfaces · Ultra-lightweight & razor fast',
    previewBg: 'linear-gradient(135deg, #22232a 0%, #151519 100%)',
    previewAccent: '#FA243C',
    usesBlur: false,
  },
  {
    id: 'liquid-glass',
    name: 'Liquid Glass',
    shortName: 'Glass',
    tagline: 'iOS 26 specular frost · Optical rims & capsule depth',
    previewBg: 'linear-gradient(135deg, #27344f 0%, #1a2134 55%, #3d1d34 100%)',
    previewAccent: '#38BDF8',
    usesBlur: true,
  },
  {
    id: 'neumorphism',
    name: 'Neumorphism',
    shortName: 'Neumorph',
    tagline: 'Soft 3D extruded pillows & tactile pressed wells',
    previewBg: 'linear-gradient(135deg, #292e3b 0%, #1c202a 100%)',
    previewAccent: '#F43F5E',
    usesBlur: false,
  },
  {
    id: 'obsidian',
    name: 'Obsidian Satin',
    shortName: 'Obsidian',
    tagline: 'Pure AMOLED midnight · High-contrast hairline luxury',
    previewBg: 'linear-gradient(135deg, #101015 0%, #040406 100%)',
    previewAccent: '#FA243C',
    usesBlur: false,
  },
  {
    id: 'prism',
    name: 'Vivid Prism',
    shortName: 'Prism',
    tagline: 'Ambient aurora gradients with satin jewel panels',
    previewBg: 'linear-gradient(135deg, #241638 0%, #0f1b2d 52%, #2c1022 100%)',
    previewAccent: '#A855F7',
    usesBlur: false,
  },
];

export interface AppSettings {
  region: string;
  theme: 'dark' | 'light';
  uiStyle: UiStyleId;
  liquidGlass: boolean;
  sponsorBlock: boolean;
  autoRadio: boolean;
  eqPresetId: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  region: 'IN',
  theme: 'dark',
  uiStyle: 'liquid-glass',
  liquidGlass: true,
  sponsorBlock: true,
  autoRadio: true,
  eqPresetId: 'studio',
};

export const EQ_PRESETS: EqPreset[] = [
  {
    id: 'studio',
    name: 'Studio Flat',
    description: 'Native tempo and uncolored studio playback',
    playbackRate: 1.0,
    bassLabel: '0 dB',
    warmthLabel: 'Native',
  },
  {
    id: 'late-night',
    name: 'Late Night',
    description: 'Relaxed 0.92x cadence',
    playbackRate: 0.92,
    bassLabel: '+2 dB',
    warmthLabel: 'Warm',
  },
  {
    id: 'slowed-reverb',
    name: 'Slowed',
    description: 'Deep 0.85x atmospheric tempo',
    playbackRate: 0.85,
    bassLabel: '+4 dB',
    warmthLabel: 'Deep',
  },
  {
    id: 'upbeat-boost',
    name: 'Boost',
    description: 'Crisp 1.1x tempo',
    playbackRate: 1.1,
    bassLabel: '+2 dB',
    warmthLabel: 'Crisp',
  },
];

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLikedTracks(): TrackItem[] {
  return safeRead<TrackItem[]>(KEYS.LIKED, []);
}

export function saveLikedTracks(tracks: TrackItem[]): void {
  safeWrite(KEYS.LIKED, tracks);
}

export function loadHistoryTracks(): TrackItem[] {
  return safeRead<TrackItem[]>(KEYS.HISTORY, []);
}

export function saveHistoryTracks(tracks: TrackItem[]): void {
  safeWrite(KEYS.HISTORY, tracks.slice(0, 60));
}

export function loadUserPlaylists(): UserPlaylist[] {
  const list = safeRead<UserPlaylist[]>(KEYS.PLAYLISTS, [
    {
      id: 'senpai-favorites',
      name: 'Favorites Mix',
      description: 'Saved tracks in your personal library',
      createdAt: 1700000000000,
      tracks: [],
    },
  ]);
  // Clean out any legacy local asset paths
  return list.map((p) =>
    p.cover && p.cover.startsWith('/src/assets/')
      ? { ...p, cover: p.tracks[0]?.thumbnail || undefined }
      : p
  );
}

export function saveUserPlaylists(playlists: UserPlaylist[]): void {
  safeWrite(KEYS.PLAYLISTS, playlists);
}

export function loadSearchHistory(): string[] {
  return safeRead<string[]>(KEYS.SEARCH_HISTORY, [
    'Arijit Singh',
    'The Weeknd',
    'YOASOBI',
    'AP Dhillon',
    'Pritam',
  ]);
}

export function saveSearchHistory(queries: string[]): void {
  safeWrite(KEYS.SEARCH_HISTORY, queries.slice(0, 10));
}

const VALID_STYLES = new Set<UiStyleId>([
  'clean',
  'liquid-glass',
  'neumorphism',
  'obsidian',
  'prism',
]);

export function loadSettings(): AppSettings {
  const stored = safeRead<Partial<AppSettings>>(KEYS.SETTINGS, {});
  const merged = { ...DEFAULT_SETTINGS, ...stored };
  if (!merged.uiStyle || !VALID_STYLES.has(merged.uiStyle)) {
    merged.uiStyle = merged.liquidGlass ? 'liquid-glass' : 'clean';
  }
  merged.liquidGlass = merged.uiStyle === 'liquid-glass';
  return merged;
}

export function saveSettings(settings: AppSettings): void {
  safeWrite(KEYS.SETTINGS, {
    ...settings,
    liquidGlass: settings.uiStyle === 'liquid-glass',
  });
}
