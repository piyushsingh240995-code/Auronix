import { useSyncExternalStore } from 'react';

let currentPlaybackTime = 0;
const listeners = new Set<() => void>();

export function setPlaybackClockTime(sec: number): void {
  const safe = Number.isFinite(sec) && sec >= 0 ? sec : 0;
  // Ignore sub-150ms micro-jitter unless resetting to 0
  if (safe !== 0 && Math.abs(safe - currentPlaybackTime) < 0.18) return;
  currentPlaybackTime = safe;
  for (const listener of listeners) {
    listener();
  }
}

export function getPlaybackClockTime(): number {
  return currentPlaybackTime;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePlaybackTime(): number {
  return useSyncExternalStore(subscribe, getPlaybackClockTime, getPlaybackClockTime);
}
