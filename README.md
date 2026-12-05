<div align="center">

<img src="./docs/hero-banner.svg" alt="Auronix Animated Banner" width="100%" />

<br />

[![Creator](https://img.shields.io/badge/Creator-Piyush%20Singh%20(Pen%20Name%3A%20Senpai%20Ronzai)-FA243C?style=for-the-badge&logo=applemusic&logoColor=white)](mailto:piyushsingh240995@gmail.com)
[![Core Scraper](https://img.shields.io/badge/Core%20Scraper-kotlinYtmusicScraper-111116?style=for-the-badge&logo=youtube&logoColor=FA243C)](#kotlinytmusicscraper-integration)
[![Formats](https://img.shields.io/badge/Downloads-FLAC%20%7C%20M4A%20%7C%20MP3%20%7C%20MP4-10B981?style=for-the-badge&logo=ffmpeg&logoColor=white)](#lossless-offline-download-engine)
[![Frontend](https://img.shields.io/badge/React%2019-Tailwind%20v4-38BDF8?style=for-the-badge&logo=react&logoColor=white)](#tech-stack)

<img src="https://readme-typing-svg.demolab.com?font=Plus+Jakarta+Sans&weight=700&size=20&duration=2800&pause=1000&color=FA243C&center=true&vCenter=true&width=780&lines=Auronix+%E2%80%94+Full-Length+YouTube+Music+Streaming+Experience;Powered+by+kotlinYtmusicScraper+%26+Real-Time+Synced+Lyrics;Studio+Lossless+FLAC%2C+M4A%2C+MP3+%26+MP4+via+yt-dlp;iOS+26+Liquid+Glass+UI+%C2%B7+Listen+Together+%C2%B7+Cloud+Sync;Crafted+by+Piyush+Singh+(Senpai+Ronzai)" alt="Auronix Dynamic Features" />

</div>

<img src="./docs/equalizer-divider.svg" alt="Animated Equalizer Divider" width="100%" />

## Overview

**Auronix** is a flagship, full-length music streaming web application designed with an iOS 26 / Apple Music inspired **Liquid Glass** interface (with an instant **ON/OFF** toggle), studio-grade offline downloads, real-time **Listen Together** rooms, synchronized lyrics, SponsorBlock skipping, Firebase Google Cloud Sync, and an end-to-end playlist builder. Built and curated by **Piyush Singh** (also known by his pen name **Senpai Ronzai** — the same individual creator behind this project), Auronix bridges the discovery engine of **`kotlinYtmusicScraper`** with a high-craft React 19 & Express full-stack architecture.

---

## Core Architecture & `kotlinYtmusicScraper` Integration

Auronix implements the scraping workflows, InnerTube extraction methodology, and structured response models pioneered by **`kotlinYtmusicScraper`**, ported to TypeScript (`src/server/ytmusicCore.ts`) over Node.js using `youtubei.js` and custom response parsers:

<div align="center">
  <img src="./docs/architecture-flow.svg" alt="Auronix Animated Architecture Diagram" width="100%" />
</div>

### How `kotlinYtmusicScraper` Powers Auronix

| Module | `kotlinYtmusicScraper` Concept | Auronix Implementation |
| :--- | :--- | :--- |
| **Home Feed & Charts** | Localized InnerTube home shelves & mood browsing | `getHomeFeed(region)` across `IN`, `US`, `GB`, `JP`, `KR`, `DE`, `BR` |
| **Search & Suggestions** | Filtered catalog search + live autocomplete | `searchMusic(q, filter)` (`all`, `song`, `video`, `album`, `artist`, `playlist`) + `getSearchSuggestions()` |
| **Albums, Playlists & Artists** | Structured tracklists, discographies, top songs & singles | `getAlbumDetail()`, `getPlaylistDetail()`, `getArtistDetail()` |
| **Continuous Radio** | Dynamic Up Next continuation seeding | `getUpNextTracks(videoId)` + automatic radio queue replenishment |
| **Synced & Plain Lyrics** | Dual-source lyrics fallback chain | `getTrackLyrics()` combining YouTube Music lyrics + `LRCLIB` time-synced LRC parser |
| **Alternate Audio Resolver** | Fallback video ID resolution when streams are blocked | `findAlternateVideoId()` + `resolveAudioDownloadUrl()` |

---

<img src="./docs/equalizer-divider.svg" alt="Animated Equalizer Divider" width="100%" />

## Key Features

### Liquid Glass UI & Flagship Spatial Controls
- **Toggleable iOS 26 Liquid Glass UI**: Refractive frosted glass docks, specular edge highlights, and luminous depth across toolbars, cards, modals, and overlays — with a single-tap **ON / OFF** switch in both the header and Settings.
- **Interactive Slideable Mobile Dock**: Fluid spring-physics floating navigation dock where you can **slide your finger continuously across tabs** or tap to switch pages seamlessly.
- **Immersive Now Playing & Sing Lyrics**: Atmospheric artwork backdrop with click-to-seek synced lyrics, `.LRC` export, sound EQ profiles, Sleep Timer, and docked Music Video switching.
- **Smart Playlists & Discovery**: Create unlimited custom playlists, build tracks rapidly via the inline Spotify-style *"Add songs to playlist"* search finder, manage Liked Songs, and browse Listening History.

### Listen Together & Cloud Sync
- **Listen Together Live Rooms**: Create or join an 8-character room to synchronize tracks, play/pause state, seek position, participant list, and live emoji/chat reactions over dual-transport WebSocket + HTTP/SSE sync.
- **Firebase Google Account Sync**: Optional one-click Google Sign-In to sync playlists, liked tracks, and UI settings cleanly across devices.

### Lossless Offline Download Engine
Powered server-side by **`yt-dlp`** + **`FFmpeg`** with strict track verification (`matchedTitle` & `matchedArtist` check before download) and dual storage (saved to your **Device Disk** AND **IndexedDB Offline Vault `ronzai_downloads_v1`** for instant offline playback inside the app):

| Format | Quality Profile | Container / Codec Details |
| :--- | :--- | :--- |
| **FLAC** | Lossless Studio | Uncompressed lossless audio container with full dynamic range & embedded cover art |
| **M4A** | 320kbps AAC | Native Apple Music high-efficiency master audio stream |
| **MP3** | 320kbps CBR | Universal audio compatibility with embedded album artwork |
| **MP4** | 1080p Artwork Video | Full HD square artwork / video stream with AAC audio |

### Stream Intelligence
- **SponsorBlock Integration**: Automatically skips non-music segments (intros, outros, talking sponsors, music-off-topic sections) during playback.
- **Dual Playback Engine**: Seamless YouTube IFrame playback for live catalog streaming plus native HTML5 `<audio>` / `<video>` playback for downloaded offline files, driven by a zero-re-render external playback clock.

---

<img src="./docs/equalizer-divider.svg" alt="Animated Equalizer Divider" width="100%" />

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Motion (`motion`), Lucide Icons (`lucide-react`)
- **Backend**: Node.js, Express 4, WebSocket (`ws`) + SSE real-time Listen Together server (`tsx server.ts`)
- **Music Discovery & Scraping**: `kotlinYtmusicScraper` architecture via `youtubei.js` (`Innertube`) + YouTube Music Web APIs
- **Media Extraction & Transcoding**: `yt-dlp` (`bin/yt-dlp`) + `ffmpeg`
- **Cloud Auth & Persistence**: Firebase Authentication (Google Sign-In) + Cloud Firestore + IndexedDB (`ronzai_downloads_v1`) + `localStorage`
- **Lyrics & Segment APIs**: `LRCLIB` synced lyrics API + YouTube Music lyrics + `SponsorBlock` API

---

## API Endpoints Reference

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check & creator metadata |
| `GET` | `/api/image?url=...` | Secure artwork proxy with host validation & caching |
| `GET` | `/api/music/home?region=IN` | Live region-localized YouTube Music home shelves |
| `GET` | `/api/music/search?q=...&filter=...` | Multi-filter catalog search (`all`, `song`, `video`, `album`, `artist`, `playlist`) |
| `GET` | `/api/music/suggestions?q=...` | Live search query autocomplete |
| `GET` | `/api/music/album/:id` | Full album metadata and tracklist |
| `GET` | `/api/music/playlist/:id` | Full YouTube Music playlist tracklist |
| `GET` | `/api/music/artist/:id` | Artist top songs, albums, singles & subscriber stats |
| `GET` | `/api/music/upnext/:videoId` | Related Up Next / Radio queue recommendations |
| `GET` | `/api/music/lyrics?...` | Time-synced `.LRC` lines and plain text lyrics |
| `GET` | `/api/music/sponsorblock/:videoId` | Non-music skip segments from SponsorBlock |
| `GET` | `/api/music/download?...` | Verified `yt-dlp` + `ffmpeg` download stream (`flac`, `m4a`, `mp3`, `mp4`) |
| `WS / SSE` | `/ws/listen-together` & `/api/listen-together/*` | Real-time Listen Together rooms, playback sync & chat |

---

## Getting Started

### Prerequisites
- **Node.js** v20+
- **FFmpeg** installed on system `PATH`
- **yt-dlp** binary (included in `bin/yt-dlp` or available globally on `PATH`)

### Installation & Run

```bash
# 1. Install dependencies
npm install

# 2. Start full-stack dev server (Express + Vite on port 3000)
npm run dev

# 3. Type-check & production build
npm run lint
npm run build
```

Open **`http://localhost:3000`** in your browser.

---

## Project Structure

```text
├── server.ts                    # Express server, Listen Together WS/SSE sync, yt-dlp download pipeline
├── docs/
│   ├── hero-banner.svg          # Animated SVG hero header
│   ├── equalizer-divider.svg    # Animated waveform divider
│   └── architecture-flow.svg    # Animated system architecture diagram
├── src/
│   ├── App.tsx                  # Root layout, routing, queue, playlists, playback orchestration
│   ├── index.css                # Tailwind v4 theme, Liquid Glass system, dark/light tokens
│   ├── server/
│   │   └── ytmusicCore.ts       # kotlinYtmusicScraper-derived InnerTube scraper & lyrics engine
│   ├── hooks/
│   │   ├── useYouTubePlayer.ts  # YouTube IFrame controller backed by external playbackClock
│   │   ├── useUnifiedPlayer.ts  # Unified YouTube + offline local media engine
│   │   └── useListenTogether.ts # Dual-transport WS + HTTP/SSE Listen Together room client
│   ├── utils/
│   │   ├── playbackClock.ts     # External useSyncExternalStore clock eliminating 60fps re-renders
│   │   ├── downloadStore.ts     # IndexedDB offline vault manager (FLAC/M4A/MP3/MP4)
│   │   └── libraryStorage.ts    # Persistent playlists, likes, history & settings store
│   └── components/
│       ├── HomeView.tsx         # Listen Now hero stage, mood bar, editorial cards & shelves
│       ├── SearchView.tsx       # Browse categories + Top Result split search experience
│       ├── DetailViews.tsx      # Albums, Playlists, Artists, Downloads, Credits & Settings
│       ├── LyricsView.tsx       # Spatial Now Playing studio, synced lyrics & EQ menu
│       ├── ListenTogetherView.tsx # Real-time shared room lobby, 8-char code & live chat
│       ├── PlayerBar.tsx        # Desktop frosted LCD toolbar & slideable Liquid Glass mobile dock
│       ├── TrackRow.tsx         # Memoized tabular song row with quick actions
│       ├── Modals.tsx           # Queue drawer, Playlist picker, FLAC Download & Account modals
│       └── CoverArt.tsx         # Resilient no-referrer artwork frame with vector fallback
└── README.md
```

---

<img src="./docs/equalizer-divider.svg" alt="Animated Equalizer Divider" width="100%" />

## Credits

<div align="center">

### **Piyush Singh** *(Pen Name: **Senpai Ronzai**)*
*Single Creator, Owner & Architect of **Auronix***
*(Note: **Piyush Singh** is the creator's real name and **Senpai Ronzai** is his pen name — both belong to the exact same person.)*

Email (Primary): [`piyushsingh240995@gmail.com`](mailto:piyushsingh240995@gmail.com)
Email (Alias): [`senpaironzai@gmail.com`](mailto:senpaironzai@gmail.com)

<br />

### **kotlinYtmusicScraper**
*Core YouTube Music InnerTube Scraping & Discovery Architecture*

</div>
