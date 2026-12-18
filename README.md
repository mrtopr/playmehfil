<div align="center">

<img src="mehfil-logo.png" width="110" alt="Mehfil logo" />

# Play Mehfil

### Suno Dil Se 🎵 — a full-stack Bollywood & Indian music streaming experience

[![Live Web App](https://img.shields.io/badge/Live_App-playmehfil.vercel.app-8B5CF6?style=for-the-badge&logo=vercel&logoColor=white)](https://playmehfil.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-mrtopr%2Fplaymehfil-181717?style=for-the-badge&logo=github)](https://github.com/mrtopr/playmehfil)
[![License](https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge)](LICENSE)

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000)](frontend/package.json)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=fff)](frontend/package.json)
[![Zustand](https://img.shields.io/badge/Zustand-5-443E38)](frontend/package.json)
[![Hono](https://img.shields.io/badge/Hono-4-E36002?logo=hono&logoColor=fff)](backend/package.json)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=fff)](backend/prisma/schema.prisma)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=fff)](backend/prisma/schema.prisma)
[![FastAPI](https://img.shields.io/badge/FastAPI-ML%20service-009688?logo=fastapi&logoColor=fff)](ml-service/main.py)
[![AutoMix tests](https://img.shields.io/badge/AutoMix_tests-70%20passing-10B981?logo=vitest&logoColor=fff)](#testing)

[Features](#features) · [Architecture](#architecture) · [AutoMix](#automix-in-depth) · [Tech Stack](#tech-stack) · [Getting Started](#getting-started) · [API Reference](#api-reference) · [Deployment](#deployment) · [Testing](#testing)

</div>

![Play Mehfil desktop preview](preview-desktop.jpg)

**Mehfil** (the app brand) is a production-style, full-stack music platform for Bollywood and Indian music. It ships as a React 19 progressive web app (`frontend/`), a Hono TypeScript API backed by PostgreSQL (`backend/`), a FastAPI recommendation microservice (`ml-service/`), and a static promotional website (`showcase-site/`).

| | |
|---|---|
| 🌐 **Live web app** | <https://playmehfil.vercel.app> |
| 📦 **Repository** | <https://github.com/mrtopr/playmehfil> |
| 🎨 **Showcase website** | [`showcase-site/index.html`](showcase-site/index.html) (standalone static page, no build step) |
| 📜 **License** | [MIT](LICENSE) |

---

## Table of Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [AutoMix in Depth](#automix-in-depth)
- [AI & Recommendations](#ai--recommendations)
- [API Reference](#api-reference)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Usage Guide](#usage-guide)
- [Testing](#testing)
- [Deployment](#deployment)
- [Known Limitations & Notes](#known-limitations--notes)
- [Credits & Acknowledgements](#credits--acknowledgements)

---

## Features

### 🎧 Playback & audio engine

- **Dual-deck Web Audio player** — two `<audio>` elements (deck A/B) feed per-deck gain, 3-band EQ and filter nodes through a master bus (`frontend/src/utils/audioEngine.js`, `frontend/src/automix/engine/Deck.js`). AutoMix uses both decks; normal playback uses the active deck.
- **3-band graphic equalizer** (Bass / Mid / Treble) with presets — Flat, Bass Boost, Vocal Boost, Treble Boost, Rock and Pop (`EqualizerModal.jsx`).
- **Full-screen player** (`FullscreenPlayer.jsx`): large artwork with live visualizer badge, expandable synced-lyrics panel, like/add-to-playlist/share actions, "Up Next" strip, queue button, shuffle, repeat (`off` / `all` / `one`), and a **video mode** toggle for YouTube tracks.
- **Touch gestures** on the full-screen player: swipe left/right to change track, double-tap the artwork to seek forward, swipe down to close, with button-aware gesture guards.
- **Sleep timer** with fade-out (`SleepTimerModal.jsx`), **queue panel** with reorder/jump/play-next actions (`QueuePanel.jsx`), **mini player** docked above the mobile tab bar (`MiniPlayer.jsx`).
- **Media Session API** integration publishes title/artist/artwork to lock screens, media keys and OS controls.
- **Offline downloads** — `offlineStorage.js` stores audio + artwork blobs in IndexedDB (`mehfil_offline_db` → `tracks` store), transparently routing JioSaavn CDN URLs through `/api/audio/proxy` to avoid CORS. Saved tracks play from the local blob even when offline; the **Downloads** view in Library manages them.
- **Progressive Web App** — `public/manifest.json` (standalone, portrait, shortcuts, icons), `public/service-worker.js` (registered **only in production**; unregistered and caches cleared in dev to prevent stale Vite modules), and a `beforeinstallprompt` install handler surfaced in the sidebar.
- **Playlist sharing** — playlists can be shared as `/#share=<base64>` links and imported on the receiving browser; playlists, likes, history and preferences live in `localStorage` (no account required).

### 🎵 Catalogue & music sources

- **JioSaavn (primary source)** — search, songs, albums, artists, playlists, trending and new-release modules via the backend API; stream selection across **320 / 160 / 96 kbps** tiers (`Settings → Playback & Audio`) and artwork upgrade to 500×500.
- **YouTube Music fallback** — backend `/api/youtube/search` and `/api/youtube/stream` try **Piped instances → Invidious instances → direct YouTube results scrape** to resolve streams (with a title-based `saavn.dev` fallback when a video has no audio-only stream). Audio plays through an invisible IFrame player (`YouTubeHiddenPlayer.jsx`); `YouTubeIframePlayer.jsx` supports video playback.
- **Music source selector** — `Auto (Dual)`, `JioSaavn` or `YouTube`, persisted in `localStorage` (`mehfil_music_source`).
- **Audio proxy** — `GET /api/audio/proxy?url=…` streams allow-listed upstream audio through the API with HTTP **Range** support, used for offline downloads and AutoMix analysis.
- **Addons API** — a BitChord-style pluggable source contract (`/api/addons/manifest`, `/api/addons/search`, `/api/addons/stream/:id`) with a default JioSaavn-backed source.
- **Internet Archive helpers** — `frontend/src/api/archiveApi.js` searches archive.org public-domain movies by category and returns metadata, direct MP4 files and torrent links; `components/movies/MovieDownloadSection.jsx` renders a download panel. *(Helper module; not currently mounted on a route.)*

### 🎚️ AutoMix — Spotify-inspired seamless transitions

An independently built mixing engine under `frontend/src/automix/` (design and verification notes: [`docs/AUTOMIX_DESIGN.md`](docs/AUTOMIX_DESIGN.md)).

- **One-tap Mix** on album, playlist and artist pages — turns AutoMix on, starts the collection from track 1 and opens the full-screen player. With shuffle **off**, tracks advance in playlist order; with shuffle **on**, the next track is chosen by mix compatibility score (BPM + key + energy, already-played tracks excluded).
- **Real audio analysis in Web Workers** (`analysis/analysis.worker.js`, `dsp.js`, `phrases.js`) — 4096-point FFT, chroma with harmonic reinforcement, **Krumhansl–Schmuckler key detection**, tempo estimation with a 90–150 BPM prior, beat/downbeat grid, bar-phrase boundaries, intro/outro/drop/breakdown section detection, waveform peaks and energy curves.
- **Harmonic + rhythmic scoring** — Camelot wheel (`8A → 8A = 100`, neighbours `90`, relative major/minor `85`), BPM compatibility (half/double-tempo aware), energy/danceability and phrase alignment feed the transition plan.
- **Pitch-preserving time-stretch via WSOLA** (`stretch/wsola.js` + `wsola.worker.js`) — tempo-matched blends with an 8-second ramp back to original tempo.
- **Bar-aligned blends** — transition lengths in bars (2/4/8/12/16, default **8**), bar/downbeat snapping with ±10 ms nudge support, minimum 30-second track length.
- **8 transition presets** — `auto`, `fade`, `rise`, `blend`, `wave`, `melt`, `slam`, `custom`, composed from volume/EQ/effect axes (equal-power fades, centre bass swap, 3-band fade, low-pass/high-pass filter sweeps, echo send).
- **Explicit state machine** — `idle → preparing → analyzing → syncing → ready → transitioning → mixing → completed`, with cancelled/skipped/disabled handling and stale-preparation guards (`engine/stateMachine.js`, `AutoMixEngine.js`).
- **Takeover UI** — `AutoMixOverlay.jsx` appears only during the actual blend (~6 s anticipation), showing the incoming artwork with a progress ring, "Up next" title/artist, a waveform seam (`BlendWaveform.jsx`) and a real `AnalyserNode` visualizer (`AutoMixVisualizer.jsx`). It lives at player level so the normal player fades and blurs behind it.
- **Honest fallback** — JioSaavn CDN audio is processable and mixable; YouTube audio comes from a cross-origin IFrame and cannot be routed into Web Audio, so those tracks use the normal handover. Playback never breaks.

### 💬 Listen Together — real-time group listening

- Host creates a room and gets a code in the form **`MEHFIL-XXXX`** and a share link **`/#listen=CODE`**; friends join from the link or the **Listen Together** panel in the top bar.
- Real-time sync over **PieSocket WebSocket** (`wss://free.blr2.piesocket.com/v3/<code>?api_key=…&notify_self=1`) with automatic 3-second reconnect and a **BroadcastChannel** fallback (`mehfil_sync_channel`) for tabs in the same browser.
- Syncs current track, play/pause, seek position, queue and index, shuffle and repeat; displays participants, lets the host kick members, and listeners request a fresh state snapshot on join. Listener playback actions are routed through the session; the host rebroadcasts state on changes.
- Configure your own key with `VITE_PIESOCKET_API_KEY`; without it the app falls back to a bundled public demo key (rate-limited).

### 🔤 Synced lyrics & song recognition

- **Multi-provider lyrics** — backend `GET /api/lyrics` races and scores results from **LRCLIB → NetEase → QQ Music → Kugou → lyrics.ovh** (synced LRC preferred, plain text last), with an LRU cache; the frontend falls back to direct LRCLIB and lyrics.ovh lookups when the aggregator is unavailable. Provider preference is configurable in **Settings → Lyrics & ID**.
- **Karaoke-style lyrics panel** in the full-screen player — active line highlight and auto-scroll, pauses auto-follow while you scroll manually with a **"Sync with song"** pill, tap any synced line to seek, loading/error states and retry, session-level cache keyed by song so switching tracks never flashes stale lyrics.
- **Shazam-style recognition** — the mic button in the top bar records a short sample and posts it to `POST /api/recognize` (AudD API, token from `AUDD_API_TOKEN` or Settings); the identified song is then searched and played.
- **Scrobbling endpoint** — `POST /api/scrobble` submits plays to Last.fm and/or ListenBrainz when the corresponding env tokens are configured.

### 🎨 Discovery, theming & personalization

- **5 "Universes"** (`frontend/src/config/universes.js`) — each bundles its own colour skin, hero copy, category chips, trending searches and language: **Bollywood** (Emerald Aurora & Gold), **English / Global** (Electric Violet & Neon Cyan), **Desi Hip-Hop** (Graphite & Flame Orange), **90s Retro** (Vintage Amber & Sepia), **Bhojpuri Dhamaka** (Saffron & Ruby Crimson). Switch from the top bar; the choice persists.
- **5 colour themes** (`themeManager.js`) — Emerald Aurora, Royal Purple, Sunset Crimson, Noir Gold and Obsidian Mono — plus **dynamic album colour extraction** via `node-vibrant` that writes `--album-dominant`, `--album-accent` and `--album-secondary` CSS variables as tracks change.
- **3D artwork cards on the home screen** — `components/common/Card3D.jsx` is a pointer-tracked 3D tilt card (up to ±5° `rotateX`/`rotateY` at `perspective(1000px)`, three elevation/shadow levels, glassmorphism surface and hover glow). `Home.jsx` wraps **albums** (`AlbumCard3D`), **songs** (`SongCard3D`), **playlists** (`PlaylistCard3D`) and **artists** (`ArtistCard3D`) in it; `SectionPage.jsx` reuses it for section grids. Song cards also show an animated equalizer badge while playing and a quick play/pause button.
- **Onboarding** — first-run "Pick Your Vibe" genre selector saved to `localStorage`; the home feed personalises from favourite genres, top artists and recently played tracks.
- **Home page** — time-of-day greeting, hero banner with universe copy, recent-artwork backdrop, "Jump back in" quick row, category chips ("Browse by Category"), trending songs, new-release albums, featured playlists, popular artists and "Made for You" shelves.
- **Search** — global search across songs, albums, artists and playlists with debouncing; results are re-ranked client-side by **relative similarity** (`utils/relativeSearch.js`) instead of exact-text matching, with trending search pills per universe and recent queries.
- **Collection pages** — album/playlist/artist detail pages with play-all, shuffle, **Mix**, like and add-to-playlist actions.
- **Listening Stats** (`/stats`) — total listening time, top artists and top genres from recorded playback telemetry (signed-in users).
- **PWA-ready UI** — responsive desktop sidebar vs mobile tab bar, ambient animated background (`BackgroundAnimation.jsx`), reduced-motion support in the showcase and AutoMix overlay.

### 🔐 Accounts, telemetry & backend services

- **JWT authentication** — bcryptjs hashing (cost 10), 7-day HS256 tokens signed with `JWT_SECRET`, endpoints for register, login, profile fetch/update, and password reset token generation/consumption. Browsing, playlists, likes and offline downloads work without an account; signing in enables telemetry-driven stats and recommendations.
- **Playback telemetry** — `POST /api/telemetry/events` upserts the track and stores a `PlaybackEvent` (`play_started`, `play_completed`, `skipped`, `repeated`, with context source and listened duration) for signed-in users; the same events feed the ML taste profile.
- **Favorites API** — lightweight `GET/POST/DELETE /api/favorites` endpoints keyed by `userId` / `trackId` (local "liked songs" remain the primary UI store).
- **Prisma data model** — `User`, `PasswordResetToken`, `Track`, `PlaybackEvent`, `Playlist`, `PlaylistTrack`, `Favorite`, `DownloadedTrack` on PostgreSQL (Neon serverless adapter on edge runtimes).
- **OpenAPI 3.1 + Scalar** — every route is declared with `@hono/zod-openapi`; interactive docs at `/docs`, raw spec at `/swagger`, and an HTML/JSON landing dashboard at `/`.

### 🖥️ Showcase website

`showcase-site/` is a self-contained static landing page (HTML + CSS + vanilla JS, no dependencies) with hero, the listening experience, feature cards (synced lyrics, offline mode, Android Auto, privacy), integrations, philosophy, community links, FAQ accordion, and footer. `assets/script.js` handles the scrolled nav state, accessible mobile menu, IntersectionObserver reveal animations (respecting `prefers-reduced-motion`) and the FAQ accordion. It links to the live web app, GitHub repository/releases/issues and the MIT licence.

---

## Screenshots

| Desktop | Mobile |
|---|---|
| ![Desktop preview](preview-desktop.jpg) | ![Mobile preview](showcase-site/assets/images/screenshot-mobile.png) |

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19.2, Vite 5.4, React Router 7.13, Zustand 5 (player, playlists, auth, universe, YouTube stores), Motion 12, `@phosphor-icons/react`, `lucide-react` + `lucide`, `@radix-ui/react-tooltip`, `node-vibrant` 4 (album colour extraction), Web Audio API, Web Workers, IndexedDB, Media Session API, Service Worker + Web App Manifest |
| **Frontend tooling** | Vitest 3.2 (unit), Playwright 1.65 (E2E), `@vitejs/plugin-react`, manual Rollup vendor chunks (`vendor-react`, `vendor-icons`, `vendor-core`) |
| **Backend** | Hono 4.7 (`@hono/node-server`, `@hono/zod-openapi`, `@scalar/hono-api-reference`), TypeScript 5.8, Zod, Prisma 6 + `@neondatabase/serverless` + `@prisma/adapter-neon`, bcryptjs 3, jsonwebtoken 9, node-forge (JioSaavn link decryption), dotenv; esbuild bundling for Vercel, tsx for dev, wrangler 4 for Cloudflare Workers |
| **Database** | PostgreSQL (Neon serverless in production; any Postgres works locally) |
| **ML service** | Python 3.11 (Docker image), FastAPI, Uvicorn, Pydantic, NumPy, scikit-learn (cosine similarity, TF-IDF) |
| **Realtime sync** | PieSocket WebSocket gateway + BroadcastChannel fallback |
| **External integrations** | JioSaavn (primary catalogue/streams), YouTube via Piped/Invidious, AudD (recognition), LRCLIB/NetEase/QQ/Kugou/lyrics.ovh (lyrics), Last.fm & ListenBrainz (scrobbling), Internet Archive (public-domain movies) |
| **Showcase** | Static HTML, CSS custom properties, vanilla JS, Google Fonts (Geist, DM Sans, Playfair Display) |

---

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser — React 19 PWA (frontend/)"]
        UI["Pages & Components<br/>Home · Search · Library · Players · Settings"]
        STORE["Zustand stores<br/>player · playlists · auth · universe"]
        AM["AutoMix engine<br/>(2 Web Audio decks + Workers)"]
        YT["Hidden YouTube IFrame player"]
        IDB[("IndexedDB<br/>offline audio blobs")]
        UI --> STORE
        STORE --> AM
        STORE --> YT
        STORE --> IDB
    end

    subgraph API["Backend — Hono TypeScript (backend/)"]
        HONO["REST API /api/*<br/>OpenAPI + Scalar docs"]
        PX["/api/audio/proxy<br/>allow-listed Range proxy"]
        HONO --> PX
    end

    subgraph Data["Data & external services"]
        PG[("PostgreSQL (Neon)<br/>Prisma 6")]
        ML["FastAPI ML service<br/>(ml-service/)"]
        PIE["PieSocket WebSocket<br/>Listen Together"]
        UP["JioSaavn · YouTube (Piped/Invidious)<br/>lyrics providers · AudD · Archive.org"]
    end

    STORE -- "fetch JSON (JWT Bearer)" --> HONO
    STORE <-- "WebSocket sync" --> PIE
    HONO --> PG
    HONO --> ML
    HONO --> UP
    PX --> UP
    AM -- "routable audio bytes" --> PX
```

**Request flow highlights**

- **Playback:** `usePlayerStore.playSong()` resolves a stream (JioSaavn direct URL or proxied YouTube stream) and plays it on the active deck; with AutoMix enabled the engine pre-analyzes the next track in Workers while the current track plays.
- **API base URL resolution** (`frontend/src/api/client.js`): `VITE_API_URL` → `?apiBase=` query param → `localStorage.mehfilApiBaseUrl` → on localhost/private IPs `http://<host>:3001` → same-origin (production). In dev, Vite proxies `/api` to `http://localhost:3001`.
- **Backend runtimes:** `backend/src/server.ts` detects Cloudflare Workers/Edge vs Node and only starts `@hono/node-server` on plain Node; the same Hono app is exported for Vercel (`api/index.ts`) and Workers. `common/prisma.ts` uses `@prisma/adapter-neon` on edge runtimes and a standard `PrismaClient` on Node, loading `.env` via `process.loadEnvFile` when needed.
- **CORS:** `backend/src/app.ts` allows `FRONTEND_URL` origins (comma-separated) plus `http://localhost:5173`, `:5175`, `:3000`, `https://playmehfil.vercel.app` and any localhost/loopback origin.
- **Errors:** OpenAPI routes return Zod-validated shapes; unknown routes return `{ success: false, message: "route not found, check docs at /docs" }`; unhandled errors are normalised to `{ success, message }` with the original status.

---

## Project Structure

```text
playmehfil/
├── frontend/                        # React 19 + Vite SPA (installable PWA)
│   ├── public/                      # manifest.json, service-worker.js, robots.txt, sitemap.xml, icons/artwork
│   ├── e2e/                         # 7 Playwright specs (routes, search, playback, player, library, mobile, universes)
│   ├── src/
│   │   ├── api/                     # client.js (base URL, endpoints, 5-min cache) · archiveApi.js (Internet Archive)
│   │   ├── automix/                 # AutoMix engine
│   │   │   ├── analysis/            # analysis.worker.js, dsp.js, phrases.js, TrackAnalyzer.js
│   │   │   ├── engine/              # AutoMixEngine.js, Deck.js, stateMachine.js, events.js, transitionCurves.js
│   │   │   ├── scoring/             # camelot.js, compatibility.js
│   │   │   ├── stretch/             # wsola.js, wsola.worker.js
│   │   │   ├── providers/           # adapter registry + jiosaavn.js, youtube.js
│   │   │   ├── ui/                  # AutoMixOverlay.jsx, AutoMixVisualizer.jsx, BlendWaveform.jsx
│   │   │   ├── __tests__/           # scoring / audio / engine vitest suites (70 tests)
│   │   │   └── index.js             # singleton engine bound to the two shared <audio> decks
│   │   ├── components/
│   │   │   ├── common/              # Card3D, AddToPlaylist, UniverseSwitcher, BackgroundAnimation, LordIcon, Tooltip, CraftedBySignature
│   │   │   ├── icons/               # Generated SVG icon components (index.jsx + individual icons)
│   │   │   ├── layout/              # Sidebar, TopBar (search, mic recognition, Listen Together), MobileTabBar, LoginModal
│   │   │   ├── movies/              # MovieDownloadSection (Archive.org download UI)
│   │   │   └── player/              # FullscreenPlayer, MiniPlayer, QueuePanel, EqualizerModal, SleepTimerModal, YouTube players
│   │   ├── config/                  # universes.js — 5 universe skins/categories/trending presets
│   │   ├── hooks/                   # useBackButtonClose.js
│   │   ├── pages/                   # Home, Search, Library, Artists, Genres, CollectionDetails, SectionPage, Settings, Stats, About, Legal, Auth
│   │   ├── store/                   # usePlayerStore (71 KB), usePlaylistStore, useAuthStore, useUniverseStore, useYouTubeStore
│   │   ├── styles/                  # Stats.css (global stylesheets live in frontend/styles/)
│   │   ├── utils/                   # audioEngine, autoMix scoring helpers, offlineStorage, lyricsProvider, recommendations,
│   │   │                            # relativeSearch, history, themeManager, colorExtractor, telemetry, genreProfiles, moodConfig, helpers
│   │   ├── App.jsx                  # Routes, app shell, hash-link handling (#listen=, #share=), health keep-alive ping
│   │   └── main.jsx                 # Entry, CSS import order, service-worker registration, PWA install prompt
│   ├── styles/                      # brand-identity, noir-gold-theme, mini-player, fullscreen-player, audio-visualizer,
│   │                                # micro-delights, mobile-redesign, settings, universes (+ root styles.css)
│   ├── index.html                   # Meta/OG/Twitter tags, JSON-LD, fonts, manifest links
│   ├── vite.config.js / vitest.config.js / playwright.config.js
│   ├── vercel.json                  # SPA rewrite → /index.html
│   ├── package.json · package-lock.json · bun.lock
│   ├── .env.example                 # Frontend env template
│   └── PRODUCTION.md                # Vercel + Cloudflare Workers deployment notes
│
├── backend/                         # Hono TypeScript API (Node / Vercel / Cloudflare Workers)
│   ├── api/                         # Vercel serverless entry: index.ts (__vpath restore), [...route].ts
│   ├── prisma/schema.prisma         # User, PasswordResetToken, Track, PlaybackEvent, Playlist, PlaylistTrack, Favorite, DownloadedTrack
│   ├── src/
│   │   ├── common/                  # prisma.ts (Neon adapter / Node client), helpers (fetch, link/crypto), constants, models, types
│   │   ├── modules/                 # 17 modules, each with controller (+ service/use-cases/models/helpers):
│   │   │                            # auth, health, modules, search, songs, albums, artists, playlists, audio, lyrics, youtube,
│   │   │                            # ml, telemetry, favorites, recognition, scrobble, addons
│   │   ├── pages/home.tsx           # API landing dashboard (HTML in browser, JSON on Accept: application/json)
│   │   ├── app.ts                   # OpenAPIHono app: env bridging, CORS, logging, /docs Scalar UI, /swagger, fallbacks
│   │   └── server.ts                # Runtime detection + Node server (default port 3001) + default export for edge
│   ├── package.json · package-lock.json · tsconfig.json
│   ├── vercel.json                  # Rewrites /, /docs, /swagger → /api/index?__vpath=…
│   ├── wrangler.toml                # Cloudflare Worker config (name = mehfil-api, nodejs_compat, vars)
│   ├── .env.example                 # Backend env template
│   ├── README.md                    # Module-level backend notes
│   └── scripts/tests helpers        # start/test PowerShell scripts, restart-backend.ps1, test-*.mjs
│
├── ml-service/                      # Python FastAPI recommendation microservice
│   ├── main.py                      # Feature store, taste vectors, cosine recommendations, TF-IDF rank-search, CORS, /health
│   ├── seed_data.py                 # Posts 100 mock tracks (bpm/energy/valence) to /api/ml/features
│   ├── requirements.txt             # fastapi, uvicorn, pydantic, scikit-learn, numpy
│   └── Dockerfile                   # python:3.11-slim, EXPOSE 7860
│
├── showcase-site/                   # Static promotional website (no build step)
│   ├── index.html                   # Hero, experience, features, integrations, about, community, FAQ, footer
│   └── assets/                      # style.css, script.js, images/ (logo, screenshots, preview)
│
├── docs/
│   ├── API_DOCS.md                  # Condensed REST endpoint reference (runtime /docs is authoritative)
│   └── AUTOMIX_DESIGN.md            # AutoMix engineering design, bugs fixed, test & live-verification notes
│
├── .github/workflows/health-keepalive.yml   # Optional 5-min cron pinging BACKEND_HEALTH_URL (git-ignored unless force-added)
├── .gitignore · LICENSE (MIT) · bunfig.toml
├── README.md · README.old.md        # This README + previous README backup
├── preview-desktop.jpg · mehfil-logo.png · dp.png
└── google3331008d037c388d.html      # Google Search Console verification file
```

---

## AutoMix in Depth

> Full engineering documentation, formula notes, fixed bugs and live-verification results live in [`docs/AUTOMIX_DESIGN.md`](docs/AUTOMIX_DESIGN.md).

**User flow:** open an album/playlist/artist → press **Mix** → track 1 starts, AutoMix is enabled and the full-screen player opens. While a track plays, the engine prepares the next track (~30 s ahead) in the background; ~6 s before the blend the takeover screen anticipates the transition, then runs `preparing → analyzing → syncing → ready → transitioning → mixing → completed` and commits the handover to the store (`commitMixHandover`, `setActiveDeck`).

| Area | Implementation |
|---|---|
| **Orchestrator** | `engine/AutoMixEngine.js` — deck ownership, scheduling, state machine, typed events (`engine/events.js`), never prepares while a blend is active, drops stale preparations |
| **Deck graph** | `engine/Deck.js` — `element → source → gain → EQ → filter → master` per deck |
| **Analysis** | `TrackAnalyzer.js` + Web Workers: tempo, beats/downbeats, key/Camelot, energy, danceability, phrases (bars), sections, waveform/energy curves; cached per track for the session |
| **Scoring** | `scoring/camelot.js` (key wheel + compatibility) and `scoring/compatibility.js` (BPM, key, energy, phrase weighting → transition plan/score) |
| **Time-stretch** | `stretch/wsola.js` — pitch-preserving WSOLA rendered off-main-thread for the transition window; the rest of the incoming track streams at `playbackRate` with an 8 s ramp back to 1.0× |
| **Curves/presets** | `engine/transitionCurves.js` — option tables (volume × EQ × effect), 8 presets (`auto`, `fade`, `rise`, `blend`, `wave`, `melt`, `slam`, `custom`), equal-power blend law, bass hand-over, filter sweeps, echo send, clamping |
| **Providers** | `providers/index.js` registry with `jiosaavn.js` (direct CDN audio → processable via `/api/audio/proxy`) and `youtube.js` (IFrame playback → not processable; reports the reason) |
| **UI** | `ui/AutoMixOverlay.jsx` takeover, `AutoMixVisualizer.jsx` (real `AnalyserNode` data), `BlendWaveform.jsx` (measured waveforms around the blend), badge in the full-screen player, toggle in Settings |
| **Tests** | `__tests__/scoring.test.js` (31), `audio.test.js` (21), `engine.test.js` (18) — **70 tests passing** with `npm test` in `frontend/` |

---

## AI & Recommendations

The optional **FastAPI** microservice (`ml-service/main.py`) powers recommendations and search re-ranking. The backend proxies all calls so the browser never talks to it directly.

**How it works (MVP implementation):**

1. **Track features** — each track has a 3-D vector `[bpm, energy, valence]`. Features can be posted via `POST /api/ml/features`; unknown tracks get a deterministic pseudo-vector derived from the track ID (`seed = sum(ord(c))`, BPM 80–160, energy/valence 0–1).
2. **Taste profile** — `POST /api/ml/update-profile` receives `{ user_id, track_id, event_type }`:
   - `play_completed` → `user += 0.1 × (track − user)`
   - `skipped` → `user −= 0.05 × (track − user)`
3. **Recommendations** — `POST /api/ml/recommend` blends `0.7 × current_track + 0.3 × user_taste`, applies time-of-day context (22:00–05:00 lowers BPM ×0.8 and energy ×0.7; 06:00–11:00 and 15:00–18:00 raise BPM ×1.1 and energy ×1.15), then ranks known tracks by **cosine similarity** and returns the top `limit`.
4. **Relative search ranking** — `POST /api/ml/rank-search` scores candidates with **TF-IDF character n-grams (2–4)** cosine similarity plus exact/prefix title boosts, so approximate queries still surface the right song.
5. **Persistence** — the MVP stores features and user vectors in **in-memory Python dicts** (reset on restart; no pgvector yet). Run `python seed_data.py` after starting the service to load 100 mock tracks.

**Telemetry loop:** signed-in playback emits `POST /api/telemetry/events`; completed/skipped events also call `POST /api/ml/update-profile` (proxied through the backend). Backend proxy endpoints and their fallbacks are listed in the [API Reference](#api-reference).

---

## API Reference

- **Base URL (local):** `http://localhost:3001`
- **Interactive docs (Scalar UI):** `GET /docs` · **OpenAPI 3.1 JSON:** `GET /swagger` · **Landing dashboard:** `GET /`
- **Auth header** where required: `Authorization: Bearer <jwt>`
- Most endpoints respond with `{ success: true, data: … }` (some return payloads directly, e.g. `/api/health`). See [`docs/API_DOCS.md`](docs/API_DOCS.md) for a condensed reference; the runtime `/docs` is authoritative.

| Module | Method & Path | Notes |
|---|---|---|
| **System** | `GET /` | HTML dashboard for browsers, JSON with `Accept: application/json` |
| | `GET /api/health` | Pings PostgreSQL (`SELECT 1`) with one reconnect retry → `{ ok, db, latencyMs, uptimeSeconds, timestamp }`; `503` if DB unreachable |
| **Auth** | `POST /api/auth/register` | `{ name, email, password }` → creates user (bcrypt hash), returns 7-day JWT |
| | `POST /api/auth/login` | `{ email, password }` → `{ success, token, user }` |
| | `GET /api/auth/me` | Bearer token → current profile |
| | `PATCH /api/auth/me` | Bearer token → update name / profile image |
| | `POST /api/auth/forgot-password` | `{ email }` → creates reset token (logged to server console; no mail provider wired) |
| | `POST /api/auth/reset-password` | `{ token, password }` → consumes token and sets the new password |
| **Discovery** | `GET /api/modules?language=hindi,english` | Trending songs, new-release albums, featured playlists |
| | `GET /api/trending` | Trending songs shortcut |
| **Search** | `GET /api/search?query=` | Global search across songs, albums, artists, playlists |
| | `GET /api/search/songs?query=&language=&limit=&page=` | Scoped song search |
| | `GET /api/search/albums?query=&limit=&page=` | Scoped album search |
| | `GET /api/search/artists?query=&limit=&page=` | Scoped artist search |
| | `GET /api/search/playlists?query=&language=&limit=&page=` | Scoped playlist search |
| **Songs** | `GET /api/songs?ids=…` or `?link=…` | Song details and stream URLs |
| | `GET /api/songs/:id` | Single song |
| | `GET /api/songs/:id/suggestions?limit=` | Song radio / next-track suggestions |
| **Albums** | `GET /api/albums?id=…` | Album metadata + tracklist |
| **Artists** | `GET /api/artists?id=…` / `GET /api/artists/:id` | Artist profile, top songs, albums |
| | `GET /api/artists/:id/songs?page=&sortBy=&sortOrder=` | Paginated artist songs |
| | `GET /api/artists/:id/albums?page=` | Artist albums |
| **Playlists** | `GET /api/playlists?id=…&page=&limit=` | Playlist details and tracks |
| **YouTube** | `GET /api/youtube/search?query=` | Search YouTube Music (Piped → Invidious → scrape fallback) |
| | `GET /api/youtube/stream?id=` | Resolve a playable audio stream URL |
| **Audio** | `GET /api/audio/proxy?url=…` | Allow-listed audio proxy with `Range` support (analyses, offline downloads) |
| **Lyrics** | `GET /api/lyrics?title=&artist=&album=&duration=&provider=` | Aggregated lyrics (synced LRC preferred) from LRCLIB, NetEase, QQ, Kugou, lyrics.ovh |
| | `GET /api/lyrics/providers` | List available lyric providers |
| **ML (proxy)** | `POST /api/ml/recommend` | `{ user_id, current_track_id, limit, client_hour }` → next-track recommendation (returns `success: false` gracefully if ML is offline) |
| | `GET /api/ml/recommendations/:trackId?limit=` | Proxies to the ML service; `503` when unavailable |
| | `GET /api/ml/features/:trackId` | Track feature vector |
| | `POST /api/ml/update-profile` | `{ user_id, track_id, event_type }` → taste update |
| **Telemetry** | `POST /api/telemetry/events` | Record a playback event; upserts the `Track` and stores a `PlaybackEvent` |
| | `GET /api/telemetry/stats?userId=` | Aggregated stats: `totalListeningTimeMinutes`, `topArtists`, `topGenres` |
| **Favorites** | `GET /api/favorites?userId=` · `POST /api/favorites` · `DELETE /api/favorites/:trackId?userId=` | Lightweight favourites keyed by `userId`/`trackId` |
| **Recognition** | `POST /api/recognize` | `multipart/form-data` with `file` (audio sample) and optional `api_token` (or `AUDD_API_TOKEN`) → AudD identification |
| **Scrobble** | `POST /api/scrobble` | `{ trackId, title, artist, album?, durationMs?, timestamp?, provider: lastfm \| listenbrainz \| both }` |
| **Addons** | `GET /api/addons/manifest` | Source manifest and capabilities |
| | `GET /api/addons/search?q=&source=` | Search via a pluggable addon source |
| | `GET /api/addons/stream/:id?quality=&atmos=` | Resolve a stream from an addon source |

---

## Getting Started

### Prerequisites

| Requirement | Notes |
|---|---|
| **Node.js 20+** and npm | Tested with Node 24 / npm 11. The frontend also has a `bun.lock` if you prefer Bun. |
| **PostgreSQL** | Neon (recommended, serverless), Supabase, Railway or a local Postgres instance. Only needed for auth, telemetry/stats and favourites; browsing plays via the API without it once the server starts. |
| **Python 3.10+** | Only for the optional ML service (`ml-service/`). |
| **Optional keys** | PieSocket key (Listen Together), AudD token (recognition), Last.fm / ListenBrainz (scrobbling). |

### 1. Clone

```bash
git clone https://github.com/mrtopr/playmehfil.git
cd playmehfil
```

### 2. Backend (`http://localhost:3001`)

```bash
cd backend
cp .env.example .env          # set DATABASE_URL, JWT_SECRET, FRONTEND_URL (see below)
npm install                   # postinstall runs `prisma generate`
npx prisma db push            # creates the PostgreSQL tables from prisma/schema.prisma
npm run dev                   # tsx watch with --env-file=.env → http://localhost:3001
```

- Open <http://localhost:3001/api/health>, <http://localhost:3001/docs> and <http://localhost:3001/swagger> to verify.
- Auth signs tokens with `JWT_SECRET`; if it is unset the code falls back to a development default — **always set a strong secret in production**.

### 3. Frontend (`http://localhost:5173`)

```bash
cd frontend
cp .env.example .env          # optional in dev: leave VITE_API_URL empty to use the Vite proxy
npm install
npm run dev                   # Vite on http://localhost:5173, proxies /api → http://localhost:3001
```

Open <http://localhost:5173>. For a production preview: `npm run build && npm run preview`.

### 4. ML service (`http://localhost:8000`, optional)

```bash
cd ml-service
python -m venv venv
# Windows: .\venv\Scripts\activate
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
# optional: seed 100 mock tracks in another terminal
python seed_data.py
```

Point the backend at it with `ML_SERVICE_URL=http://localhost:8000`. Docker is also provided:

```bash
docker build -t mehfil-ml ./ml-service
docker run --rm -p 7860:7860 mehfil-ml   # honours $PORT, defaults to 7860
```

### 5. Showcase website

No build step — open `showcase-site/index.html` directly or serve the folder:

```bash
npx serve showcase-site        # or: python -m http.server 8080 --directory showcase-site
```

---

## Environment Variables

### Backend — `backend/.env`

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string (Neon/Supabase/local, e.g. `postgresql://user:pass@host/db?sslmode=require`) used by Prisma and the Neon adapter |
| `JWT_SECRET` | ✅ in production | Secret for signing/verifying 7-day JWTs. Falls back to a hard-coded dev value if omitted — never rely on that in production |
| `FRONTEND_URL` | recommended | Comma-separated list of extra allowed CORS origins (e.g. `http://localhost:5173,https://playmehfil.vercel.app`). Built-in defaults already allow localhost:5173/5175/3000 and `https://playmehfil.vercel.app` |
| `ML_SERVICE_URL` | optional | Base URL of the FastAPI service (`http://localhost:8000` default; deployed URL in `wrangler.toml`) |
| `AUDD_API_TOKEN` | optional | AudD token for `/api/recognize` (a request may also pass `api_token`; `test` is the AudD sample token) |
| `LASTFM_API_KEY`, `LASTFM_API_SECRET` | optional | Last.fm scrobbling via `/api/scrobble` |
| `LISTENBRAINZ_TOKEN` | optional | ListenBrainz scrobbling via `/api/scrobble` |
| `PORT` | optional | Node server port (default **3001**) |

### Frontend — `frontend/.env`

| Variable | Required | Purpose |
|---|---|---|
| `VITE_API_URL` | production ✅ | Backend base URL (e.g. `https://your-backend.workers.dev`). Leave empty in dev to use the Vite `/api` proxy, or set it to `http://localhost:3001` |
| `VITE_PIESOCKET_API_KEY` | optional | PieSocket key for Listen Together; falls back to a bundled demo key (rate-limited) |
| `VITE_ML_SERVICE_URL` | optional | Listed in `.env.example`; the app currently calls ML endpoints through the backend proxy, not directly |

Runtime API overrides without rebuilding: append `?apiBase=https://my-api.example.com` or set `localStorage.mehfilApiBaseUrl`.

### ML service

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `7860` in Docker (`8000` for local uvicorn) | Uvicorn listening port |
| `ALLOWED_ORIGINS` | empty | Extra comma-separated origins (parsed in `main.py`; the CORS middleware currently allows `*` for GET/POST/OPTIONS) |

---

## Usage Guide

1. **First launch** — pick favourite genres in the "Pick Your Vibe" onboarding (or skip). Switch **Universes** from the top bar and **themes** from Settings.
2. **Home** — browse the hero banner, "Jump back in", category chips, trending songs, new releases, playlists, artists and "Made for You" shelves. Hover/touch the 3D cards to see the tilt and depth effect; press play on a card to start listening immediately.
3. **Search** — type in the top search bar; trending pills per universe fill the empty state. Results mix songs, albums, artists and playlists, re-ranked by relative similarity.
4. **Play & navigate** — use the mini player or expand to the full-screen player; tap the artwork/lines for synced lyrics, open the queue, EQ, sleep timer, toggle shuffle/repeat, like the track, add to a playlist or share it. On mobile, use the bottom tab bar.
5. **Mix (AutoMix)** — open any album/playlist/artist and press **Mix**; enable/disable it any time from the player options or Settings. Watch the takeover screen when a blend begins.
6. **Listen Together** — click the broadcast icon in the top bar → **Create session** (share the `/#listen=…` link or the `MEHFIL-XXXX` code) → friends join with **Join**. The host controls playback; everyone follows.
7. **Offline** — save a song or playlist from Library/Downloads (`download` icon on song rows); saved tracks appear under Downloads and play from IndexedDB.
8. **Recognize a song** — press the mic button in the top bar, allow microphone access, and let AudD identify and play the match.
9. **Account & stats** — register or sign in from the sidebar/Settings to record playback telemetry and view **Stats** (total minutes, top artists, top genres). Guests can still play everything and keep playlists/likes locally.

---

## Testing

| Suite | Command | Result / Notes |
|---|---|---|
| **Frontend unit (Vitest)** | `cd frontend && npm test` | **3 files · 70 tests passing** — `scoring.test.js` (31), `audio.test.js` (21), `engine.test.js` (18). Covers Camelot compatibility, BPM/energy/phrase scoring, transition curves, tempo/key detection, WSOLA pitch preservation, structure detection, provider adapters, preparation/transition lifecycle and the state machine. `npm run test:watch` for watch mode. |
| **Frontend E2E (Playwright)** | `cd frontend && npm run test:e2e` | 7 specs under `e2e/` (routes, search/discovery, playback controls, full-screen player, library/playlists, mobile viewport, universe switcher) run on **Desktop Chrome** + **Pixel 5**. The config has no `webServer` — start the app yourself (e.g. `npm run dev -- --port 5174`) or set `PLAYWRIGHT_BASE_URL`. Reports: `playwright-report/`, `test-results/report.json`. |
| **Backend (Vitest)** | `cd backend && npm test` | The script (`vitest run`) is configured but **no backend test files exist yet**, so it currently exits with “No test files found”. |
| **Frontend production build** | `cd frontend && npm run build` | Vite build verified — outputs `dist/` with manual vendor chunks (`vendor-react`, `vendor-icons`, `vendor-core`) and route-level lazy chunks. |
| **Backend type-check / build** | `cd backend && npm run build` | Runs `prisma generate && tsc` (requires the Prisma client). `npm run vercel-build` produces `dist/vercel-app.mjs` with esbuild. |

A `.github/workflows/health-keepalive.yml` workflow is included (every 5 minutes, pings `secrets.BACKEND_HEALTH_URL`) to keep serverless Postgres warm; the app also pings `/api/health` every 4 minutes while the tab is visible.

---

## Deployment

### Frontend → Vercel

- Root directory: `frontend` · Build command: `npm run build` · Output: `dist`
- `frontend/vercel.json` rewrites every path to `/index.html` for SPA routing.
- Set `VITE_API_URL` to the deployed backend URL (see `frontend/PRODUCTION.md`), then redeploy so Vite injects it.

### Backend → Vercel (serverless)

- Root directory: `backend` · Build command: `npm run vercel-build` (`prisma generate && esbuild src/server.ts --bundle --platform=node --format=esm --outfile=dist/vercel-app.mjs --packages=external`)
- `backend/vercel.json` rewrites `/`, `/docs`, `/swagger` to `/api/index?__vpath=…`; `api/index.ts` restores the original path and query before handing off to Hono via `@hono/node-server/vercel`.
- Set `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, and optionally `ML_SERVICE_URL`, `AUDD_API_TOKEN`, `LASTFM_API_KEY`, `LASTFM_API_SECRET`, `LISTENBRAINZ_TOKEN`.

### Backend → Cloudflare Workers (edge)

- `wrangler.toml` declares `name = "mehfil-api"`, `main = "src/server.ts"`, `compatibility_date = "2026-01-01"`, `nodejs_compat`, and vars `FRONTEND_URL` / `ML_SERVICE_URL`.
- Deploy with `npx wrangler deploy`; provide `DATABASE_URL` and `JWT_SECRET` as Worker secrets. On edge runtimes Prisma switches to `@prisma/adapter-neon` automatically.

### Backend → plain Node / container

- `npm run build && npm start` (or `npx tsx src/server.ts`) runs `@hono/node-server` on `$PORT` (default 3001). Suitable for Render, Railway, Fly.io or any container.

### ML service → Render / Railway / Hugging Face Spaces / Docker

- `ml-service/Dockerfile` builds a `python:3.11-slim` image exposing port **7860** (configurable via `PORT`), ideal for container hosts and Spaces. Set `ML_SERVICE_URL` on the backend to the public service URL.

### Showcase website → any static host

- Upload the `showcase-site/` folder to GitHub Pages, Netlify, Vercel or Cloudflare Pages. No build step is required.

---

## Known Limitations & Notes

- **Unofficial upstream catalogue** — the backend depends on JioSaavn's internal endpoints (including `node-forge` link decryption) and on Piped/Invidious/YouTube scraping for the YouTube fallback; upstream API changes or rate limits can break search/streaming without notice.
- **AutoMix scope** — YouTube tracks are never AutoMixed (cross-origin IFrame audio cannot be fetched or routed into Web Audio; the engine does a normal handover). Only the transition window is WSOLA-stretched (the rest of the track uses `playbackRate` with an 8 s ramp back); key detection is approximate on dense film mixes; analysis runs in Workers and is cached per session. It has not been verified on a physical iPhone. Full list: [`docs/AUTOMIX_DESIGN.md` §11](docs/AUTOMIX_DESIGN.md).
- **ML service is an MVP** — features and taste profiles live in memory and reset on restart; unknown tracks receive deterministic pseudo-features derived from their ID; there is no pgvector/persistent store yet. Also note `GET /api/ml/recommendations/:trackId` proxies to `${ML_SERVICE_URL}/recommendations/:trackId`, while the bundled FastAPI service implements `POST /api/ml/recommend`; use the `POST /api/ml/recommend` proxy for end-to-end calls.
- **Password reset** — generates and stores a reset token and prints the reset URL to the backend console; no email/SMTP provider is wired yet.
- **Per-device user data** — liked songs, user playlists, history and onboarding prefs are stored in browser `localStorage`; only telemetry, auth and stats are persisted server-side. Guest mode does not log telemetry.
- **Backend tests** — the Vitest script exists but there are no backend test files yet; the AutoMix suites are the only automated tests.
- **Showcase links** — the showcase page currently points its GitHub links at the historical `MRTOPR/MUSIC-PLAYER` URL (GitHub 301-redirects it to `mrtopr/playmehfil`), and includes placeholder community links (`t.me/your_channel`, generic `twitter.com`) intended to be replaced with real channels. Some copy describes an Android app ("Download Android", "Android Auto") even though this repository ships the web player.
- **Internet Archive UI** — `archiveApi.js` and `MovieDownloadSection.jsx` are ready-made helpers but are not currently attached to a route.
- **Security hygiene** — never commit `.env` files (git-ignored); configure `JWT_SECRET`, a real `VITE_PIESOCKET_API_KEY`, and `FRONTEND_URL` for production. Dependency advisories are tracked by Dependabot; run `npm audit` in both `frontend/` and `backend/` after installing.

---

## Credits & Acknowledgements

- **Author & maintainer:** Sachin Kumar ([@mrtopr](https://github.com/mrtopr))
- Built with [React](https://react.dev/), [Vite](https://vite.dev/), [Hono](https://hono.dev/), [Prisma](https://www.prisma.io/), [FastAPI](https://fastapi.tiangolo.com/) and [Zustand](https://zustand.docs.pmnd.rs/).
- Catalogue and streaming via JioSaavn's public endpoints (unofficial) and the saavn.dev fallback; YouTube resolution via Piped/Invidious; lyrics via LRCLIB, NetEase, QQ Music, Kugou and lyrics.ovh; recognition via AudD; scrobbling via Last.fm and ListenBrainz; realtime rooms via PieSocket; movie metadata via the Internet Archive; database via Neon; deployment via Vercel and Cloudflare Workers.
- AutoMix's interaction model is inspired by Spotify's Mix feature; the audio engine (beatmatching, WSOLA stretching, phrase-aware scheduling) is implemented from scratch in this repository. See [`docs/AUTOMIX_DESIGN.md`](docs/AUTOMIX_DESIGN.md) for the research references.

## License

Released under the [MIT License](LICENSE) © Sachin Kumar.

<p align="center"><em>दिल से सुनो — Suno Dil Se 🎵</em></p>
