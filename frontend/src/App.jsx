import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { usePlayerStore } from './store/usePlayerStore';
import { usePlaylistStore } from './store/usePlaylistStore';
import { useAuthStore } from './store/useAuthStore';
import { useUniverseStore } from './store/useUniverseStore';
import { themeManager } from './utils/themeManager';
import { API_BASE_URL, getImageUrl } from './api/client';
import { getSafeImage } from './utils/helpers.js';
import Sidebar from './components/layout/Sidebar';
import TopBar from './components/layout/TopBar';
import MiniPlayer from './components/player/MiniPlayer';
import FloatingBubblePlayer from './components/player/FloatingBubblePlayer';
import FloatingPlayerCard from './components/player/FloatingPlayerCard';
import FullscreenPlayer from './components/player/FullscreenPlayer';
import YouTubeHiddenPlayer from './components/player/YouTubeHiddenPlayer';
import QueuePanel from './components/player/QueuePanel';
import MobileTabBar from './components/layout/MobileTabBar';
import Home from './pages/Home';
import SearchPage from './pages/Search';
import Library from './pages/Library';
import Artists from './pages/Artists';
import Settings from './pages/Settings';
import CollectionDetails from './pages/CollectionDetails';
import SectionPage from './pages/SectionPage';
import Auth from './pages/Auth';
import Genres from './pages/Genres';
import BackgroundAnimation from './components/common/BackgroundAnimation';

// Lazy-loaded secondary pages & modals for optimal bundle distribution & FCP
const EqualizerModal = React.lazy(() => import('./components/player/EqualizerModal'));
const SleepTimerModal = React.lazy(() => import('./components/player/SleepTimerModal'));
const Legal = React.lazy(() => import('./pages/Legal'));
const About = React.lazy(() => import('./pages/About'));
const Stats = React.lazy(() => import('./pages/Stats'));

function AppContent() {
    const { user, checkAuth } = useAuthStore();
    const location = useLocation();
    const fsVisible = usePlayerStore(state => state.isFullScreen);
    const setFsVisible = usePlayerStore(state => state.setFullScreen);
    const queueVisible = usePlayerStore(state => state.isQueueOpen);
    const setQueueVisible = usePlayerStore(state => state.setQueueOpen);
    const eqVisible = usePlayerStore(state => state.isEqualizerOpen);
    const setEqVisible = usePlayerStore(state => state.setEqualizerOpen);
    const sleepVisible = usePlayerStore(state => state.isSleepTimerOpen);
    const setSleepVisible = usePlayerStore(state => state.setSleepTimerOpen);
    const currentSong = usePlayerStore(state => state.currentSong);
    const playerMode = usePlayerStore(state => state.playerMode);
    const electronFloating = usePlayerStore(state => state.electronFloating);
    const [isMobileViewport, setIsMobileViewport] = useState(() => window.innerWidth <= 768);
    useEffect(() => {
        const onResize = () => setIsMobileViewport(window.innerWidth <= 768);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);
    const isFloating = playerMode === 'floating' && !electronFloating;
    // MiniPlayer shows whenever there's a current song (including YT songs now handled natively),
    // unless the user minimized into the floating player.
    const showMiniPlayer = !fsVisible && !!currentSong && playerMode !== 'floating';

    const colors = usePlayerStore(state => state.albumColors);

    const joinSession = usePlayerStore(state => state.joinSession);
    const importPlaylist = usePlaylistStore(state => state.importPlaylist);

    // True when on the auth page — renders without chrome
    const isAuthPage = location.pathname === '/auth';

    useEffect(() => {
        checkAuth(); // Verify JWT token on load

        const handleHash = () => {
            const hash = window.location.hash;
            if (hash.startsWith('#listen=')) {
                const code = hash.substring(8);
                if (code) {
                    joinSession(code);
                    alert(`Joined Listen Together session: ${code}`);
                    window.location.hash = '';
                }
            } else if (hash.startsWith('#share=')) {
                const base64Data = hash.substring(7);
                try {
                    const jsonString = decodeURIComponent(escape(atob(base64Data)));
                    const playlistData = JSON.parse(jsonString);
                    if (playlistData && playlistData.name && Array.isArray(playlistData.songs)) {
                        importPlaylist(playlistData);
                        alert(`Successfully imported shared playlist: "${playlistData.name}"!`);
                        window.location.hash = '';
                    }
                } catch (err) {
                    console.error('Failed to import playlist:', err);
                    alert('Invalid playlist link.');
                }
            }
        };

        handleHash();
        window.addEventListener('hashchange', handleHash);
        return () => window.removeEventListener('hashchange', handleHash);
    }, [joinSession, importPlaylist]);

    useEffect(() => {
        const root = document.documentElement;
        root.style.setProperty('--album-dominant', colors.dominant);
        root.style.setProperty('--album-dominant-rgb', colors.dominantRGB);
        root.style.setProperty('--album-accent', colors.accent);
        root.style.setProperty('--album-accent-rgb', colors.accentRGB);
        root.style.setProperty('--album-secondary', colors.secondary);
    }, [colors]);

    // ── Electron floating window bridge ──
    // No-op in the browser. In the desktop shell the main window hides while
    // detached and this keeps the float window's UI in sync (throttled) and
    // applies commands coming back from it (play/next/seek/expand...).
    useEffect(() => {
        const bridge = window.mehfilElectron;
        if (!bridge?.onCommand || !bridge?.sendPlayerState) return undefined;

        const clean = (v) => (v || '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#039;/g, "'");
        let lastSent = 0;
        const sendSnapshot = () => {
            const now = Date.now();
            if (now - lastSent < 250) return;
            lastSent = now;
            const s = usePlayerStore.getState();
            bridge.sendPlayerState({
                hasSong: !!s.currentSong,
                title: clean(s.currentSong?.title),
                artist: clean(s.currentSong?.primaryArtists || s.currentSong?.subtitle),
                image: s.currentSong ? getSafeImage(s.currentSong.image, getImageUrl) : '',
                isPlaying: s.isPlaying,
                progress: s.progress || 0,
                currentTime: s.currentTime || 0,
                duration: s.duration || 0,
                volume: s.volume,
                isMuted: s.isMuted,
            });
        };
        const unsubscribe = usePlayerStore.subscribe(sendSnapshot);
        sendSnapshot();

        const offCommand = bridge.onCommand((command, payload) => {
            const s = usePlayerStore.getState();
            switch (command) {
                case 'toggle': s.togglePlay(); break;
                case 'next': s.nextSong(); break;
                case 'prev': s.prevSong(); break;
                case 'seek': if (Number.isFinite(payload)) s.seek(payload); break;
                case 'mute': s.toggleMute(); break;
                case 'queue': bridge.restoreMain(); s.setQueueOpen(true); break;
                case 'expand':
                    bridge.restoreMain();
                    s.setPlayerMode('docked');
                    s.setFullScreen(true);
                    break;
                case 'restore':
                case 'close':
                    bridge.restoreMain();
                    s.setPlayerMode('docked');
                    break;
                default: break;
            }
        });

        return () => { unsubscribe(); offCommand?.(); };
    }, []);

    // ── Android (Capacitor) native media bridge ──
    // Lock-screen / notification / headset commands arrive from the native
    // PlaybackService and are applied to the same store. No-op on web.
    useEffect(() => {
        // NOTE: this must never throw — an exception here during React's
        // commit unmounts the whole tree (black screen in the Android app).
        // Capacitor's Plugins proxy returns the listener handle synchronously
        // (not a Promise), so normalise with Promise.resolve and guard all.
        let plugin;
        try { plugin = window.Capacitor?.Plugins?.MehfilMedia; } catch { return undefined; }
        if (!plugin?.addListener) return undefined;
        try {
            const r = plugin.requestNotifications?.();
            if (r && typeof r.catch === 'function') r.catch(() => { });
        } catch { }
        let handle = null;
        let listenerResult;
        try {
            listenerResult = plugin.addListener('mediaCommand', ({ command, positionMs } = {}) => {
                const s = usePlayerStore.getState();
                switch (command) {
                    case 'play': if (!s.isPlaying) s.togglePlay(); break;
                    case 'pause':
                    case 'stop': if (s.isPlaying) s.togglePlay(); break;
                    case 'next': s.nextSong(); break;
                    case 'prev': s.prevSong(); break;
                    case 'seek':
                        if (Number.isFinite(positionMs) && s.duration > 0) {
                            s.seek(Math.min(100, Math.max(0, (positionMs / 1000 / s.duration) * 100)));
                        }
                        break;
                    default: break;
                }
            });
        } catch (error) {
            console.error('[Mehfil] MediaCommand listener failed:', error);
            return undefined;
        }
        return () => {
            try {
                const removeHandle = handle?.remove?.();
                if (removeHandle && typeof removeHandle.catch === 'function') {
                    removeHandle.catch(() => {});
                }
            } catch (error) {
                console.error('[Mehfil] MediaCommand listener cleanup failed:', error);
            }
        };
    }, []);

    useEffect(() => {
        // Initialize Theme Manager, then apply active Universe skin on top
        themeManager.init();
        useUniverseStore.getState().applyUniverseTheme();
    }, []);

    // Keep backend & serverless Postgres warm while app tab is active
    useEffect(() => {
        const pingHealth = () => {
            if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
            fetch(`${API_BASE_URL}/api/health`, { method: 'GET' }).catch(() => {});
        };
        pingHealth();
        const interval = setInterval(pingHealth, 4 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    const handleCloseFs = React.useCallback(() => setFsVisible(false), [setFsVisible]);
    const handleCloseEq = React.useCallback(() => setEqVisible(false), [setEqVisible]);
    const handleCloseSleep = React.useCallback(() => setSleepVisible(false), [setSleepVisible]);
    const handleCloseQueue = React.useCallback(() => setQueueVisible(false), [setQueueVisible]);

    // ── Auth page: completely standalone, no sidebar/topbar/player ──
    if (isAuthPage) {
        return <Auth />;
    }

    return (
        <>
            <div className="screen">
                <BackgroundAnimation />
                <div className="mobile-overlay" id="sidebarOverlay" onClick={() => {
                    document.querySelector('.sidebar')?.classList.remove('open');
                    document.querySelector('.mobile-overlay')?.classList.remove('visible');
                }}></div>
                <Sidebar />
                <div className="main-area">
                    <TopBar
                        user={user}
                        onOpenEq={() => setEqVisible(true)}
                        onOpenSleep={() => setSleepVisible(true)}
                    />
                    <React.Suspense fallback={null}>
                        <Routes>
                            <Route path="/" element={<Home />} />
                            <Route path="/genres" element={<Genres />} />
                            <Route path="/search" element={<SearchPage />} />
                            <Route path="/library" element={<Library />} />
                            <Route path="/downloads" element={<Library />} />
                            <Route path="/playlists" element={<Library />} />
                            <Route path="/favorites" element={<Library />} />
                            <Route path="/artists" element={<Artists />} />
                            <Route path="/artist/:id" element={<CollectionDetails type="artist" />} />
                            <Route path="/album/:id" element={<CollectionDetails type="album" />} />
                            <Route path="/playlist/:id" element={<CollectionDetails type="playlist" />} />
                            <Route path="/settings" element={<Settings />} />
                            <Route path="/section/:type" element={<SectionPage />} />
                            <Route path="/legal/:type" element={<Legal />} />
                            <Route path="/about" element={<About />} />
                            <Route path="/stats" element={<Stats />} />
                        </Routes>
                    </React.Suspense>
                </div>
            </div>

            {showMiniPlayer && (
                <MiniPlayer
                    onExpand={() => setFsVisible(true)}
                    onQueue={() => setQueueVisible(true)}
                />
            )}

            {/* Minimized floating player: circular bubble on mobile, card on desktop */}
            {isFloating && !fsVisible && !!currentSong && (
                isMobileViewport
                    ? <FloatingBubblePlayer />
                    : <FloatingPlayerCard onQueue={() => setQueueVisible(true)} />
            )}

            {/* YouTube IFrame API — invisible audio engine for YT songs */}
            <YouTubeHiddenPlayer />

            <FullscreenPlayer visible={fsVisible} onClose={handleCloseFs} />
            <React.Suspense fallback={null}>
                {eqVisible && <EqualizerModal visible={eqVisible} onClose={handleCloseEq} />}
                {sleepVisible && <SleepTimerModal visible={sleepVisible} onClose={handleCloseSleep} />}
            </React.Suspense>
            <QueuePanel visible={queueVisible} onClose={handleCloseQueue} />
            <MobileTabBar />
        </>
    );
}

export default function App() {
    return (
        <Router>
            <AppContent />
        </Router>
    );
}
