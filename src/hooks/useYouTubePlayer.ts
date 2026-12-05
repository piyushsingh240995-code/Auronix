import { useCallback, useEffect, useRef, useState } from 'react';
import type { TrackItem } from '../types/music';
import { setPlaybackClockTime } from '../utils/playbackClock';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface SponsorSegment {
  start: number;
  end: number;
}

interface UseYouTubePlayerOptions {
  containerId: string;
  playbackRate: number;
  sponsorBlock: boolean;
  region: string;
  onTrackEnded: () => void;
}

export function useYouTubePlayer({
  containerId,
  playbackRate,
  sponsorBlock,
  region,
  onTrackEnded,
}: UseYouTubePlayerOptions) {
  const playerRef = useRef<any>(null);
  const readyRef = useRef(false);
  const pendingTrackRef = useRef<{ videoId: string; startSeconds: number; autoplay: boolean } | null>(null);
  const pendingSeekRef = useRef<number | null>(null);
  const pendingAutoplayRef = useRef<boolean>(true);
  const currentTrackRef = useRef<TrackItem | null>(null);
  const triedAlternatesRef = useRef<string[]>([]);
  const segmentsRef = useRef<SponsorSegment[]>([]);
  const onEndedRef = useRef(onTrackEnded);
  onEndedRef.current = onTrackEnded;

  const [apiReady, setApiReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const currentTimeRef = useRef(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(85);
  const [isMuted, setIsMuted] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  // Load YouTube IFrame API script once
  useEffect(() => {
    if (window.YT?.Player) {
      setApiReady(true);
      return;
    }
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      setApiReady(true);
    };
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  }, []);

  // Initialize YT.Player
  useEffect(() => {
    if (!apiReady || playerRef.current) return;
    const hostEl = document.getElementById(containerId);
    if (!hostEl) return;

    playerRef.current = new window.YT.Player(containerId, {
      height: '100%',
      width: '100%',
      playerVars: {
        autoplay: 1,
        controls: 0,
        disablekb: 1,
        enablejsapi: 1,
        fs: 0,
        iv_load_policy: 3,
        modestbranding: 1,
        playsinline: 1,
        rel: 0,
        origin: window.location.origin,
      },
      events: {
        onReady: (e: any) => {
          readyRef.current = true;
          e.target.setVolume(volume);
          if (pendingTrackRef.current) {
            const p = pendingTrackRef.current;
            pendingTrackRef.current = null;
            if (p.autoplay) {
              e.target.loadVideoById({ videoId: p.videoId, startSeconds: Math.floor(p.startSeconds) });
            } else {
              e.target.cueVideoById({ videoId: p.videoId, startSeconds: Math.floor(p.startSeconds) });
            }
          }
        },
        onStateChange: (e: any) => {
          const state = e.data;
          const YTState = window.YT?.PlayerState;
          if (!YTState) return;
          if (state === YTState.PLAYING) {
            if (pendingSeekRef.current !== null && pendingSeekRef.current > 1) {
              const targetSec = pendingSeekRef.current;
              pendingSeekRef.current = null;
              try {
                e.target.seekTo(targetSec, true);
                currentTimeRef.current = targetSec;
                setPlaybackClockTime(targetSec);
              } catch {
                // Ignore
              }
            }
            if (!pendingAutoplayRef.current) {
              pendingAutoplayRef.current = true;
              try {
                e.target.pauseVideo();
              } catch {
                // Ignore
              }
              return;
            }
            setIsPlaying(true);
            setIsBuffering(false);
            setStatusNote(null);
            const dur = Number(e.target.getDuration?.() || 0);
            if (dur > 0) setDuration(dur);
          } else if (state === YTState.PAUSED) {
            setIsPlaying(false);
            setIsBuffering(false);
          } else if (state === YTState.BUFFERING) {
            setIsBuffering(true);
          } else if (state === YTState.ENDED) {
            setIsPlaying(false);
            setIsBuffering(false);
            onEndedRef.current();
          }
        },
        onError: async () => {
          const track = currentTrackRef.current;
          if (!track) return;
          if (triedAlternatesRef.current.length >= 3) {
            setStatusNote('Track stream restricted — advancing to next song');
            setIsBuffering(false);
            setTimeout(() => onEndedRef.current(), 1200);
            return;
          }
          setStatusNote('Finding playable audio source...');
          try {
            const exclude = encodeURIComponent(triedAlternatesRef.current.join(','));
            const url = `/api/music/alternate?title=${encodeURIComponent(track.title)}&artist=${encodeURIComponent(track.artistText)}&exclude=${exclude}&region=${encodeURIComponent(region)}`;
            const res = await fetch(url);
            const data = await res.json();
            if (data?.videoId && !triedAlternatesRef.current.includes(data.videoId)) {
              triedAlternatesRef.current.push(data.videoId);
              playerRef.current?.loadVideoById(data.videoId);
              return;
            }
          } catch {
            // Fall through
          }
          setStatusNote('Skipping restricted track');
          setTimeout(() => onEndedRef.current(), 1000);
        },
      },
    });
  }, [apiReady, containerId, region, volume]);

  // Apply playbackRate updates
  useEffect(() => {
    if (readyRef.current && playerRef.current?.setPlaybackRate) {
      try {
        playerRef.current.setPlaybackRate(playbackRate);
      } catch {
        // Ignore unsupported rate
      }
    }
  }, [playbackRate]);

  // Sync current time + SponsorBlock skip polling
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!readyRef.current || !playerRef.current?.getCurrentTime) return;
      try {
        const t = Number(playerRef.current.getCurrentTime() || 0);
        const d = Number(playerRef.current.getDuration?.() || 0);
        currentTimeRef.current = t;
        setPlaybackClockTime(t);
        if (d > 0) setDuration((prev) => (Math.abs(prev - d) > 0.5 ? d : prev));

        if (sponsorBlock && isPlaying && segmentsRef.current.length > 0) {
          const hit = segmentsRef.current.find((seg) => t >= seg.start && t < seg.end - 0.5);
          if (hit) {
            playerRef.current.seekTo(hit.end, true);
            setStatusNote('Skipped non-music intro/outro');
            window.setTimeout(() => setStatusNote(null), 2000);
          }
        }
      } catch {
        // Ignore transient player reads
      }
    }, 350);
    return () => window.clearInterval(timer);
  }, [isPlaying, sponsorBlock]);

  const loadTrack = useCallback(
    async (track: TrackItem, startAtSec = 0, autoplay = true) => {
      const startSeconds = Math.max(0, startAtSec);
      currentTrackRef.current = track;
      triedAlternatesRef.current = [track.videoId];
      segmentsRef.current = [];
      pendingSeekRef.current = startSeconds > 1 ? startSeconds : null;
      pendingAutoplayRef.current = autoplay;
      currentTimeRef.current = startSeconds;
      setPlaybackClockTime(startSeconds);
      setDuration(track.durationSec || 0);
      setIsBuffering(autoplay);
      setStatusNote(null);

      if (readyRef.current && playerRef.current?.loadVideoById) {
        if (autoplay) {
          playerRef.current.loadVideoById({
            videoId: track.videoId,
            startSeconds: Math.floor(startSeconds),
          });
        } else {
          playerRef.current.cueVideoById?.({
            videoId: track.videoId,
            startSeconds: Math.floor(startSeconds),
          });
        }
        try {
          playerRef.current.setPlaybackRate?.(playbackRate);
        } catch {
          // Ignore
        }
      } else {
        pendingTrackRef.current = {
          videoId: track.videoId,
          startSeconds,
          autoplay,
        };
      }

      if (sponsorBlock) {
        fetch(`/api/music/sponsorblock/${encodeURIComponent(track.videoId)}`)
          .then((r) => r.json())
          .then((data) => {
            if (currentTrackRef.current?.videoId === track.videoId && Array.isArray(data?.segments)) {
              segmentsRef.current = data.segments;
            }
          })
          .catch(() => {});
      }
    },
    [playbackRate, sponsorBlock]
  );

  const togglePlay = useCallback(() => {
    if (!readyRef.current || !playerRef.current) return;
    pendingAutoplayRef.current = true;
    if (isPlaying) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  }, [isPlaying]);

  const seekTo = useCallback((seconds: number) => {
    if (!readyRef.current || !playerRef.current?.seekTo) return;
    playerRef.current.seekTo(seconds, true);
    currentTimeRef.current = seconds;
    setPlaybackClockTime(seconds);
  }, []);

  const setVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    setVolumeState(clamped);
    if (readyRef.current && playerRef.current?.setVolume) {
      playerRef.current.setVolume(clamped);
      if (clamped > 0 && isMuted) {
        playerRef.current.unMute?.();
        setIsMuted(false);
      }
    }
  }, [isMuted]);

  const toggleMute = useCallback(() => {
    if (!readyRef.current || !playerRef.current) return;
    if (isMuted) {
      playerRef.current.unMute();
      setIsMuted(false);
    } else {
      playerRef.current.mute();
      setIsMuted(true);
    }
  }, [isMuted]);

  const play = useCallback(() => {
    if (!readyRef.current || !playerRef.current) return;
    try {
      playerRef.current.playVideo();
    } catch {
      // Ignore
    }
  }, []);

  const pause = useCallback(() => {
    if (!readyRef.current || !playerRef.current) return;
    try {
      playerRef.current.pauseVideo();
      setIsPlaying(false);
      setIsBuffering(false);
    } catch {
      // Ignore
    }
  }, []);

  const getCurrentTime = useCallback(() => currentTimeRef.current, []);

  return {
    isPlaying,
    isBuffering,
    getCurrentTime,
    duration,
    volume,
    isMuted,
    statusNote,
    loadTrack,
    togglePlay,
    play,
    pause,
    seekTo,
    setVolume,
    toggleMute,
  };
}
