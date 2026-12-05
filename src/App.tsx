import {
  ChevronLeft,
  Disc3,
  FolderHeart,
  HardDriveDownload,
  Heart,
  History,
  Home,
  LayoutGrid,
  LogIn,
  Menu,
  Mic2,
  Palette,
  Plus,
  Radio,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APPLE_EASE, APPLE_SPRING, SNAPPY_SPRING } from './utils/motionPresets';
import { CoverArt } from './components/CoverArt';
import {
  AlbumOrPlaylistView,
  ArtistView,
  CreditsSettingsView,
  DownloadsView,
  LibraryView,
  PlaylistsHubView,
} from './components/DetailViews';
import { HomeView } from './components/HomeView';
import { ListenTogetherView } from './components/ListenTogetherView';
import { LyricsView } from './components/LyricsView';
import {
  AccountModal,
  DownloadFormatModal,
  PlaylistModals,
  QueueDrawer,
  StylePickerModal,
} from './components/Modals';
import {
  DesktopAppleToolbar,
  MobileLiquidDock,
  MobileMiniPlayer,
} from './components/PlayerBar';
import { SearchView } from './components/SearchView';
import {
  deleteCloudPlaylist,
  loadCloudLikedTracks,
  loadCloudPlaylists,
  loadCloudSettings,
  saveCloudPlaylist,
  saveCloudSettings,
  setCloudLikedTrack,
  useFirebaseAuth,
} from './contexts/FirebaseAuthContext';
import { useListenTogether, type RemoteSyncPayload } from './hooks/useListenTogether';
import { useUnifiedPlayer } from './hooks/useUnifiedPlayer';
import type {
  AlbumDetail,
  ArtistDetail,
  BrowseCardItem,
  DownloadFormat,
  DownloadedTrackMeta,
  HomeSection,
  LyricsPayload,
  PlaylistDetail,
  RepeatMode,
  TrackItem,
  UserPlaylist,
} from './types/music';
import {
  deleteDownloadedTrack,
  getDownloadedRecord,
  listDownloadedTracksMeta,
  saveDownloadedTrack,
} from './utils/downloadStore';
import {
  EQ_PRESETS,
  UI_STYLES,
  loadHistoryTracks,
  loadLikedTracks,
  loadSearchHistory,
  loadSettings,
  loadUserPlaylists,
  saveHistoryTracks,
  saveLikedTracks,
  saveSearchHistory,
  saveSettings,
  saveUserPlaylists,
  type AppSettings,
  type UiStyleId,
} from './utils/libraryStorage';

type RouteState =
  | { view: 'home' }
  | { view: 'search'; query?: string; nonce?: number }
  | { view: 'lyrics' }
  | { view: 'listen-together' }
  | { view: 'library' }
  | { view: 'liked' }
  | { view: 'downloads' }
  | { view: 'history' }
  | { view: 'credits' }
  | { view: 'user-playlist'; id: string }
  | { view: 'album'; id: string }
  | { view: 'yt-playlist'; id: string }
  | { view: 'artist'; id: string };

export default function App() {
  const [inviteRoomCode] = useState<string>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('room') || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8);
    } catch {
      return '';
    }
  });

  const [routeStack, setRouteStack] = useState<RouteState[]>(() =>
    inviteRoomCode.length === 8
      ? [{ view: 'home' }, { view: 'listen-together' }]
      : [{ view: 'home' }]
  );
  const currentRoute = routeStack[routeStack.length - 1];

  const { user, signingIn, authError, signInWithGoogle, logout } = useFirebaseAuth();
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [stylePickerOpen, setStylePickerOpen] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Global search state shared across desktop sidebar search and mobile header search
  const [headerQuery, setHeaderQuery] = useState('');
  const [headerSuggestions, setHeaderSuggestions] = useState<string[]>([]);
  const [showHeaderDropdown, setShowHeaderDropdown] = useState(false);
  const desktopSearchRef = useRef<HTMLDivElement | null>(null);
  const mobileSearchRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktop = desktopSearchRef.current?.contains(target);
      const inMobile = mobileSearchRef.current?.contains(target);
      if (!inDesktop && !inMobile) {
        setShowHeaderDropdown(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    const trimmed = headerQuery.trim();
    if (trimmed.length < 2) {
      setHeaderSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      fetch(`/api/music/suggestions?q=${encodeURIComponent(trimmed)}&region=${encodeURIComponent(settings.region)}`)
        .then((r) => r.json())
        .then((d) => setHeaderSuggestions(Array.isArray(d?.suggestions) ? d.suggestions : []))
        .catch(() => setHeaderSuggestions([]));
    }, 200);
    return () => window.clearTimeout(timer);
  }, [headerQuery, settings.region]);

  // Sync dark theme & sorted UI Effect classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');

    UI_STYLES.forEach((styleOpt) => {
      root.classList.remove(`style-${styleOpt.id}`);
    });
    root.classList.add(`style-${settings.uiStyle}`);

    if (settings.uiStyle === 'liquid-glass') root.classList.add('liquid-glass');
    else root.classList.remove('liquid-glass');

    saveSettings(settings);
  }, [settings]);

  // Cloud hydration on Firebase Google Sign-In
  const hydratedUidRef = useRef<string | null>(null);
  useEffect(() => {
    if (!user) {
      hydratedUidRef.current = null;
      return;
    }
    if (hydratedUidRef.current === user.uid) return;
    hydratedUidRef.current = user.uid;

    void (async () => {
      try {
        const [cloudSettings, cloudPlaylists, cloudLiked] = await Promise.all([
          loadCloudSettings(user.uid),
          loadCloudPlaylists(user.uid),
          loadCloudLikedTracks(user.uid),
        ]);

        if (cloudSettings) {
          setSettings((prev) => {
            const keepCustomStyle =
              prev.uiStyle === 'neumorphism' ||
              prev.uiStyle === 'obsidian' ||
              prev.uiStyle === 'prism';
            const syncedStyle: UiStyleId = keepCustomStyle
              ? prev.uiStyle
              : cloudSettings.liquidGlass
                ? 'liquid-glass'
                : 'clean';
            return {
              ...prev,
              ...cloudSettings,
              uiStyle: syncedStyle,
              liquidGlass: syncedStyle === 'liquid-glass',
            };
          });
        } else {
          void saveCloudSettings(user.uid, settings);
        }

        if (cloudPlaylists.length > 0) {
          setPlaylists((prev) => {
            const byId = new Map<string, UserPlaylist>();
            cloudPlaylists.forEach((p) => byId.set(p.id, p));
            prev.forEach((localPl) => {
              const existing = byId.get(localPl.id);
              if (!existing) {
                byId.set(localPl.id, localPl);
                void saveCloudPlaylist(user.uid, localPl);
              } else if (existing.tracks.length === 0 && localPl.tracks.length > 0) {
                byId.set(localPl.id, localPl);
                void saveCloudPlaylist(user.uid, localPl);
              }
            });
            const merged = Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
            saveUserPlaylists(merged);
            return merged;
          });
        } else {
          setPlaylists((prev) => {
            prev.forEach((pl) => void saveCloudPlaylist(user.uid, pl));
            return prev;
          });
        }

        if (cloudLiked.length > 0) {
          setLikedTracks((prev) => {
            const byVid = new Map<string, TrackItem>();
            cloudLiked.forEach((t) => byVid.set(t.videoId, t));
            prev.forEach((t) => {
              if (!byVid.has(t.videoId)) {
                byVid.set(t.videoId, t);
                void setCloudLikedTrack(user.uid, t, true);
              }
            });
            const merged = Array.from(byVid.values());
            saveLikedTracks(merged);
            return merged;
          });
        } else {
          setLikedTracks((prev) => {
            prev.forEach((t) => void setCloudLikedTrack(user.uid, t, true));
            return prev;
          });
        }
      } catch {
        // Handled cleanly via FirebaseError handler
      }
    })();
  }, [settings, user]);

  const updateSettings = useCallback(
    (updater: AppSettings | ((prev: AppSettings) => AppSettings)) => {
      setSettings((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (user) {
          void saveCloudSettings(user.uid, next);
        }
        return next;
      });
    },
    [user]
  );

  const handleSelectUiStyle = useCallback(
    (styleId: UiStyleId) => {
      updateSettings((s) => ({
        ...s,
        uiStyle: styleId,
        liquidGlass: styleId === 'liquid-glass',
      }));
      const found = UI_STYLES.find((u) => u.id === styleId);
      if (found) showToast(`UI Effect: ${found.name}`);
    },
    [showToast, updateSettings]
  );

  const activeStyleMeta = useMemo(
    () => UI_STYLES.find((s) => s.id === settings.uiStyle) || UI_STYLES[0],
    [settings.uiStyle]
  );

  // Home feed state
  const [homeSections, setHomeSections] = useState<HomeSection[]>([]);
  const [homeLoading, setHomeLoading] = useState(true);
  const [homeError, setHomeError] = useState<string | null>(null);

  const fetchHome = useCallback(async (region: string) => {
    setHomeLoading(true);
    setHomeError(null);
    try {
      const res = await fetch(`/api/music/home?region=${encodeURIComponent(region)}`);
      if (!res.ok) throw new Error('Failed to load YouTube Music feed');
      const data = await res.json();
      setHomeSections(Array.isArray(data?.sections) ? data.sections : []);
    } catch (err: any) {
      setHomeError(err?.message || 'Unable to connect to YouTube Music');
    } finally {
      setHomeLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHome(settings.region);
  }, [fetchHome, settings.region]);

  // Detail route data
  const [detailLoading, setDetailLoading] = useState(false);
  const [albumData, setAlbumData] = useState<AlbumDetail | null>(null);
  const [playlistData, setPlaylistData] = useState<PlaylistDetail | null>(null);
  const [artistData, setArtistData] = useState<ArtistDetail | null>(null);

  // Library & Offline Downloads state
  const [likedTracks, setLikedTracks] = useState<TrackItem[]>(() => loadLikedTracks());
  const [historyTracks, setHistoryTracks] = useState<TrackItem[]>(() => loadHistoryTracks());
  const [playlists, setPlaylists] = useState<UserPlaylist[]>(() => loadUserPlaylists());
  const [searchHistory, setSearchHistory] = useState<string[]>(() => loadSearchHistory());
  const [downloadedTracks, setDownloadedTracks] = useState<DownloadedTrackMeta[]>([]);

  useEffect(() => {
    listDownloadedTracksMeta().then(setDownloadedTracks);
  }, []);

  const likedIds = useMemo(() => new Set(likedTracks.map((t) => t.videoId)), [likedTracks]);
  const downloadedIds = useMemo(
    () => new Set(downloadedTracks.map((d) => d.videoId)),
    [downloadedTracks]
  );

  // Modals & Video Stage Position
  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);
  const [pickerTrack, setPickerTrack] = useState<TrackItem | null>(null);
  const [downloadModalTrack, setDownloadModalTrack] = useState<TrackItem | null>(null);
  const [downloadingFormat, setDownloadingFormat] = useState<DownloadFormat | null>(null);
  const [queueOpen, setQueueOpen] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [videoSlotRect, setVideoSlotRect] = useState<DOMRect | null>(null);

  // Queue & Playback state
  const [queue, setQueue] = useState<TrackItem[]>([]);
  const [queueIndex, setQueueIndex] = useState(-1);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [loadingRadio, setLoadingRadio] = useState(false);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);
  const sleepTimerRef = useRef<number | null>(null);

  const currentTrack = queueIndex >= 0 && queueIndex < queue.length ? queue[queueIndex] : null;
  const activeEq = useMemo(
    () => EQ_PRESETS.find((e) => e.id === settings.eqPresetId) || EQ_PRESETS[0],
    [settings.eqPresetId]
  );

  // Lyrics state
  const [lyrics, setLyrics] = useState<LyricsPayload>({
    source: 'none',
    synced: false,
    lines: [],
    plainText: '',
  });
  const [loadingLyrics, setLoadingLyrics] = useState(false);

  useEffect(() => {
    if (!currentTrack) return;
    let cancelled = false;
    setLoadingLyrics(true);
    const params = new URLSearchParams({
      videoId: currentTrack.videoId,
      title: currentTrack.title,
      artist: currentTrack.artistText,
      duration: String(currentTrack.durationSec || 0),
      region: settings.region,
    });
    fetch(`/api/music/lyrics?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setLyrics(data);
      })
      .catch(() => {
        if (!cancelled) setLyrics({ source: 'none', synced: false, lines: [], plainText: '' });
      })
      .finally(() => {
        if (!cancelled) setLoadingLyrics(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentTrack, settings.region]);

  const playerControlRef = useRef<{
    loadTrack: (t: TrackItem, preferredDownloadId?: string, startAtSec?: number, autoplay?: boolean) => void;
    seekTo: (s: number) => void;
    togglePlay: () => void;
  } | null>(null);

  const recordHistory = useCallback((track: TrackItem) => {
    setHistoryTracks((prev) => {
      const next = [track, ...prev.filter((t) => t.videoId !== track.videoId)].slice(0, 60);
      saveHistoryTracks(next);
      return next;
    });
  }, []);

  const populateUpNext = useCallback(
    async (seedTrack: TrackItem, replaceRest = false) => {
      setLoadingRadio(true);
      try {
        const res = await fetch(
          `/api/music/upnext/${encodeURIComponent(seedTrack.videoId)}?region=${encodeURIComponent(settings.region)}`
        );
        const data = await res.json();
        const related = Array.isArray(data?.tracks) ? (data.tracks as TrackItem[]) : [];
        if (related.length > 0) {
          setQueue((prev) => {
            const seen = new Set(prev.slice(0, queueIndex + 1).map((t) => t.videoId));
            const filtered = related.filter((t) => !seen.has(t.videoId));
            if (replaceRest) return [seedTrack, ...filtered];
            return [...prev, ...filtered];
          });
          showToast('Updated Up Next radio queue');
        }
      } catch {
        // Ignore
      } finally {
        setLoadingRadio(false);
      }
    },
    [queueIndex, settings.region, showToast]
  );

  const playAtIndex = useCallback(
    (idx: number, targetQueue?: TrackItem[]) => {
      const list = targetQueue || queue;
      if (idx < 0 || idx >= list.length) return;
      const track = list[idx];
      setQueueIndex(idx);
      recordHistory(track);
      playerControlRef.current?.loadTrack(track);
    },
    [queue, recordHistory]
  );

  const handleNext = useCallback(async () => {
    if (queue.length === 0) return;
    if (repeat === 'one' && currentTrack) {
      playerControlRef.current?.seekTo(0);
      playerControlRef.current?.loadTrack(currentTrack);
      return;
    }
    if (shuffle && queue.length > 1) {
      let rand = Math.floor(Math.random() * queue.length);
      if (rand === queueIndex) rand = (rand + 1) % queue.length;
      playAtIndex(rand);
      return;
    }
    if (queueIndex + 1 < queue.length) {
      playAtIndex(queueIndex + 1);
      return;
    }
    if (repeat === 'all') {
      playAtIndex(0);
      return;
    }
    if (settings.autoRadio && currentTrack) {
      setLoadingRadio(true);
      try {
        const res = await fetch(
          `/api/music/upnext/${encodeURIComponent(currentTrack.videoId)}?region=${encodeURIComponent(settings.region)}`
        );
        const data = await res.json();
        const related = Array.isArray(data?.tracks) ? (data.tracks as TrackItem[]) : [];
        if (related.length > 0) {
          const nextQueue = [...queue, ...related.filter((r) => !queue.some((q) => q.videoId === r.videoId))];
          setQueue(nextQueue);
          if (queueIndex + 1 < nextQueue.length) {
            playAtIndex(queueIndex + 1, nextQueue);
          }
        }
      } catch {
        // Ignore
      } finally {
        setLoadingRadio(false);
      }
    }
  }, [currentTrack, playAtIndex, queue, queueIndex, repeat, settings.autoRadio, settings.region, shuffle]);

  const handlePrev = useCallback(() => {
    if (queue.length === 0) return;
    if (queueIndex > 0) {
      playAtIndex(queueIndex - 1);
    } else {
      playerControlRef.current?.seekTo(0);
    }
  }, [playAtIndex, queue.length, queueIndex]);

  const player = useUnifiedPlayer({
    containerId: 'yt-ronzai-player',
    playbackRate: activeEq.playbackRate,
    sponsorBlock: settings.sponsorBlock,
    region: settings.region,
    onTrackEnded: handleNext,
  });

  playerControlRef.current = {
    loadTrack: player.loadTrack,
    seekTo: player.seekTo,
    togglePlay: player.togglePlay,
  };

  // Real-time Listen Together Room Synchronization
  const latestSyncRef = useRef({
    currentTrack,
    isPlaying: player.isPlaying,
    getCurrentTime: player.getCurrentTime,
    loadTrack: player.loadTrack,
    seekTo: player.seekTo,
    play: player.play,
    pause: player.pause,
  });
  latestSyncRef.current = {
    currentTrack,
    isPlaying: player.isPlaying,
    getCurrentTime: player.getCurrentTime,
    loadTrack: player.loadTrack,
    seekTo: player.seekTo,
    play: player.play,
    pause: player.pause,
  };

  const handleRemoteSync = useCallback(
    (payload: RemoteSyncPayload) => {
      const snap = latestSyncRef.current;
      if (!payload.track) {
        if (snap.isPlaying) snap.pause();
        return;
      }

      const targetTrack = payload.track;
      const isDifferentTrack = snap.currentTrack?.videoId !== targetTrack.videoId;

      if (isDifferentTrack) {
        setQueue([targetTrack]);
        setQueueIndex(0);
        recordHistory(targetTrack);
        snap.loadTrack(targetTrack, undefined, payload.positionSec, payload.isPlaying);
        return;
      }

      if (Math.abs(snap.getCurrentTime() - payload.positionSec) > 2.2) {
        snap.seekTo(payload.positionSec);
      }
      if (payload.isPlaying && !snap.isPlaying) {
        snap.play();
      } else if (!payload.isPlaying && snap.isPlaying) {
        snap.pause();
      }
    },
    [recordHistory]
  );

  const listenTogether = useListenTogether({
    onRemoteSync: handleRemoteSync,
    onToast: showToast,
  });

  // Host automatically broadcasts track / play-pause changes + participant join + drift sync
  useEffect(() => {
    if (!listenTogether.room || !listenTogether.isHost) return;
    listenTogether.broadcastHostSync({
      track: currentTrack,
      isPlaying: player.isPlaying,
      positionSec: player.getCurrentTime(),
    });
  }, [
    currentTrack?.videoId,
    player.isPlaying,
    listenTogether.room?.code,
    listenTogether.room?.participants.length,
    listenTogether.isHost,
  ]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!listenTogether.room || !listenTogether.isHost || !player.isPlaying) return;
    const timer = window.setInterval(() => {
      const snap = latestSyncRef.current;
      listenTogether.broadcastHostSync({
        track: snap.currentTrack,
        isPlaying: snap.isPlaying,
        positionSec: snap.getCurrentTime(),
      });
    }, 2500);
    return () => window.clearInterval(timer);
  }, [listenTogether.room?.code, listenTogether.isHost, player.isPlaying]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSyncedSeek = useCallback(
    (sec: number) => {
      player.seekTo(sec);
      if (listenTogether.room && listenTogether.isHost) {
        listenTogether.broadcastHostSync({
          track: currentTrack,
          isPlaying: player.isPlaying,
          positionSec: sec,
        });
      }
    },
    [currentTrack, listenTogether, player]
  );

  const localVideoSlotHostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const host = localVideoSlotHostRef.current;
    if (!host) return;
    host.innerHTML = '';
    if (player.activeMode === 'local' && player.localVideoElement && showVideo) {
      const vid = player.localVideoElement;
      vid.className = 'w-full h-full object-contain bg-black';
      host.appendChild(vid);
    }
  }, [player.activeMode, player.localVideoElement, showVideo]);

  const handleSetSleepTimer = useCallback(
    (mins: number | null) => {
      if (sleepTimerRef.current) {
        window.clearInterval(sleepTimerRef.current);
        sleepTimerRef.current = null;
      }
      setSleepMinutesLeft(mins);
      if (!mins) return;
      showToast(`Sleep timer set for ${mins} min`);
      let remaining = mins;
      sleepTimerRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          if (sleepTimerRef.current) window.clearInterval(sleepTimerRef.current);
          sleepTimerRef.current = null;
          setSleepMinutesLeft(null);
          if (player.isPlaying) player.togglePlay();
        } else {
          setSleepMinutesLeft(remaining);
        }
      }, 60_000);
    },
    [player, showToast]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'Space' && currentTrack) {
        e.preventDefault();
        player.togglePlay();
      } else if (e.code === 'ArrowRight' && currentTrack) {
        player.seekTo(player.getCurrentTime() + 5);
      } else if (e.code === 'ArrowLeft' && currentTrack) {
        player.seekTo(Math.max(0, player.getCurrentTime() - 5));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentTrack, player]);

  const handlePlayTrack = useCallback(
    (track: TrackItem, contextQueue?: TrackItem[]) => {
      if (currentTrack?.videoId === track.videoId) {
        player.togglePlay();
        return;
      }
      if (contextQueue && contextQueue.length > 0) {
        const idx = contextQueue.findIndex((t) => t.videoId === track.videoId);
        const startIdx = idx >= 0 ? idx : 0;
        setQueue(contextQueue);
        setQueueIndex(startIdx);
        recordHistory(track);
        player.loadTrack(track);
      } else {
        setQueue([track]);
        setQueueIndex(0);
        recordHistory(track);
        player.loadTrack(track);
        if (settings.autoRadio) {
          fetch(
            `/api/music/upnext/${encodeURIComponent(track.videoId)}?region=${encodeURIComponent(settings.region)}`
          )
            .then((r) => r.json())
            .then((d) => {
              if (Array.isArray(d?.tracks) && d.tracks.length > 0) {
                setQueue([track, ...d.tracks.filter((x: TrackItem) => x.videoId !== track.videoId)]);
              }
            })
            .catch(() => {});
        }
      }
    },
    [currentTrack?.videoId, player, recordHistory, settings.autoRadio, settings.region]
  );

  const handleShufflePlay = useCallback(
    (tracksToShuffle: TrackItem[]) => {
      if (tracksToShuffle.length === 0) return;
      const shuffled = [...tracksToShuffle];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      setShuffle(true);
      setQueue(shuffled);
      setQueueIndex(0);
      recordHistory(shuffled[0]);
      player.loadTrack(shuffled[0]);
      showToast(`Shuffling ${shuffled.length} tracks`);
    },
    [player, recordHistory, showToast]
  );

  const handleToggleLike = useCallback(
    (track: TrackItem) => {
      setLikedTracks((prev) => {
        const exists = prev.some((t) => t.videoId === track.videoId);
        const next = exists ? prev.filter((t) => t.videoId !== track.videoId) : [track, ...prev];
        saveLikedTracks(next);
        if (user) {
          void setCloudLikedTrack(user.uid, track, !exists);
        }
        showToast(exists ? `Removed "${track.title}" from Liked Songs` : `Saved "${track.title}" to Liked Songs`);
        return next;
      });
    },
    [showToast, user]
  );

  const handleAddToQueue = useCallback(
    (track: TrackItem) => {
      setQueue((prev) => {
        if (prev.length === 0) {
          setQueueIndex(0);
          player.loadTrack(track);
          recordHistory(track);
          return [track];
        }
        return [...prev, track];
      });
      showToast(`Added "${track.title}" to Up Next`);
    },
    [player, recordHistory, showToast]
  );

  const handleDownloadTrack = useCallback((track: TrackItem) => {
    setDownloadModalTrack(track);
  }, []);

  const handleConfirmDownload = useCallback(
    async (track: TrackItem, format: DownloadFormat) => {
      setDownloadingFormat(format);
      showToast(`Preparing ${format.toUpperCase()} for "${track.title}"...`);
      try {
        const params = new URLSearchParams({
          videoId: track.videoId,
          title: track.title,
          artist: track.artistText,
          duration: String(track.durationSec || 0),
          format,
          thumbnail: track.thumbnail || '',
        });
        const res = await fetch(`/api/music/download?${params.toString()}`);
        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          showToast(errJson?.error || `Unable to download ${format.toUpperCase()} for this track`);
          return;
        }
        const blob = await res.blob();
        const headerName = res.headers.get('X-Ronzai-Filename');
        const safeFallback = `${track.title} - ${track.artistText}`
          .replace(/[^\w\s-]/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 80);
        const filename = headerName
          ? decodeURIComponent(headerName)
          : `${safeFallback || 'track'}.${format}`;

        await saveDownloadedTrack({ track, format, filename, blob });
        const refreshed = await listDownloadedTracksMeta();
        setDownloadedTracks(refreshed);

        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);

        showToast(`Saved ${format.toUpperCase()} offline & to device: "${track.title}"`);
        setDownloadModalTrack(null);
      } catch {
        showToast('Download failed — please try again');
      } finally {
        setDownloadingFormat(null);
      }
    },
    [showToast]
  );

  const handlePlayOfflineItem = useCallback(
    (item: DownloadedTrackMeta, list: DownloadedTrackMeta[]) => {
      const idx = list.findIndex((x) => x.id === item.id);
      const trackQueue = list.map((x) => x.track);
      setQueue(trackQueue);
      setQueueIndex(idx >= 0 ? idx : 0);
      recordHistory(item.track);
      player.loadTrack(item.track, item.id);
    },
    [player, recordHistory]
  );

  const handleSaveOfflineCopyToDisk = useCallback(
    async (item: DownloadedTrackMeta) => {
      const rec = await getDownloadedRecord(item.id);
      if (!rec?.blob) {
        showToast('Offline file missing from storage');
        return;
      }
      const url = URL.createObjectURL(rec.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast(`Exported "${item.filename}"`);
    },
    [showToast]
  );

  const handleDeleteOfflineItem = useCallback(
    async (id: string) => {
      await deleteDownloadedTrack(id);
      const refreshed = await listDownloadedTracksMeta();
      setDownloadedTracks(refreshed);
      showToast('Removed offline copy');
    },
    [showToast]
  );

  const handleDownloadLyrics = useCallback(() => {
    if (!currentTrack) return;
    let content = lyrics.plainText;
    let ext = 'txt';
    if (lyrics.synced && lyrics.lines.length > 0) {
      content = lyrics.lines
        .map((l) => {
          const min = Math.floor(l.timeSec / 60);
          const sec = (l.timeSec % 60).toFixed(2).padStart(5, '0');
          return `[${String(min).padStart(2, '0')}:${sec}] ${l.text}`;
        })
        .join('\n');
      ext = 'lrc';
    }
    if (!content) return;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${currentTrack.title}.${ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`Saved ${ext.toUpperCase()} lyrics for "${currentTrack.title}"`);
  }, [currentTrack, lyrics, showToast]);

  const navigateTo = useCallback((next: RouteState) => {
    setRouteStack((prev) => [...prev, next]);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, []);

  const replaceRoot = useCallback((next: RouteState) => {
    setRouteStack((prev) => {
      const cur = prev[prev.length - 1];
      if (cur?.view === next.view) return prev;
      return [next];
    });
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, []);

  const goBack = useCallback(() => {
    setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{ view: 'home' }]));
  }, []);

  const triggerGlobalSearch = useCallback(
    (q: string) => {
      const clean = q.trim();
      if (!clean) return;
      setHeaderQuery(clean);
      setShowHeaderDropdown(false);
      navigateTo({ view: 'search', query: clean, nonce: Date.now() });
    },
    [navigateTo]
  );

  const openAlbum = useCallback(
    async (id: string) => {
      navigateTo({ view: 'album', id });
      setDetailLoading(true);
      try {
        const res = await fetch(`/api/music/album/${encodeURIComponent(id)}?region=${settings.region}`);
        const data = await res.json();
        setAlbumData(data);
      } catch {
        setAlbumData(null);
      } finally {
        setDetailLoading(false);
      }
    },
    [navigateTo, settings.region]
  );

  const openPlaylist = useCallback(
    async (id: string) => {
      navigateTo({ view: 'yt-playlist', id });
      setDetailLoading(true);
      try {
        const res = await fetch(`/api/music/playlist/${encodeURIComponent(id)}?region=${settings.region}`);
        const data = await res.json();
        setPlaylistData(data);
      } catch {
        setPlaylistData(null);
      } finally {
        setDetailLoading(false);
      }
    },
    [navigateTo, settings.region]
  );

  const openArtist = useCallback(
    async (id?: string, fallbackName?: string) => {
      if (!id) {
        if (fallbackName) triggerGlobalSearch(fallbackName);
        return;
      }
      navigateTo({ view: 'artist', id });
      setDetailLoading(true);
      try {
        const res = await fetch(`/api/music/artist/${encodeURIComponent(id)}?region=${settings.region}`);
        const data = await res.json();
        setArtistData(data);
      } catch {
        setArtistData(null);
      } finally {
        setDetailLoading(false);
      }
    },
    [navigateTo, settings.region, triggerGlobalSearch]
  );

  const handleCardClick = useCallback(
    (card: BrowseCardItem) => {
      if (card.kind === 'song' || card.kind === 'video') {
        if (card.videoId) {
          handlePlayTrack({
            videoId: card.videoId,
            title: card.title,
            artistText: card.subtitle || 'YouTube Music',
            artists: card.artists || [],
            durationText: card.durationText || 'Full',
            durationSec: card.durationSec || 0,
            thumbnail: card.thumbnail,
            isVideo: card.kind === 'video',
          });
        }
        return;
      }
      if (card.kind === 'album' && (card.browseId || card.id)) {
        openAlbum(card.browseId || card.id);
        return;
      }
      if (card.kind === 'artist' && (card.browseId || card.id)) {
        openArtist(card.browseId || card.id, card.title);
        return;
      }
      if (card.kind === 'playlist' && (card.browseId || card.id)) {
        openPlaylist(card.browseId || card.id);
        return;
      }
      if (card.kind === 'mood') {
        triggerGlobalSearch(`${card.title} hits`);
      }
    },
    [handlePlayTrack, openAlbum, openArtist, openPlaylist, triggerGlobalSearch]
  );

  const suggestedTracks = useMemo(() => {
    const seen = new Set<string>();
    const combined: TrackItem[] = [];
    const pushTrack = (t: TrackItem) => {
      if (!t.videoId || seen.has(t.videoId)) return;
      seen.add(t.videoId);
      combined.push(t);
    };
    likedTracks.forEach(pushTrack);
    historyTracks.forEach(pushTrack);
    homeSections.forEach((sec) => {
      sec.items.forEach((c) => {
        if (c.videoId) {
          pushTrack({
            videoId: c.videoId,
            title: c.title,
            artistText: c.subtitle || 'YouTube Music',
            artists: c.artists || [],
            durationText: c.durationText || 'Full',
            durationSec: c.durationSec || 0,
            thumbnail: c.thumbnail,
            isVideo: c.kind === 'video',
          });
        }
      });
    });
    return combined.slice(0, 24);
  }, [historyTracks, homeSections, likedTracks]);

  // Functional state updaters prevent stale closures so playlists never get overwritten or lost
  const handleCreatePlaylist = useCallback(
    (name: string, description: string, initialTrack?: TrackItem) => {
      const next: UserPlaylist = {
        id: `pl-${Date.now()}`,
        name,
        description,
        cover: initialTrack?.thumbnail,
        createdAt: Date.now(),
        tracks: initialTrack ? [initialTrack] : [],
      };
      setPlaylists((prev) => {
        const updated = [next, ...prev];
        saveUserPlaylists(updated);
        return updated;
      });
      if (user) {
        void saveCloudPlaylist(user.uid, next);
      }
      if (!initialTrack) {
        navigateTo({ view: 'user-playlist', id: next.id });
      }
      showToast(
        initialTrack
          ? `Created "${name}" and added "${initialTrack.title}"`
          : `Created playlist "${name}"`
      );
    },
    [navigateTo, showToast, user]
  );

  const handleAddTrackToPlaylist = useCallback(
    (playlistId: string, track: TrackItem) => {
      setPlaylists((prev) => {
        const updated = prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (pl.tracks.some((t) => t.videoId === track.videoId)) return pl;
          const modified = {
            ...pl,
            cover: pl.cover || track.thumbnail,
            tracks: [...pl.tracks, track],
          };
          if (user) {
            void saveCloudPlaylist(user.uid, modified);
          }
          return modified;
        });
        saveUserPlaylists(updated);
        return updated;
      });
      showToast(`Saved "${track.title}" to playlist`);
    },
    [showToast, user]
  );

  const handleRemoveFromPlaylist = useCallback(
    (playlistId: string, videoId: string) => {
      setPlaylists((prev) => {
        const updated = prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          const modified = { ...pl, tracks: pl.tracks.filter((t) => t.videoId !== videoId) };
          if (user) {
            void saveCloudPlaylist(user.uid, modified);
          }
          return modified;
        });
        saveUserPlaylists(updated);
        return updated;
      });
    },
    [user]
  );

  const handleDeletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => {
        const updated = prev.filter((pl) => pl.id !== playlistId);
        saveUserPlaylists(updated);
        return updated;
      });
      if (user) {
        void deleteCloudPlaylist(user.uid, playlistId);
      }
      if (currentRoute.view === 'user-playlist' && currentRoute.id === playlistId) {
        replaceRoot({ view: 'library' });
      }
      showToast('Playlist deleted');
    },
    [currentRoute, replaceRoot, showToast, user]
  );

  const activeUserPlaylist =
    currentRoute.view === 'user-playlist'
      ? playlists.find((p) => p.id === currentRoute.id)
      : undefined;

  const videoHostStyle = useMemo(() => {
    if (!showVideo || !currentTrack) return undefined;
    if (currentRoute.view === 'lyrics' && videoSlotRect) {
      return {
        position: 'fixed' as const,
        top: `${videoSlotRect.top}px`,
        left: `${videoSlotRect.left}px`,
        width: `${videoSlotRect.width}px`,
        height: `${videoSlotRect.height}px`,
        zIndex: 35,
      };
    }
    return undefined;
  }, [currentRoute.view, currentTrack, showVideo, videoSlotRect]);

  const routeViewKey = useMemo(() => {
    if (currentRoute.view === 'search') {
      return `search-${currentRoute.query || ''}-${currentRoute.nonce || 0}`;
    }
    if ('id' in currentRoute) {
      return `${currentRoute.view}-${currentRoute.id}`;
    }
    return currentRoute.view;
  }, [currentRoute]);

  const handleRetryHome = useCallback(() => {
    void fetchHome(settings.region);
  }, [fetchHome, settings.region]);

  const handleOpenPicker = useCallback((t: TrackItem) => {
    setPickerTrack(t);
  }, []);

  const handleOpenNewPlaylist = useCallback(() => {
    setCreatePlaylistOpen(true);
  }, []);

  const handleOpenLibrary = useCallback(() => {
    navigateTo({ view: 'library' });
  }, [navigateTo]);

  const handleOpenUserPlaylist = useCallback(
    (id: string) => {
      navigateTo({ view: 'user-playlist', id });
    },
    [navigateTo]
  );

  const handleToggleTheme = useCallback(() => {
    updateSettings((s) => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' }));
  }, [updateSettings]);

  const handleOpenStylePicker = useCallback(() => {
    setStylePickerOpen(true);
  }, []);

  const handleOpenListenTogether = useCallback(() => {
    navigateTo({ view: 'listen-together' });
  }, [navigateTo]);

  const handleToggleShuffle = useCallback(() => {
    setShuffle((s) => !s);
  }, []);

  const handleCycleRepeat = useCallback(() => {
    setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'));
  }, []);

  const handleToggleLyrics = useCallback(() => {
    if (currentRoute.view === 'lyrics') goBack();
    else navigateTo({ view: 'lyrics' });
  }, [currentRoute.view, goBack, navigateTo]);

  const handleToggleQueue = useCallback(() => {
    setQueueOpen((q) => !q);
  }, []);

  const handleToggleVideo = useCallback(() => {
    setShowVideo((v) => !v);
  }, []);

  const handleOpenAccount = useCallback(() => {
    setAccountModalOpen(true);
  }, []);

  const handleMobileDockNavigate = useCallback(
    (view: 'home' | 'library' | 'listen-together' | 'search') => {
      replaceRoot({ view });
    },
    [replaceRoot]
  );

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen text-slate-900 dark:text-white flex relative">
      {/* Lightweight Subtle Top Wash (Zero blur-3xl compositing stall) */}
      {currentTrack?.thumbnail && currentRoute.view !== 'lyrics' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 h-56 z-0 bg-gradient-to-b from-[#FA243C]/[0.07] to-transparent dark:from-[#FA243C]/[0.11]"
        />
      )}

      {/* Persistent Media Video Host */}
      <div
        style={videoHostStyle}
        className={
          showVideo && currentTrack
            ? videoHostStyle
              ? 'rounded-2xl overflow-hidden bg-black shadow-2xl'
              : 'fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 w-72 sm:w-88 aspect-video rounded-xl overflow-hidden border border-white/15 bg-black shadow-2xl'
            : 'fixed -bottom-10 -right-10 w-1 h-1 opacity-0 pointer-events-none overflow-hidden'
        }
      >
        <div
          id="yt-ronzai-player"
          className={`w-full h-full ${player.activeMode === 'local' && player.localVideoElement ? 'hidden' : 'block'}`}
        />
        <div
          ref={localVideoSlotHostRef}
          className={`w-full h-full ${player.activeMode === 'local' && player.localVideoElement ? 'block' : 'hidden'}`}
        />
        {showVideo && currentTrack && !videoHostStyle && (
          <button
            type="button"
            onClick={() => setShowVideo(false)}
            className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"
            aria-label="Hide video"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Authentic Apple Music Desktop/Tablet Liquid Glass Sidebar */}
      <aside className="glass-sidebar hidden md:flex flex-col w-56 lg:w-64 shrink-0 h-screen sticky top-0 z-20">
        {/* Brand Header */}
        <div className="h-[58px] px-4 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-[8px] bg-gradient-to-br from-[#FA243C] to-[#D6142A] text-white flex items-center justify-center shrink-0 shadow-md shadow-[#FA243C]/25">
            <Disc3 className="w-4 h-4" />
          </div>
          <span className="font-display text-[17px] font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            Auronix
          </span>
        </div>

        {/* Apple Music Sidebar Search Box */}
        <div ref={desktopSearchRef} className="px-3 pb-3 relative">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              triggerGlobalSearch(headerQuery);
            }}
            className="relative"
          >
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={headerQuery}
              onChange={(e) => {
                setHeaderQuery(e.target.value);
                setShowHeaderDropdown(true);
              }}
              onFocus={() => setShowHeaderDropdown(true)}
              placeholder="Search"
              className="glass-input w-full h-8 pl-8 pr-7 rounded-[8px] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FA243C]"
            />
            {headerQuery && (
              <button
                type="button"
                onClick={() => {
                  setHeaderQuery('');
                  setHeaderSuggestions([]);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </form>

          <AnimatePresence>
            {showHeaderDropdown && headerSuggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: APPLE_EASE }}
                className="glass-modal absolute left-3 right-3 mt-1.5 z-50 rounded-xl overflow-hidden origin-top"
              >
                {headerSuggestions.map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => triggerGlobalSearch(sug)}
                    className="w-full px-3 py-2 text-left text-xs text-slate-700 dark:text-neutral-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Search className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="truncate">{sug}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Navigation Links + Always-Visible Playlists */}
        <nav className="flex-1 overflow-y-auto px-3 py-1 space-y-5">
          <div className="space-y-0.5">
            {[
              { id: 'home', label: 'Home', icon: Home },
              { id: 'search', label: 'Browse', icon: LayoutGrid },
              { id: 'listen-together', label: 'Listen Together', icon: Radio, live: Boolean(listenTogether.room) },
              { id: 'lyrics', label: 'Now Playing', icon: Mic2 },
            ].map((item) => {
              const Icon = item.icon;
              const active = currentRoute.view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => replaceRoot({ view: item.id as any })}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[9px] text-[13.5px] font-medium transition-colors active:scale-[0.98] cursor-pointer ${
                    active
                      ? 'bg-[#FA243C]/12 dark:bg-[#FA243C]/18 text-[#FA243C] font-semibold'
                      : 'text-slate-700 dark:text-neutral-300 hover:bg-black/[0.045] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0 text-[#FA243C]" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.live && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-0.5">
            <p className="px-2.5 pb-1 text-[11px] font-semibold text-slate-400 dark:text-neutral-500">
              Library
            </p>
            {[
              { id: 'library', label: 'All Playlists', icon: FolderHeart, count: playlists.length },
              { id: 'liked', label: 'Liked Songs', icon: Heart, count: likedTracks.length },
              { id: 'downloads', label: 'Downloaded', icon: HardDriveDownload, count: downloadedTracks.length },
              { id: 'history', label: 'Recently Played', icon: History },
              { id: 'credits', label: 'Settings', icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              const active = currentRoute.view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => replaceRoot({ view: item.id as any })}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-[9px] text-[13.5px] font-medium transition-colors active:scale-[0.98] cursor-pointer ${
                    active
                      ? 'bg-[#FA243C]/12 dark:bg-[#FA243C]/18 text-[#FA243C] font-semibold'
                      : 'text-slate-700 dark:text-neutral-300 hover:bg-black/[0.045] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0 text-[#FA243C]" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span
                      className={`font-mono-tabular text-[11px] shrink-0 ml-2 ${
                        active ? 'text-[#FA243C]' : 'text-slate-400 dark:text-neutral-500'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.06]">
            <div className="flex items-center justify-between px-2.5">
              <button
                type="button"
                onClick={() => replaceRoot({ view: 'library' })}
                className="text-[11px] font-semibold text-slate-400 dark:text-neutral-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                Playlists
              </button>
              <button
                type="button"
                onClick={() => setCreatePlaylistOpen(true)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.08] hover:bg-[#FA243C] hover:text-white text-[11px] font-semibold text-slate-600 dark:text-neutral-300 transition-colors cursor-pointer"
                aria-label="Create playlist"
              >
                <Plus className="w-3 h-3" />
                <span>New</span>
              </button>
            </div>

            <div className="space-y-0.5 pb-4">
              {playlists.map((pl) => {
                const active =
                  currentRoute.view === 'user-playlist' && currentRoute.id === pl.id;
                const thumb = pl.cover || pl.tracks[0]?.thumbnail;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => replaceRoot({ view: 'user-playlist', id: pl.id })}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-black/[0.08] dark:bg-white/[0.12] text-[#FA243C] dark:text-white font-semibold'
                        : 'text-slate-700 dark:text-neutral-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <CoverArt
                        src={thumb}
                        alt={pl.name}
                        className="w-6 h-6 shrink-0"
                        roundedClass="rounded-[5px]"
                      />
                      <span className="truncate">{pl.name}</span>
                    </span>
                    <span className="font-mono-tabular text-[11px] text-slate-400 dark:text-neutral-500 shrink-0 ml-2">
                      {pl.tracks.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="mx-3 mb-3 space-y-1.5">
          <button
            type="button"
            onClick={() => setAccountModalOpen(true)}
            className="glass-card w-full p-2 rounded-xl flex items-center gap-2.5 transition-colors text-left cursor-pointer"
          >
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Account'}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-[#FA243C] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                {user ? (user.displayName || 'U').charAt(0).toUpperCase() : 'SR'}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {user ? user.displayName || 'Account Synced' : 'Sign In · Sync'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-neutral-400 truncate">
                Senpai Ronzai (Piyush Singh)
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer (< md) — Includes Full Library & ALL User Playlists */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 md:hidden flex bg-black/65"
          >
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={APPLE_SPRING}
              className="glass-modal w-72 h-full p-4 flex flex-col justify-between overflow-y-auto"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-black/[0.08] dark:border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-[#FA243C] text-white flex items-center justify-center">
                      <Disc3 className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-display text-base font-bold">Auronix</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 active:scale-90 cursor-pointer"
                    aria-label="Close navigation menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-1">
                  {[
                    { id: 'home', label: 'Home', icon: Home },
                    { id: 'search', label: 'Browse & Search', icon: LayoutGrid },
                    { id: 'listen-together', label: 'Listen Together', icon: Radio },
                    { id: 'library', label: `All Playlists (${playlists.length})`, icon: FolderHeart },
                    { id: 'lyrics', label: 'Now Playing & Lyrics', icon: Mic2 },
                    { id: 'liked', label: 'Liked Songs', icon: Heart },
                    { id: 'downloads', label: `Downloaded (${downloadedTracks.length})`, icon: HardDriveDownload },
                    { id: 'history', label: 'Recently Played', icon: History },
                    { id: 'credits', label: 'Account, Credits & Settings', icon: Settings },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = currentRoute.view === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => replaceRoot({ view: item.id as any })}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors active:scale-[0.98] cursor-pointer ${
                          active
                            ? 'bg-black/[0.06] dark:bg-white/[0.1] text-[#FA243C] dark:text-white font-semibold'
                            : 'text-slate-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#FA243C]" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-black/[0.07] dark:border-white/[0.08] space-y-2">
                  <div className="flex items-center justify-between px-2">
                    <span className="text-xs font-semibold text-slate-400 dark:text-neutral-500">
                      Your Playlists
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setCreatePlaylistOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FA243C] text-white text-xs font-semibold active:scale-95 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>New</span>
                    </button>
                  </div>

                  <div className="space-y-1">
                    {playlists.map((pl) => {
                      const active =
                        currentRoute.view === 'user-playlist' && currentRoute.id === pl.id;
                      const thumb = pl.cover || pl.tracks[0]?.thumbnail;
                      return (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => replaceRoot({ view: 'user-playlist', id: pl.id })}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors active:scale-[0.98] cursor-pointer ${
                            active
                              ? 'bg-[#FA243C]/15 text-[#FA243C] font-semibold'
                              : 'text-slate-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/[0.06]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <CoverArt
                              src={thumb}
                              alt={pl.name}
                              className="w-7 h-7 shrink-0"
                              roundedClass="rounded-[6px]"
                            />
                            <span className="truncate">{pl.name}</span>
                          </span>
                          <span className="font-mono-tabular text-[11px] opacity-65 shrink-0 ml-2">
                            {pl.tracks.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-neutral-400 px-2 pt-4">
                Created by Piyush Singh (Senpai Ronzai)
              </p>
            </motion.div>
            <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        {/* Desktop Apple Music Top Transport + LCD Window Toolbar */}
        <DesktopAppleToolbar
          track={currentTrack}
          isPlaying={player.isPlaying}
          isBuffering={player.isBuffering}
          duration={player.duration}
          volume={player.volume}
          isMuted={player.isMuted}
          shuffle={shuffle}
          repeat={repeat}
          isLiked={currentTrack ? likedIds.has(currentTrack.videoId) : false}
          showLyricsView={currentRoute.view === 'lyrics'}
          showQueue={queueOpen}
          showVideo={showVideo}
          statusNote={player.statusNote}
          canGoBack={routeStack.length > 1}
          theme={settings.theme}
          uiStyle={settings.uiStyle}
          inListenRoom={Boolean(listenTogether.room)}
          listenRoomParticipants={listenTogether.room?.participants.length || 0}
          user={user}
          onToggleTheme={handleToggleTheme}
          onOpenStylePicker={handleOpenStylePicker}
          onOpenListenTogether={handleOpenListenTogether}
          onGoBack={goBack}
          onTogglePlay={player.togglePlay}
          onPrev={handlePrev}
          onNext={handleNext}
          onSeek={handleSyncedSeek}
          onVolumeChange={player.setVolume}
          onToggleMute={player.toggleMute}
          onToggleShuffle={handleToggleShuffle}
          onCycleRepeat={handleCycleRepeat}
          onToggleLike={handleToggleLike}
          onOpenPlaylistPicker={handleOpenPicker}
          onDownload={handleDownloadTrack}
          onToggleLyrics={handleToggleLyrics}
          onToggleQueue={handleToggleQueue}
          onToggleVideo={handleToggleVideo}
          onArtistClick={openArtist}
          onOpenAccount={handleOpenAccount}
        />

        {/* Mobile Compact Header (< md) */}
        <header className="glass-toolbar md:hidden sticky top-0 z-30 h-14 px-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-1 rounded-full text-slate-600 dark:text-neutral-300 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            {routeStack.length > 1 && (
              <button
                type="button"
                onClick={goBack}
                className="glass-pill w-8 h-8 rounded-full flex items-center justify-center text-slate-700 dark:text-white cursor-pointer"
                aria-label="Go back"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
          </div>

          <div ref={mobileSearchRef} className="relative flex-1 min-w-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                triggerGlobalSearch(headerQuery);
              }}
              className="relative"
            >
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={headerQuery}
                onChange={(e) => {
                  setHeaderQuery(e.target.value);
                  setShowHeaderDropdown(true);
                }}
                onFocus={() => setShowHeaderDropdown(true)}
                placeholder="Search songs, artists..."
                className="glass-input w-full h-9 pl-8 pr-7 rounded-full text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FA243C]"
              />
              {headerQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setHeaderQuery('');
                    setHeaderSuggestions([]);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            <AnimatePresence>
              {showHeaderDropdown && headerSuggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: APPLE_EASE }}
                  className="glass-modal absolute left-0 right-0 mt-1.5 z-50 rounded-xl overflow-hidden origin-top"
                >
                  {headerSuggestions.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => triggerGlobalSearch(sug)}
                      className="w-full px-3 py-2 text-left text-xs text-slate-700 dark:text-neutral-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Search className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{sug}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleOpenStylePicker}
              className="glass-pill h-9 px-2.5 rounded-full flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-neutral-200 active:scale-95 transition-transform cursor-pointer"
              aria-label="Choose UI Effect"
              title={`UI Style: ${activeStyleMeta.name}`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white/40"
                style={{ backgroundColor: activeStyleMeta.previewAccent }}
              />
              <Palette className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{activeStyleMeta.shortName}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAccount}
              className="w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
              aria-label="Account & Sign In"
            >
              {user ? (
                user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover ring-2 ring-[#FA243C]/60"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#FA243C] text-white text-xs font-bold flex items-center justify-center uppercase">
                    {(user.displayName || 'U').charAt(0)}
                  </div>
                )
              ) : (
                <div className="w-8 h-8 rounded-full bg-[#FA243C] text-white flex items-center justify-center shadow-sm">
                  <LogIn className="w-3.5 h-3.5" />
                </div>
              )}
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="relative z-10 flex-1 px-4 sm:px-6 lg:px-10 pt-6 pb-40 md:pb-12 max-w-[1380px] w-full mx-auto overflow-x-clip">
          <div key={routeViewKey} className="animate-view-enter">
          {currentRoute.view === 'home' && (
            <HomeView
              sections={homeSections}
              loading={homeLoading}
              error={homeError}
              region={settings.region}
              userPlaylists={playlists}
              currentVideoId={currentTrack?.videoId}
              isPlaying={player.isPlaying}
              likedIds={likedIds}
              downloadedIds={downloadedIds}
              onRetry={handleRetryHome}
              onCardClick={handleCardClick}
              onPlayTrack={handlePlayTrack}
              onToggleLike={handleToggleLike}
              onAddToQueue={handleAddToQueue}
              onOpenPlaylistPicker={handleOpenPicker}
              onDownload={handleDownloadTrack}
              onArtistClick={openArtist}
              onOpenUserPlaylist={handleOpenUserPlaylist}
              onOpenNewPlaylist={handleOpenNewPlaylist}
              onOpenLibrary={handleOpenLibrary}
            />
          )}

          {currentRoute.view === 'library' && (
            <PlaylistsHubView
              playlists={playlists}
              likedCount={likedTracks.length}
              downloadsCount={downloadedTracks.length}
              historyCount={historyTracks.length}
              onOpenPlaylist={(id) => navigateTo({ view: 'user-playlist', id })}
              onCreatePlaylist={() => setCreatePlaylistOpen(true)}
              onDeletePlaylist={handleDeletePlaylist}
              onOpenSection={(v) => navigateTo({ view: v })}
            />
          )}

          {currentRoute.view === 'search' && (
            <SearchView
              key={`${currentRoute.query || ''}-${currentRoute.nonce || 0}`}
              initialQuery={currentRoute.query}
              region={settings.region}
              searchHistory={searchHistory}
              currentVideoId={currentTrack?.videoId}
              isPlaying={player.isPlaying}
              likedIds={likedIds}
              downloadedIds={downloadedIds}
              onSearchRecorded={(q) => {
                const updated = [q, ...searchHistory.filter((x) => x !== q)].slice(0, 10);
                setSearchHistory(updated);
                saveSearchHistory(updated);
              }}
              onTriggerSearch={triggerGlobalSearch}
              onClearHistory={() => {
                setSearchHistory([]);
                saveSearchHistory([]);
              }}
              onPlayTrack={handlePlayTrack}
              onToggleLike={handleToggleLike}
              onAddToQueue={handleAddToQueue}
              onOpenPlaylistPicker={(t) => setPickerTrack(t)}
              onDownload={handleDownloadTrack}
              onCardClick={handleCardClick}
              onArtistClick={openArtist}
            />
          )}

          {currentRoute.view === 'listen-together' && (
            <ListenTogetherView
              status={listenTogether.status}
              room={listenTogether.room}
              participantId={listenTogether.participantId}
              isHost={listenTogether.isHost}
              messages={listenTogether.messages}
              error={listenTogether.error}
              initialDisplayName={user?.displayName || ''}
              initialRoomCode={inviteRoomCode}
              onBack={goBack}
              onOpenSettings={() => navigateTo({ view: 'credits' })}
              onConnect={listenTogether.connect}
              onDisconnect={listenTogether.disconnect}
              onCreateRoom={(name) =>
                listenTogether.createRoom(name, {
                  track: currentTrack,
                  isPlaying: player.isPlaying,
                  positionSec: player.getCurrentTime(),
                })
              }
              onJoinRoom={(code, name) => listenTogether.joinRoom(code, name)}
              onLeaveRoom={listenTogether.leaveRoom}
              onResync={listenTogether.manualResync}
              onSendMessage={listenTogether.sendChatMessage}
              onToast={showToast}
            />
          )}

          {currentRoute.view === 'lyrics' && (
            <LyricsView
              track={currentTrack}
              lyrics={lyrics}
              loadingLyrics={loadingLyrics}
              duration={player.duration}
              isPlaying={player.isPlaying}
              isBuffering={player.isBuffering}
              isLiked={currentTrack ? likedIds.has(currentTrack.videoId) : false}
              shuffle={shuffle}
              repeat={repeat}
              showVideo={showVideo}
              activeLocalFormat={player.activeMode === 'local' ? player.localFormat : null}
              eqPreset={activeEq}
              eqPresets={EQ_PRESETS}
              sleepMinutesLeft={sleepMinutesLeft}
              queue={queue}
              queueIndex={queueIndex}
              onVideoSlotRectChange={setVideoSlotRect}
              onSelectQueueIndex={(idx) => playAtIndex(idx)}
              onToggleVideo={() => setShowVideo((v) => !v)}
              onTogglePlay={player.togglePlay}
              onPrev={handlePrev}
              onNext={handleNext}
              onSeek={handleSyncedSeek}
              onToggleLike={handleToggleLike}
              onOpenPlaylistPicker={(t) => setPickerTrack(t)}
              onDownload={handleDownloadTrack}
              onDownloadLyrics={handleDownloadLyrics}
              onToggleShuffle={() => setShuffle((s) => !s)}
              onCycleRepeat={() =>
                setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'))
              }
              onSelectEq={(id) => updateSettings((s) => ({ ...s, eqPresetId: id }))}
              onSetSleepTimer={handleSetSleepTimer}
              onStartRadio={(t) => populateUpNext(t, true)}
              onArtistClick={openArtist}
              onClose={routeStack.length > 1 ? goBack : undefined}
            />
          )}

          {currentRoute.view === 'liked' && (
            <LibraryView
              mode="liked"
              tracks={likedTracks}
              currentVideoId={currentTrack?.videoId}
              isPlaying={player.isPlaying}
              likedIds={likedIds}
              downloadedIds={downloadedIds}
              onPlayTrack={handlePlayTrack}
              onShufflePlay={handleShufflePlay}
              onToggleLike={handleToggleLike}
              onAddToQueue={handleAddToQueue}
              onOpenPlaylistPicker={(t) => setPickerTrack(t)}
              onDownload={handleDownloadTrack}
              onArtistClick={openArtist}
            />
          )}

          {currentRoute.view === 'downloads' && (
            <DownloadsView
              items={downloadedTracks}
              currentVideoId={currentTrack?.videoId}
              activeLocalFormat={player.activeMode === 'local' ? player.localFormat : null}
              isPlaying={player.isPlaying}
              onPlayOffline={handlePlayOfflineItem}
              onSaveToDisk={handleSaveOfflineCopyToDisk}
              onDeleteOffline={handleDeleteOfflineItem}
              onArtistClick={openArtist}
            />
          )}

          {currentRoute.view === 'history' && (
            <LibraryView
              mode="history"
              tracks={historyTracks}
              currentVideoId={currentTrack?.videoId}
              isPlaying={player.isPlaying}
              likedIds={likedIds}
              downloadedIds={downloadedIds}
              onPlayTrack={handlePlayTrack}
              onShufflePlay={handleShufflePlay}
              onToggleLike={handleToggleLike}
              onAddToQueue={handleAddToQueue}
              onOpenPlaylistPicker={(t) => setPickerTrack(t)}
              onDownload={handleDownloadTrack}
              onArtistClick={openArtist}
            />
          )}

          {currentRoute.view === 'user-playlist' && activeUserPlaylist && (
            <LibraryView
              mode="user-playlist"
              tracks={activeUserPlaylist.tracks}
              playlist={activeUserPlaylist}
              region={settings.region}
              suggestedTracks={suggestedTracks}
              currentVideoId={currentTrack?.videoId}
              isPlaying={player.isPlaying}
              likedIds={likedIds}
              downloadedIds={downloadedIds}
              onPlayTrack={handlePlayTrack}
              onShufflePlay={handleShufflePlay}
              onToggleLike={handleToggleLike}
              onAddToQueue={handleAddToQueue}
              onOpenPlaylistPicker={(t) => setPickerTrack(t)}
              onDownload={handleDownloadTrack}
              onDeletePlaylist={handleDeletePlaylist}
              onAddTrackToPlaylist={handleAddTrackToPlaylist}
              onRemoveFromPlaylist={handleRemoveFromPlaylist}
              onArtistClick={openArtist}
            />
          )}

          {currentRoute.view === 'credits' && (
            <CreditsSettingsView
              settings={settings}
              user={user}
              signingIn={signingIn}
              onSignIn={() => {
                void signInWithGoogle().then((u) => {
                  if (u) showToast(`Welcome, ${u.displayName || 'Listener'}`);
                });
              }}
              onSignOut={() => {
                void logout().then(() => showToast('Signed out'));
              }}
              onUpdateSettings={updateSettings}
              onSelectUiStyle={handleSelectUiStyle}
            />
          )}

          {(currentRoute.view === 'album' ||
            currentRoute.view === 'yt-playlist' ||
            currentRoute.view === 'artist') &&
            detailLoading && (
              <div className="space-y-4 py-8">
                <div className="h-44 rounded-xl liquid-skeleton" />
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-14 rounded-xl liquid-skeleton"
                  />
                ))}
              </div>
            )}

          {currentRoute.view === 'album' && !detailLoading && albumData && (
            <AlbumOrPlaylistView
              mode="album"
              data={albumData}
              currentVideoId={currentTrack?.videoId}
              isPlaying={player.isPlaying}
              likedIds={likedIds}
              downloadedIds={downloadedIds}
              onBack={goBack}
              onPlayTrack={handlePlayTrack}
              onShufflePlay={handleShufflePlay}
              onToggleLike={handleToggleLike}
              onAddToQueue={handleAddToQueue}
              onOpenPlaylistPicker={(t) => setPickerTrack(t)}
              onDownload={handleDownloadTrack}
              onArtistClick={openArtist}
            />
          )}

          {currentRoute.view === 'yt-playlist' && !detailLoading && playlistData && (
            <AlbumOrPlaylistView
              mode="playlist"
              data={playlistData}
              currentVideoId={currentTrack?.videoId}
              isPlaying={player.isPlaying}
              likedIds={likedIds}
              downloadedIds={downloadedIds}
              onBack={goBack}
              onPlayTrack={handlePlayTrack}
              onShufflePlay={handleShufflePlay}
              onToggleLike={handleToggleLike}
              onAddToQueue={handleAddToQueue}
              onOpenPlaylistPicker={(t) => setPickerTrack(t)}
              onDownload={handleDownloadTrack}
              onArtistClick={openArtist}
            />
          )}

          {currentRoute.view === 'artist' && !detailLoading && artistData && (
            <ArtistView
              artist={artistData}
              currentVideoId={currentTrack?.videoId}
              isPlaying={player.isPlaying}
              likedIds={likedIds}
              downloadedIds={downloadedIds}
              onBack={goBack}
              onPlayTrack={handlePlayTrack}
              onShufflePlay={handleShufflePlay}
              onToggleLike={handleToggleLike}
              onAddToQueue={handleAddToQueue}
              onOpenPlaylistPicker={(t) => setPickerTrack(t)}
              onDownload={handleDownloadTrack}
              onCardClick={handleCardClick}
            />
          )}
          </div>
        </main>
      </div>

      {/* Apple-Style Action Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            initial={{ opacity: 0, y: 18, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.94 }}
            transition={SNAPPY_SPRING}
            className="fixed bottom-36 md:bottom-8 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900/95 dark:bg-white/95 text-white dark:text-slate-950 text-xs font-semibold shadow-2xl pointer-events-none"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Responsive Floating Mini-Player + Mobile Dock (< md) */}
      <MobileMiniPlayer
        track={currentTrack}
        isPlaying={player.isPlaying}
        isBuffering={player.isBuffering}
        duration={player.duration}
        isLiked={currentTrack ? likedIds.has(currentTrack.videoId) : false}
        onTogglePlay={player.togglePlay}
        onNext={handleNext}
        onToggleLike={handleToggleLike}
        onOpenPlaylistPicker={handleOpenPicker}
        onToggleLyrics={handleToggleLyrics}
      />

      <MobileLiquidDock
        activeView={currentRoute.view}
        inListenRoom={Boolean(listenTogether.room)}
        onNavigate={handleMobileDockNavigate}
      />

      {/* Queue Drawer & Modals */}
      <QueueDrawer
        open={queueOpen}
        queue={queue}
        currentIndex={queueIndex}
        loadingRadio={loadingRadio}
        onClose={() => setQueueOpen(false)}
        onSelectIndex={(idx) => playAtIndex(idx)}
        onRemoveIndex={(idx) => {
          setQueue((prev) => prev.filter((_, i) => i !== idx));
          if (idx < queueIndex) setQueueIndex((q) => q - 1);
        }}
        onLoadRadio={() => {
          if (currentTrack) populateUpNext(currentTrack, false);
        }}
      />

      <PlaylistModals
        createOpen={createPlaylistOpen}
        pickerTrack={pickerTrack}
        playlists={playlists}
        onCloseCreate={() => setCreatePlaylistOpen(false)}
        onCreatePlaylist={handleCreatePlaylist}
        onClosePicker={() => setPickerTrack(null)}
        onAddTrackToPlaylist={handleAddTrackToPlaylist}
      />

      <DownloadFormatModal
        track={downloadModalTrack}
        downloadingFormat={downloadingFormat}
        downloadedFormatsForTrack={
          downloadModalTrack
            ? downloadedTracks
                .filter((d) => d.videoId === downloadModalTrack.videoId)
                .map((d) => d.format)
            : []
        }
        onClose={() => !downloadingFormat && setDownloadModalTrack(null)}
        onConfirmDownload={handleConfirmDownload}
      />

      <StylePickerModal
        open={stylePickerOpen}
        uiStyle={settings.uiStyle}
        theme={settings.theme}
        onClose={() => setStylePickerOpen(false)}
        onSelectStyle={handleSelectUiStyle}
        onToggleTheme={handleToggleTheme}
      />

      <AccountModal
        open={accountModalOpen}
        user={user}
        signingIn={signingIn}
        authError={authError}
        uiStyle={settings.uiStyle}
        onClose={() => setAccountModalOpen(false)}
        onSignIn={async () => {
          const u = await signInWithGoogle();
          if (u) {
            showToast(`Signed in as ${u.displayName || 'Listener'}`);
            setAccountModalOpen(false);
          }
        }}
        onSignOut={async () => {
          await logout();
          showToast('Signed out');
        }}
        onOpenStylePicker={handleOpenStylePicker}
        onOpenSettings={() => replaceRoot({ view: 'credits' })}
      />
    </div>
    </MotionConfig>
  );
}
