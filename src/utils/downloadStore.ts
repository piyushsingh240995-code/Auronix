import type { DownloadFormat, DownloadedTrackMeta, TrackItem } from '../types/music';

const DB_NAME = 'ronzai_downloads_v1';
const DB_VERSION = 1;
const STORE_NAME = 'downloads';

export interface DownloadedTrackRecord extends DownloadedTrackMeta {
  blob: Blob;
}

const FORMAT_PRIORITY: Record<DownloadFormat, number> = {
  flac: 4,
  m4a: 3,
  mp3: 2,
  mp4: 1,
};

function openDownloadDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('by_videoId', 'videoId', { unique: false });
        store.createIndex('by_downloadedAt', 'downloadedAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open offline storage'));
  });
}

export async function saveDownloadedTrack(params: {
  track: TrackItem;
  format: DownloadFormat;
  filename: string;
  blob: Blob;
}): Promise<DownloadedTrackMeta> {
  const db = await openDownloadDb();
  const id = `${params.track.videoId}::${params.format}`;
  const record: DownloadedTrackRecord = {
    id,
    videoId: params.track.videoId,
    format: params.format,
    filename: params.filename,
    sizeBytes: params.blob.size,
    downloadedAt: Date.now(),
    track: params.track,
    blob: params.blob,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(record);
    tx.oncomplete = () => {
      db.close();
      const { blob: _ignored, ...meta } = record;
      resolve(meta);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Failed to save offline track'));
    };
  });
}

export async function listDownloadedTracksMeta(): Promise<DownloadedTrackMeta[]> {
  if (typeof indexedDB === 'undefined') return [];
  try {
    const db = await openDownloadDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        db.close();
        const rows = Array.isArray(req.result) ? (req.result as DownloadedTrackRecord[]) : [];
        const metas: DownloadedTrackMeta[] = rows
          .map(({ blob: _b, ...meta }) => meta)
          .sort((a, b) => b.downloadedAt - a.downloadedAt);
        resolve(metas);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return [];
  }
}

export async function getDownloadedRecord(id: string): Promise<DownloadedTrackRecord | null> {
  if (typeof indexedDB === 'undefined') return null;
  const db = await openDownloadDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(id);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as DownloadedTrackRecord) || null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function getBestLocalDownloadForVideo(
  videoId: string
): Promise<DownloadedTrackRecord | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const db = await openDownloadDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const index = tx.objectStore(STORE_NAME).index('by_videoId');
      const req = index.getAll(videoId);
      req.onsuccess = () => {
        db.close();
        const rows = Array.isArray(req.result) ? (req.result as DownloadedTrackRecord[]) : [];
        if (rows.length === 0) {
          resolve(null);
          return;
        }
        rows.sort((a, b) => FORMAT_PRIORITY[b.format] - FORMAT_PRIORITY[a.format]);
        resolve(rows[0]);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return null;
  }
}

export async function deleteDownloadedTrack(id: string): Promise<void> {
  const db = await openDownloadDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
