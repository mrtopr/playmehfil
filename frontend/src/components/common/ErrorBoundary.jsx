import React from 'react';

/**
 * Last-resort error boundary.
 *
 * An exception thrown during render/commit used to unmount the whole React
 * tree, leaving a black screen with no explanation (seen on Android). Now the
 * user gets a readable screen and a reload button, and the error is logged.
 */
export default class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { error: null };
    }

    static getDerivedStateFromError(error) {
        return { error };
    }

    componentDidCatch(error, info) {
        console.error('[Mehfil] Unhandled UI error:', error, info?.componentStack);
        try {
            window.__mehfilLastError = String(error?.stack || error);
        } catch { }
    }

    handleReload = () => {
        try { this.setState({ error: null }); } catch { }
        if (window.Capacitor?.isNativePlatform?.()) {
            window.location.replace('https://localhost/');
        } else {
            window.location.reload();
        }
    };

    render() {
        if (!this.state.error) return this.props.children;

        const message = String(this.state.error?.message || this.state.error || 'Unknown error');
        return (
            <div style={{
                position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center', gap: '16px', padding: '24px',
                background: '#09080F', color: '#fff', textAlign: 'center',
                fontFamily: 'Inter, system-ui, sans-serif', zIndex: 99999,
            }}>
                <div style={{ fontSize: '20px', fontWeight: 700 }}>Something went wrong</div>
                <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.65)', maxWidth: '420px', wordBreak: 'break-word' }}>
                    {message}
                </div>
                <button
                    type="button"
                    onClick={this.handleReload}
                    style={{
                        marginTop: '8px', padding: '12px 26px', borderRadius: '999px', border: 'none',
                        background: '#8B5CF6', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: 'pointer',
                    }}
                >
                    Reload
                </button>
            </div>
        );
    }
}
