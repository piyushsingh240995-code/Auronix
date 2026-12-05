import { useCallback, useEffect, useRef, useState } from 'react';
import type { DownloadFormat, TrackItem } from '../types/music';
import { getBestLocalDownloadForVideo, getDownloadedRecord } from '../utils/downloadStore';
import { setPlaybackClockTime } from '../utils/playbackClock';
import { useYouTubePlayer } from './useYouTubePlayer';

export interface LocalMediaSource {
  id: string;
  format: DownloadFormat;
  blob: Blob;
}

interface UseUnifiedPlayerOptions {
  containerId: string;
  playbackRate: number;
  sponsorBlock: boolean;
  region: string;
  onTrackEnded: () => void;
}

export function useUnifiedPlayer({
  containerId,
  playbackRate,
  sponsorBlock,
  region,
  onTrackEnded,
}: UseUnifiedPlayerOptions) {
  const yt = useYouTubePlayer({
    containerId,
    playbackRate,
    sponsorBlock,
    region,
    onTrackEnded: () => {
      if (activeModeRef.current === 'youtube') {
        onEndedRef.current();
      }
    },
  });

  const onEndedRef = useRef(onTrackEnded);
  onEndedRef.current = onTrackEnded;

  const activeModeRef = useRef<'youtube' | 'local'>('youtube');
  const [activeMode, setActiveMode] = useState<'youtube' | 'local'>('youtube');
  const [localFormat, setLocalFormat] = useState<DownloadFormat | null>(null);
  const [localVideoElement, setLocalVideoElement] = useState<HTMLVideoElement | null>(null);

  const localMediaRef = useRef<HTMLMediaElement | null>(null);
  const localObjectUrlRef = useRef<string | null>(null);

  const [localPlaying, setLocalPlaying] = useState(false);
  const [localBuffering, setLocalBuffering] = useState(false);
  const localTimeRef = useRef(0);
  const [localDuration, setLocalDuration] = useState(0);
  const [localStatusNote, setLocalStatusNote] = useState<string | null>(null);

  const cleanupLocalMedia = useCallback(() => {
    const el = localMediaRef.current;
    if (el) {
      el.pause();
      el.removeAttribute('src');
      el.load();
      localMediaRef.current = null;
    }
    setLocalVideoElement(null);
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
      localObjectUrlRef.current = null;
    }
    setLocalPlaying(false);
    setLocalBuffering(false);
    localTimeRef.current = 0;
    setPlaybackClockTime(0);
    setLocalDuration(0);
    setLocalFormat(null);
    setLocalStatusNote(null);
  }, []);

  useEffect(() => cleanupLocalMedia, [cleanupLocalMedia]);

  // Sync volume/mute & playbackRate onto active local media element
  useEffect(() => {
    const el = localMediaRef.current;
    if (!el || activeMode !== 'local') return;
    el.volume = yt.isMuted ? 0 : Math.max(0, Math.min(1, yt.volume / 100));
    el.muted = yt.isMuted;
    try {
      el.playbackRate = playbackRate;
    } catch {
      // Ignore
    }
  }, [activeMode, playbackRate, yt.isMuted, yt.volume]);

  const startLocalBlobPlayback = useCallback(
    async (track: TrackItem, format: DownloadFormat, blob: Blob, startAtSec = 0, autoplay = true) => {
      // Unconditionally pause YouTube player before local playback
      yt.pause();
      cleanupLocalMedia();

      activeModeRef.current = 'local';
      setActiveMode('local');
      setLocalFormat(format);
      setLocalBuffering(autoplay);
      setLocalDuration(track.durationSec || 0);
      setLocalStatusNote(`Offline ${format.toUpperCase()}`);

      const url = URL.createObjectURL(blob);
      localObjectUrlRef.current = url;

      const el: HTMLMediaElement =
        format === 'mp4' ? document.createElement('video') : document.createElement('audio');
      if (el instanceof HTMLVideoElement) {
        el.playsInline = true;
        setLocalVideoElement(el);
      }
      el.preload = 'auto';
      el.volume = yt.isMuted ? 0 : Math.max(0, Math.min(1, yt.volume / 100));
      el.muted = yt.isMuted;
      try {
        el.playbackRate = playbackRate;
      } catch {
        // Ignore
      }

      el.onloadedmetadata = () => {
        if (Number.isFinite(el.duration) && el.duration > 0) {
          setLocalDuration(el.duration);
        }
        if (startAtSec > 1) {
          const clamped = Math.min(startAtSec, Number.isFinite(el.duration) ? el.duration : startAtSec);
          el.currentTime = clamped;
          localTimeRef.current = clamped;
          setPlaybackClockTime(clamped);
        }
      };
      el.ontimeupdate = () => {
        const t = el.currentTime || 0;
        localTimeRef.current = t;
        setPlaybackClockTime(t);
      };
      el.onplay = () => {
        setLocalPlaying(true);
        setLocalBuffering(false);
      };
      el.onpause = () => {
        setLocalPlaying(false);
      };
      el.onwaiting = () => {
        setLocalBuffering(true);
      };
      el.oncanplay = () => {
        setLocalBuffering(false);
      };
      el.onended = () => {
        setLocalPlaying(false);
        if (activeModeRef.current === 'local') {
          onEndedRef.current();
        }
      };
      el.onerror = () => {
        setLocalBuffering(false);
        setLocalStatusNote('Unable to play local file — streaming fallback');
        cleanupLocalMedia();
        activeModeRef.current = 'youtube';
        setActiveMode('youtube');
        yt.loadTrack(track, startAtSec, autoplay);
      };

      localMediaRef.current = el;
      el.src = url;
      if (autoplay) {
        try {
          await el.play();
        } catch {
          setLocalBuffering(false);
        }
      }
    },
    [cleanupLocalMedia, playbackRate, yt]
  );

  const loadTrack = useCallback(
    async (track: TrackItem, preferredDownloadId?: string, startAtSec = 0, autoplay = true) => {
      // Check if an explicit downloaded file ID was clicked or if track exists offline
      const record = preferredDownloadId
        ? await getDownloadedRecord(preferredDownloadId)
        : await getBestLocalDownloadForVideo(track.videoId);

      if (record && record.blob && record.blob.size > 0) {
        await startLocalBlobPlayback(track, record.format, record.blob, startAtSec, autoplay);
        return;
      }

      // Stream via YouTube IFrame Player
      cleanupLocalMedia();
      activeModeRef.current = 'youtube';
      setActiveMode('youtube');
      yt.loadTrack(track, startAtSec, autoplay);
    },
    [cleanupLocalMedia, startLocalBlobPlayback, yt]
  );

  const togglePlay = useCallback(() => {
    if (activeModeRef.current === 'local') {
      const el = localMediaRef.current;
      if (!el) return;
      if (el.paused) {
        el.play().catch(() => {});
      } else {
        el.pause();
      }
      return;
    }
    yt.togglePlay();
  }, [yt]);

  const play = useCallback(() => {
    if (activeModeRef.current === 'local') {
      localMediaRef.current?.play().catch(() => {});
      return;
    }
    yt.play();
  }, [yt]);

  const pause = useCallback(() => {
    if (activeModeRef.current === 'local') {
      localMediaRef.current?.pause();
      return;
    }
    yt.pause();
  }, [yt]);

  const seekTo = useCallback(
    (seconds: number) => {
      if (activeModeRef.current === 'local') {
        const el = localMediaRef.current;
        if (!el) return;
        const clamped = Math.max(0, Math.min(seconds, Number.isFinite(el.duration) ? el.duration : seconds));
        el.currentTime = clamped;
        localTimeRef.current = clamped;
        setPlaybackClockTime(clamped);
        return;
      }
      yt.seekTo(seconds);
    },
    [yt]
  );

  const getCurrentTime = useCallback(() => {
    return activeModeRef.current === 'local' ? localTimeRef.current : yt.getCurrentTime();
  }, [yt]);

  return {
    activeMode,
    localFormat,
    localVideoElement,
    isPlaying: activeMode === 'local' ? localPlaying : yt.isPlaying,
    isBuffering: activeMode === 'local' ? localBuffering : yt.isBuffering,
    getCurrentTime,
    duration: activeMode === 'local' ? localDuration : yt.duration,
    volume: yt.volume,
    isMuted: yt.isMuted,
    statusNote: activeMode === 'local' ? localStatusNote : yt.statusNote,
    loadTrack,
    togglePlay,
    play,
    pause,
    seekTo,
    setVolume: yt.setVolume,
    toggleMute: yt.toggleMute,
  };
}
