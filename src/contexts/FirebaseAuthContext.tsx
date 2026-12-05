import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  Component,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type { TrackItem, UserPlaylist } from '../types/music';
import type { AppSettings } from '../utils/libraryStorage';

// ErrorBoundary for uncaught React/Firestore errors
interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(err: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: err?.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#121215] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl border border-white/15 bg-white/[0.06] backdrop-blur-2xl p-6 space-y-4 text-center shadow-2xl">
            <h1 className="text-xl font-bold tracking-tight">Something went wrong</h1>
            <p className="text-xs text-neutral-300 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full bg-[#FA243C] text-white text-xs font-semibold hover:brightness-110 cursor-pointer"
            >
              Reload RonzaiMusic
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function sanitizeFirestoreTrack(track: TrackItem): Record<string, unknown> {
  const clean: Record<string, unknown> = {
    videoId: String(track.videoId || '').slice(0, 32),
    title: String(track.title || 'Untitled Track').slice(0, 200),
    artistText: String(track.artistText || 'Unknown Artist').slice(0, 200),
    durationText: String(track.durationText || '0:00').slice(0, 24),
    durationSec: Number.isFinite(track.durationSec) ? Math.max(0, Math.round(track.durationSec)) : 0,
    thumbnail: String(track.thumbnail || '').slice(0, 800),
    artists: Array.isArray(track.artists)
      ? track.artists
          .filter((a) => a && typeof a.name === 'string')
          .slice(0, 6)
          .map((a) => (a.id ? { name: a.name.slice(0, 80), id: a.id.slice(0, 80) } : { name: a.name.slice(0, 80) }))
      : [],
  };
  if (track.album?.name) {
    clean.album = track.album.id
      ? { name: track.album.name.slice(0, 120), id: track.album.id.slice(0, 80) }
      : { name: track.album.name.slice(0, 120) };
  }
  if (typeof track.isVideo === 'boolean') {
    clean.isVideo = track.isVideo;
  }
  return clean;
}

export async function syncCloudProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const payload: Record<string, unknown> = {
    uid: user.uid,
    displayName: (user.displayName || 'RonzaiMusic Listener').slice(0, 120),
    updatedAt: serverTimestamp(),
  };
  if (user.photoURL && user.photoURL.length <= 500) {
    payload.photoURL = user.photoURL;
  }
  try {
    await setDoc(doc(db, 'users', user.uid), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadCloudSettings(uid: string): Promise<Partial<AppSettings> | null> {
  const path = `users/${uid}/preferences/settings`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'preferences', 'settings'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      ...(typeof d.region === 'string' ? { region: d.region } : {}),
      ...(d.theme === 'dark' || d.theme === 'light' ? { theme: d.theme } : {}),
      ...(typeof d.liquidGlass === 'boolean' ? { liquidGlass: d.liquidGlass } : {}),
      ...(typeof d.sponsorBlock === 'boolean' ? { sponsorBlock: d.sponsorBlock } : {}),
      ...(typeof d.autoRadio === 'boolean' ? { autoRadio: d.autoRadio } : {}),
      ...(typeof d.eqPresetId === 'string' ? { eqPresetId: d.eqPresetId } : {}),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    return null;
  }
}

export async function saveCloudSettings(uid: string, settings: AppSettings): Promise<void> {
  const path = `users/${uid}/preferences/settings`;
  try {
    await setDoc(doc(db, 'users', uid, 'preferences', 'settings'), {
      ownerId: uid,
      region: settings.region.slice(0, 8),
      theme: settings.theme,
      liquidGlass: Boolean(settings.liquidGlass),
      sponsorBlock: Boolean(settings.sponsorBlock),
      autoRadio: Boolean(settings.autoRadio),
      eqPresetId: settings.eqPresetId.slice(0, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadCloudPlaylists(uid: string): Promise<UserPlaylist[]> {
  const path = `users/${uid}/playlists`;
  try {
    const q = query(collection(db, 'users', uid, 'playlists'), limit(100));
    const snap = await getDocs(q);
    const items: UserPlaylist[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      items.push({
        id: String(d.id || docSnap.id),
        name: String(d.name || 'Playlist'),
        description: typeof d.description === 'string' ? d.description : '',
        ...(typeof d.cover === 'string' && d.cover ? { cover: d.cover } : {}),
        createdAt: typeof d.createdAt === 'number' ? d.createdAt : Date.now(),
        tracks: Array.isArray(d.tracks) ? (d.tracks as TrackItem[]) : [],
      });
    });
    return items.sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
    return [];
  }
}

export async function saveCloudPlaylist(uid: string, playlist: UserPlaylist): Promise<void> {
  const safeId = playlist.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeId) return;
  const path = `users/${uid}/playlists/${safeId}`;
  const docData: Record<string, unknown> = {
    ownerId: uid,
    id: safeId,
    name: playlist.name.slice(0, 120) || 'Playlist',
    createdAt: Number.isFinite(playlist.createdAt) ? playlist.createdAt : Date.now(),
    tracks: playlist.tracks.slice(0, 250).map(sanitizeFirestoreTrack),
    updatedAt: serverTimestamp(),
  };
  if (playlist.description) {
    docData.description = playlist.description.slice(0, 400);
  }
  if (playlist.cover && playlist.cover.length <= 600) {
    docData.cover = playlist.cover;
  }
  try {
    await setDoc(doc(db, 'users', uid, 'playlists', safeId), docData);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCloudPlaylist(uid: string, playlistId: string): Promise<void> {
  const safeId = playlistId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeId) return;
  const path = `users/${uid}/playlists/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'playlists', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function loadCloudLikedTracks(uid: string): Promise<TrackItem[]> {
  const path = `users/${uid}/liked`;
  try {
    const q = query(collection(db, 'users', uid, 'liked'), limit(200));
    const snap = await getDocs(q);
    const items: TrackItem[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      items.push({
        videoId: String(d.videoId || docSnap.id),
        title: String(d.title || 'Unknown'),
        artistText: String(d.artistText || 'YouTube Music'),
        artists: [{ name: String(d.artistText || 'YouTube Music') }],
        durationText: typeof d.durationText === 'string' ? d.durationText : '0:00',
        durationSec: typeof d.durationSec === 'number' ? d.durationSec : 0,
        thumbnail: typeof d.thumbnail === 'string' ? d.thumbnail : '',
      });
    });
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
    return [];
  }
}

export async function setCloudLikedTrack(
  uid: string,
  track: TrackItem,
  liked: boolean
): Promise<void> {
  const safeVideoId = track.videoId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
  if (!safeVideoId) return;
  const path = `users/${uid}/liked/${safeVideoId}`;
  try {
    if (!liked) {
      await deleteDoc(doc(db, 'users', uid, 'liked', safeVideoId));
      return;
    }
    const payload: Record<string, unknown> = {
      ownerId: uid,
      videoId: safeVideoId,
      title: String(track.title || 'Unknown').slice(0, 200),
      artistText: String(track.artistText || 'YouTube Music').slice(0, 200),
      savedAt: serverTimestamp(),
    };
    if (track.durationText) {
      payload.durationText = String(track.durationText).slice(0, 24);
    }
    if (typeof track.durationSec === 'number' && Number.isFinite(track.durationSec)) {
      payload.durationSec = Math.max(0, Math.round(track.durationSec));
    }
    if (track.thumbnail && track.thumbnail.length <= 800) {
      payload.thumbnail = track.thumbnail;
    }
    await setDoc(doc(db, 'users', uid, 'liked', safeVideoId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

interface FirebaseAuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue>({
  user: null,
  authReady: false,
  signingIn: false,
  authError: null,
  signInWithGoogle: async () => null,
  logout: async () => {},
  clearAuthError: () => {},
});

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void syncCloudProfile(nextUser).catch(() => {});
      }
    });
    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completing login.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Sign-in popup was blocked by your browser. Please allow popups and try again.');
      } else {
        setAuthError(err?.message || 'Unable to sign in with Google right now.');
      }
      return null;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <FirebaseAuthContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        authError,
        signInWithGoogle,
        logout,
        clearAuthError,
      }}
    >
      {children}
    </FirebaseAuthContext.Provider>
  );
}

export function useFirebaseAuth() {
  return useContext(FirebaseAuthContext);
}
