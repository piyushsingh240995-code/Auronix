export type MediaKind = 'song' | 'video' | 'album' | 'artist' | 'playlist' | 'mood';

export interface MusicArtistRef {
  name: string;
  id?: string;
}

export interface MusicAlbumRef {
  name: string;
  id?: string;
}

export interface TrackItem {
  videoId: string;
  title: string;
  artists: MusicArtistRef[];
  artistText: string;
  album?: MusicAlbumRef;
  durationText: string;
  durationSec: number;
  thumbnail: string;
  isVideo?: boolean;
  subtitle?: string;
}

export interface BrowseCardItem {
  id: string;
  kind: MediaKind;
  title: string;
  subtitle: string;
  thumbnail: string;
  videoId?: string;
  browseId?: string;
  params?: string;
  durationText?: string;
  durationSec?: number;
  artists?: MusicArtistRef[];
}

export interface HomeSection {
  id: string;
  title: string;
  strapline?: string;
  layout: 'carousel' | 'list' | 'moods';
  items: BrowseCardItem[];
}

export interface HomeResponse {
  region: string;
  sections: HomeSection[];
}

export interface SearchResponse {
  query: string;
  filter: string;
  songs: TrackItem[];
  videos: TrackItem[];
  albums: BrowseCardItem[];
  artists: BrowseCardItem[];
  playlists: BrowseCardItem[];
}

export interface AlbumDetail {
  id: string;
  title: string;
  artistText: string;
  year?: string;
  trackCount?: string;
  durationText?: string;
  description?: string;
  thumbnail: string;
  tracks: TrackItem[];
}

export interface PlaylistDetail {
  id: string;
  title: string;
  author?: string;
  trackCount?: string;
  description?: string;
  thumbnail: string;
  tracks: TrackItem[];
}

export interface ArtistDetail {
  id: string;
  name: string;
  subscribers?: string;
  description?: string;
  thumbnail: string;
  topSongs: TrackItem[];
  albums: BrowseCardItem[];
  singles: BrowseCardItem[];
  relatedArtists: BrowseCardItem[];
}

export interface LyricLine {
  timeSec: number;
  text: string;
}

export interface LyricsPayload {
  source: 'lrclib-synced' | 'lrclib-plain' | 'ytmusic' | 'none';
  synced: boolean;
  lines: LyricLine[];
  plainText: string;
  attribution?: string;
}

export interface UserPlaylist {
  id: string;
  name: string;
  description: string;
  cover?: string;
  createdAt: number;
  tracks: TrackItem[];
}

export interface EqPreset {
  id: string;
  name: string;
  description: string;
  playbackRate: number;
  bassLabel: string;
  warmthLabel: string;
}

export type RepeatMode = 'off' | 'all' | 'one';

export type DownloadFormat = 'mp3' | 'mp4' | 'm4a' | 'flac';

export interface DownloadedTrackMeta {
  id: string; // `${videoId}::${format}`
  videoId: string;
  format: DownloadFormat;
  filename: string;
  sizeBytes: number;
  downloadedAt: number;
  track: TrackItem;
}

export interface ListenTogetherParticipant {
  id: string;
  name: string;
  isHost: boolean;
  joinedAt: number;
}

export interface ListenTogetherRoomState {
  code: string;
  hostId: string;
  participants: ListenTogetherParticipant[];
  track: TrackItem | null;
  isPlaying: boolean;
  positionSec: number;
  updatedAt: number;
}

export interface ListenTogetherChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: number;
  kind: 'chat' | 'system';
}
