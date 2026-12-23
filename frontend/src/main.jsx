import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/common/ErrorBoundary';

// Import all stylesheets in the correct order
import '../styles.css';
import '../styles/brand-identity.css';
import '../styles/noir-gold-theme.css';
import '../styles/mini-player.css';
import '../styles/fullscreen-player.css';
import '../styles/audio-visualizer.css';
import '../styles/micro-delights.css';
import '../styles/settings.css';
import '../styles/universes.css';

// Load mobile-only overrides without blocking initial render.
if (typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches) {
    import('../styles/mobile-redesign.css');
}



ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <ErrorBoundary>
            <App />
        </ErrorBoundary>
    </React.StrictMode>
);

// ── Service Worker Registration ──
// IMPORTANT: never run the SW in dev. It is cache-first for JS/CSS, which makes
// Vite serve stale modules and hides every code change behind an old cache.
// Skip registration in native shells (Capacitor/Electron) to avoid "Failed to update a ServiceWorker" errors.
// Also actively unregister any leftover SW in native shells (old installs may have one cached).
const isNativeShell = !!(window.Capacitor) || window.location.protocol === 'mehfil:' || !!(window.mehfilElectron) || (window.location.protocol === 'https:' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'));
if ('serviceWorker' in navigator) {
    if (isNativeShell) {
        navigator.serviceWorker.getRegistrations()
            .then(regs => Promise.all(regs.map(reg => reg.unregister())))
            .then(async () => {
                if (window.caches) {
                    const keys = await caches.keys();
                    await Promise.all(keys.map(k => caches.delete(k)));
                }
                console.log('Service Worker: unregistered in native shell');
            })
            .catch(() => {});
    } else if (import.meta.env.PROD) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('/service-worker.js')
                .then(reg => {
                    reg.update();
                    console.log('Service Worker: Registered & Updated (Scope: %s)', reg.scope);
                })
                .catch(err => console.error('Service Worker: Error during registration:', err));
        });
    } else {
        // Dev: drop any previously installed worker + its caches so edits show up.
        navigator.serviceWorker.getRegistrations()
            .then(regs => Promise.all(regs.map(reg => reg.unregister())))
            .then(async () => {
                if (window.caches) {
                    const keys = await caches.keys();
                    await Promise.all(keys.map(k => caches.delete(k)));
                }
                console.log('Service Worker: unregistered in dev (cache cleared)');
            })
            .catch(() => {});
    }
}

// ── PWA Install Prompt Handler ──
window.addEventListener('beforeinstallprompt', (e) => {
    // Prevent Chrome 67 and earlier from automatically showing the prompt
    e.preventDefault();
    // Stash the event so it can be triggered later.
    window.__deferredPrompt = e;
    // Notify components that the "Install" button can be shown
    window.dispatchEvent(new Event('pwa-can-install'));
});
