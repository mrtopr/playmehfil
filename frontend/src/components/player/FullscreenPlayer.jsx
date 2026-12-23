import React, { useState, useEffect, useRef } from 'react';
import {
    ChevronDown, ChevronUp, ArrowLeft, Play, Pause, SkipBack, SkipForward,
    Shuffle, Repeat, Repeat1, Heart,
    MoreHorizontal, MoreVertical, Monitor, ListMusic, Sparkles,
    User, Disc, Share2, Download, Plus, Check, Loader2,
    SlidersHorizontal, Mic, Radio, CheckCircle, Tv,
    Clock, FolderPlus, X
} from '../common/LordIcon';
import { VolumeToggleIcon } from '../../components/icons/VolumeToggleIcon';
import { PictureInPicture2 } from 'lucide-react';

import { usePlayerStore } from '../../store/usePlayerStore';
import { usePlaylistStore } from '../../store/usePlaylistStore';
import { getImageUrl, getAudioUrl, API_BASE_URL } from '../../api/client.js';
import AutoMixOverlay from '../../automix/ui/AutoMixOverlay.jsx';
import { useNavigate } from 'react-router-dom';
import { formatTime, decodeEntities, getSafeImage } from '../../utils/helpers.js';
import { useBackButtonClose } from '../../hooks/useBackButtonClose.js';
import { saveTrackOffline, isTrackOffline } from '../../utils/offlineStorage.js';
import '../../../styles/fullscreen-player.css';

function OptionItem({ icon, label, onClick }) {
    return (
        <div
            onClick={onClick}
            style={{
                display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px',
                borderRadius: '10px', cursor: 'pointer', transition: 'all 0.2s',
                color: 'rgba(255,255,255,0.8)', fontSize: '14px', fontWeight: 500,
                pointerEvents: 'auto'
            }}
            onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#fff'; }}
            onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.8)'; }}
        >
            <span style={{ display: 'flex', opacity: 0.7 }}>{icon}</span>
            <span>{label}</span>
        </div>
    );
}

// ── Synced Lyrics Sub-component (Ultra-clean, borderless Apple Music typography) ──
function FullscreenLyricsPanel({ isMobile }) {
    const lyrics = usePlayerStore(state => state.lyrics);
    const lyricsLoading = usePlayerStore(state => state.lyricsLoading);
    const lyricsError = usePlayerStore(state => state.lyricsError);
    const fetchLyricsForSong = usePlayerStore(state => state.fetchLyricsForSong);
    const currentSong = usePlayerStore(state => state.currentSong);
    const currentTime = usePlayerStore(state => state.currentTime);
    const duration = usePlayerStore(state => state.duration);
    const seek = usePlayerStore(state => state.seek);

    const lyricsContainerRef = useRef(null);
    const [isUserScrolling, setIsUserScrolling] = useState(false);
    const scrollTimeoutRef = useRef(null);

    let activeIndex = -1;
    if (lyrics && lyrics.isSynced && lyrics.synced.length > 0) {
        for (let i = 0; i < lyrics.synced.length; i++) {
            if (currentTime >= lyrics.synced[i].time) {
                activeIndex = i;
            } else {
                break;
            }
        }
    }

    // Auto scroll active lyric into middle
    useEffect(() => {
        if (!isUserScrolling && lyricsContainerRef.current) {
            const activeElement = lyricsContainerRef.current.querySelector('.fs-lyric-line.active');
            if (activeElement) {
                const container = lyricsContainerRef.current;
                const containerHeight = container.clientHeight;
                const elementTop = activeElement.offsetTop;
                const elementHeight = activeElement.clientHeight;
                container.scrollTo({
                    top: elementTop - containerHeight / 2 + elementHeight / 2,
                    behavior: 'smooth'
                });
            }
        }
    }, [activeIndex, isUserScrolling]);

    // Handle manual scroll pause
    const handleScroll = () => {
        setIsUserScrolling(true);
        if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
        scrollTimeoutRef.current = setTimeout(() => {
            setIsUserScrolling(false);
        }, 2500);
    };

    const scrollToActive = () => {
        setIsUserScrolling(false);
        if (lyricsContainerRef.current) {
            const activeElement = lyricsContainerRef.current.querySelector('.fs-lyric-line.active');
            if (activeElement) {
                const container = lyricsContainerRef.current;
                container.scrollTo({
                    top: activeElement.offsetTop - container.clientHeight / 2 + activeElement.clientHeight / 2,
                    behavior: 'smooth'
                });
            }
        }
    };

    const containerStyle = {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        boxSizing: 'border-box',
        overflow: 'hidden'
    };

    if (lyricsLoading) {
        return (
            <div style={containerStyle}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', color: 'rgba(255,255,255,0.7)' }}>
                    <Loader2 className="spin" size={32} style={{ color: 'var(--accent-secondary, #34D399)' }} />
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, opacity: 0.85, letterSpacing: '0.3px' }}>Loading lyrics...</span>
                </div>
            </div>
        );
    }

    if (!lyrics || lyricsError) {
        return (
            <div style={containerStyle}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: 'rgba(255,255,255,0.5)', textAlign: 'center', gap: '12px', padding: '0 20px' }}>
                    <Mic size={36} style={{ opacity: 0.35, color: 'var(--accent-secondary, #34D399)' }} />
                    <p style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>Lyrics not available</p>
                    {currentSong && (
                        <button
                            onClick={() => fetchLyricsForSong(currentSong, true)}
                            style={{
                                padding: '6px 18px', borderRadius: '20px',
                                background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.35)',
                                color: '#D1FAE5', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer',
                                transition: 'all 0.2s ease'
                            }}
                        >
                            Retry
                        </button>
                    )}
                </div>
            </div>
        );
    }

    if (lyrics.instrumental) {
        return (
            <div style={containerStyle}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
                    <div style={{ display: 'flex', gap: '5px', alignItems: 'flex-end', height: '26px' }}>
                        {[0.4, 0.8, 0.5, 1, 0.6, 0.9, 0.3].map((h, i) => (
                            <div key={i} style={{
                                width: '3px', height: `${h * 100}%`, borderRadius: '3px',
                                background: 'linear-gradient(to top, var(--accent-primary, #10B981), var(--accent-secondary, #34D399))',
                                animation: `pulseBar 1.2s ease-in-out ${i * 0.15}s infinite alternate`
                            }} />
                        ))}
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'rgba(255,255,255,0.85)', letterSpacing: '0.5px' }}>
                        ♫ Instrumental ♫
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div style={containerStyle}>
            {lyrics.isSynced ? (
                <div
                    ref={lyricsContainerRef}
                    onScroll={handleScroll}
                    className="fs-lyrics-container"
                    style={{
                        width: '100%',
                        height: '100%',
                        overflowY: 'auto',
                        padding: isMobile ? '50px 16px 70px 16px' : '90px 24px 100px 24px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: isMobile ? '1.1rem' : '1.5rem',
                        alignItems: 'center',
                        maskImage: 'linear-gradient(to bottom, transparent 0%, black 12%, black 86%, transparent 100%)',
                        WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 12%, black 86%, transparent 100%)',
                        scrollbarWidth: 'none',
                        msOverflowStyle: 'none',
                        boxSizing: 'border-box'
                    }}
                >
                    {lyrics.synced.map((line, idx) => {
                        const isActive = idx === activeIndex;
                        const isPast = idx < activeIndex;
                        return (
                            <div
                                key={idx}
                                className={`fs-lyric-line ${isActive ? 'active' : ''}`}
                                onClick={() => duration > 0 && seek((line.time / duration) * 100)}
                                style={{
                                    fontSize: isActive
                                        ? (isMobile ? '1.45rem' : '1.95rem')
                                        : (isMobile ? '1.15rem' : '1.35rem'),
                                    fontWeight: isActive ? 800 : 600,
                                    fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
                                    textAlign: 'center',
                                    lineHeight: isMobile ? '1.4' : '1.45',
                                    letterSpacing: '0.01em',
                                    color: isActive
                                        ? '#ffffff'
                                        : isPast
                                            ? 'rgba(255, 255, 255, 0.42)'
                                            : 'rgba(255, 255, 255, 0.3)',
                                    transform: isActive ? 'scale(1.04)' : 'scale(1)',
                                    transformOrigin: 'center center',
                                    textShadow: isActive
                                        ? '0 0 24px rgba(192, 132, 252, 0.5), 0 2px 10px rgba(0,0,0,0.7)'
                                        : 'none',
                                    filter: isActive ? 'none' : 'blur(0.25px)',
                                    transition: 'all 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
                                    cursor: 'pointer',
                                    padding: isMobile ? '5px 14px' : '7px 22px',
                                    borderRadius: '16px',
                                    background: isActive ? 'var(--accent-primary-soft, rgba(16, 185, 129, 0.15))' : 'transparent',
                                    border: isActive ? '1px solid var(--border-accent, rgba(16, 185, 129, 0.3))' : '1px solid transparent',
                                    maxWidth: '94%',
                                    userSelect: 'none'
                                }}
                                onMouseEnter={e => {
                                    if (!isActive) {
                                        e.currentTarget.style.color = 'rgba(255,255,255,0.85)';
                                        e.currentTarget.style.filter = 'none';
                                    }
                                }}
                                onMouseLeave={e => {
                                    if (!isActive) {
                                        e.currentTarget.style.color = isPast ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.3)';
                                        e.currentTarget.style.filter = 'blur(0.25px)';
                                    }
                                }}
                            >
                                {line.text}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div style={{
                    width: '100%',
                    height: '100%',
                    overflowY: 'auto',
                    padding: isMobile ? '24px 20px' : '30px 40px',
                    fontSize: isMobile ? '1.15rem' : '1.3rem',
                    lineHeight: '1.85',
                    color: 'rgba(255,255,255,0.85)',
                    fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
                    fontWeight: 500,
                    whiteSpace: 'pre-wrap',
                    textAlign: 'center',
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none'
                }}>
                    {lyrics.plain}
                </div>
            )}

            {/* Elegant floating sync badge */}
            {isUserScrolling && lyrics.isSynced && (
                <button
                    onClick={scrollToActive}
                    style={{
                        position: 'absolute',
                        bottom: '10px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: 'rgba(10, 24, 18, 0.92)',
                        backdropFilter: 'blur(20px)',
                        WebkitBackdropFilter: 'blur(20px)',
                        border: '1px solid rgba(52, 211, 153, 0.4)',
                        color: '#D1FAE5',
                        padding: '5px 14px',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        letterSpacing: '0.3px',
                        cursor: 'pointer',
                        zIndex: 50,
                        boxShadow: '0 8px 24px rgba(0,0,0,0.6), 0 0 12px rgba(16,185,129,0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        animation: 'fadeIn 0.2s ease'
                    }}
                >
                    <Sparkles size={12} color="var(--accent-secondary, #34D399)" />
                    <span>Sync with song</span>
                </button>
            )}
        </div>
    );
}



function getSongStats(song) {
    if (!song) return { plays: '6,454', likes: '32.1K' };
    const str = String(song.id || song.title || 'mehfil');
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = (hash << 5) - hash + str.charCodeAt(i);
        hash |= 0;
    }
    const absHash = Math.abs(hash);
    const plays = (3200 + (absHash % 45000)).toLocaleString();
    const likes = (1.2 + ((absHash % 890) / 20)).toFixed(1) + 'K';
    return { plays, likes };
}

// ── Progress & Time Section (Unified modern capsule scrubber for Desktop & Mobile) ──
function FullscreenProgressSection({ isMobile }) {
    const progress = usePlayerStore(state => state.progress);
    const currentTime = usePlayerStore(state => state.currentTime);
    const duration = usePlayerStore(state => state.duration);
    const seek = usePlayerStore(state => state.seek);

    const [dragPct, setDragPct] = useState(null); // null means not dragging
    const [isHovering, setIsHovering] = useState(false);
    const trackRef = useRef(null);

    const calculatePct = (clientX) => {
        if (!trackRef.current) return 0;
        const rect = trackRef.current.getBoundingClientRect();
        const x = clientX - rect.left;
        return Math.max(0, Math.min(100, (x / rect.width) * 100));
    };

    const handleTouchStart = (e) => {
        const pct = calculatePct(e.touches[0].clientX);
        setDragPct(pct);
    };

    const handleTouchMove = (e) => {
        const pct = calculatePct(e.touches[0].clientX);
        setDragPct(pct);
    };

    const handleTouchEnd = () => {
        if (dragPct !== null) {
            seek(dragPct);
            setDragPct(null);
        }
    };

    const handleMouseDown = (e) => {
        const pct = calculatePct(e.clientX);
        setDragPct(pct);

        const handleMouseMove = (moveEvent) => {
            const movePct = calculatePct(moveEvent.clientX);
            setDragPct(movePct);
        };

        const handleMouseUp = (upEvent) => {
            const finalPct = calculatePct(upEvent.clientX);
            seek(finalPct);
            setDragPct(null);
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    };

    const handleTrackClick = (e) => {
        if (dragPct === null) {
            const pct = calculatePct(e.clientX);
            seek(pct);
        }
    };

    const displayProgress = dragPct !== null ? dragPct : (progress || 0);
    const displayTime = dragPct !== null ? (dragPct / 100) * duration : currentTime;
    const isSeeking = dragPct !== null;

    return (
        <div className="fs-progress-area" style={{ width: '100%', margin: isMobile ? '8px 0 2px 0' : '0 0 1.2rem 0', position: 'relative', zIndex: 70, userSelect: 'none' }}>
            {/* Interactive Touch/Click Hit Area */}
            <div
                ref={trackRef}
                onClick={handleTrackClick}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onMouseDown={handleMouseDown}
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
                style={{
                    position: 'relative',
                    height: isMobile ? '24px' : '20px',
                    display: 'flex',
                    alignItems: 'center',
                    cursor: 'pointer',
                    pointerEvents: 'auto',
                    width: '100%'
                }}
            >
                {/* Background Capsule Rail */}
                <div
                    style={{
                        position: 'relative',
                        width: '100%',
                        height: isSeeking || isHovering ? '6px' : (isMobile ? '5px' : '4px'),
                        background: 'rgba(255, 255, 255, 0.14)',
                        borderRadius: '999px',
                        overflow: 'visible',
                        transition: 'height 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
                    }}
                >
                    {/* Active Progress Fill */}
                    <div
                        style={{
                            width: `${displayProgress}%`,
                            height: '100%',
                            background: 'linear-gradient(90deg, var(--accent-primary, #10B981) 0%, var(--accent-secondary, #34D399) 100%)',
                            borderRadius: '999px',
                            boxShadow: '0 0 10px var(--shadow-accent, rgba(16, 185, 129, 0.5))',
                            position: 'relative',
                            transition: isSeeking ? 'none' : 'width 0.1s linear'
                        }}
                    >
                        {/* Glowing Pill Scrubber Thumb */}
                        <div
                            style={{
                                position: 'absolute',
                                right: '-6px',
                                top: '50%',
                                transform: `translateY(-50%) scale(${isSeeking ? 1.3 : isMobile || isHovering ? 1 : 0})`,
                                width: '13px',
                                height: '13px',
                                borderRadius: '50%',
                                background: '#ffffff',
                                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.6), 0 0 10px rgba(52, 211, 153, 0.9)',
                                border: '1.5px solid rgba(16, 185, 129, 0.8)',
                                opacity: isSeeking || isMobile || isHovering ? 1 : 0,
                                transition: isSeeking ? 'none' : 'transform 0.2s ease, opacity 0.2s ease',
                                pointerEvents: 'none'
                            }}
                        />
                    </div>
                </div>
            </div>

            {/* Time Row */}
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: isMobile ? '11.5px' : '12px',
                    fontWeight: 600,
                    color: 'rgba(255, 255, 255, 0.55)',
                    marginTop: '2px',
                    fontVariantNumeric: 'tabular-nums',
                    letterSpacing: '0.4px'
                }}
            >
                <span>{formatTime(displayTime)}</span>
                <span>{formatTime(duration)}</span>
            </div>
        </div>
    );
}

// ── Interactive Artwork Section (Handles swipe-to-skip & double-tap-to-seek) ──
function FullscreenArtworkSection({ currentSong, title, prevSong, nextSong, isPlaying }) {
    const seek = usePlayerStore(state => state.seek);
    const currentTime = usePlayerStore(state => state.currentTime);
    const duration = usePlayerStore(state => state.duration);

    const [isMobile, setIsMobile] = useState(
        () => typeof window !== 'undefined' && window.innerWidth <= 768,
    );
    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const [dragOffset, setDragOffset] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [showIndicator, setShowIndicator] = useState(null); // 'rewind' | 'forward' | null

    const touchStartX = useRef(0);
    const hasDraggedRef = useRef(false);
    const lastTap = useRef(0);

    const handleTouchStart = (e) => {
        touchStartX.current = e.touches[0].clientX;
        setIsDragging(true);
        hasDraggedRef.current = false;
    };

    const handleTouchMove = (e) => {
        if (!isDragging) return;
        const currentX = e.touches[0].clientX;
        const diffX = currentX - touchStartX.current;
        
        if (Math.abs(diffX) > 10) {
            hasDraggedRef.current = true;
        }

        // Limit maximum drag to 150px for elastic feel
        const limitedDiffX = Math.max(-150, Math.min(150, diffX));
        setDragOffset(limitedDiffX);
    };

    const handleTouchEnd = () => {
        setIsDragging(false);
        
        // Swipe threshold: 80px
        if (dragOffset > 80) {
            prevSong();
        } else if (dragOffset < -88) {
            nextSong();
        }

        // Snap back to 0
        setDragOffset(0);
    };

    const handleArtworkClick = (e) => {
        // Prevent double tap seek if the user was just dragging/swiping
        if (hasDraggedRef.current) return;

        const now = Date.now();
        const DOUBLE_PRESS_DELAY = 300;
        if (now - lastTap.current < DOUBLE_PRESS_DELAY) {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const width = rect.width;
            
            // Check if left or right half was clicked
            if (clickX < width / 2) {
                // Rewind 10 seconds
                const targetTime = Math.max(0, currentTime - 10);
                seek((targetTime / duration) * 100);
                triggerIndicator('rewind');
            } else {
                // Fast-forward 10 seconds
                const targetTime = Math.min(duration, currentTime + 10);
                seek((targetTime / duration) * 100);
                triggerIndicator('forward');
            }
        }
        lastTap.current = now;
    };

    const triggerIndicator = (type) => {
        setShowIndicator(type);
        setTimeout(() => setShowIndicator(null), 800);
    };

    const rotation = dragOffset / 12; // Max ~12.5 degrees rotation
    const scale = 1 - Math.abs(dragOffset) / 1000; // Slight scale down during drag

    return (
        <div className="fs-artwork-section" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', height: isMobile ? 'auto' : '100%', width: '100%', minHeight: isMobile ? '0' : '380px', maxHeight: isMobile ? '44vh' : 'none', flexShrink: 1, overflow: 'visible' }}>
            <div className={`fs-artwork-container ${isPlaying ? 'playing' : ''}`} style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {/* Vinyl Record on Desktop that slides out and spins when playing */}
                {!isMobile && (
                    <div 
                        className={`fs-vinyl-disc ${isPlaying ? 'spinning' : ''}`}
                        style={{
                            position: 'absolute',
                            width: '94%',
                            height: '94%',
                            borderRadius: '50%',
                            background: 'radial-gradient(circle at center, #0b0a12 0%, #161424 16%, #0d0c16 32%, #191729 48%, #0d0c16 64%, #161424 80%, #08070d 100%)',
                            boxShadow: '0 25px 50px rgba(0,0,0,0.85), inset 0 0 15px rgba(0,0,0,0.95)',
                            border: '2px solid rgba(255,255,255,0.08)',
                            transform: isPlaying ? 'translateX(34%)' : 'translateX(0)',
                            transition: 'transform 0.85s cubic-bezier(0.16, 1, 0.3, 1)',
                            zIndex: 1,
                            pointerEvents: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}
                    >
                        {/* Grooves light reflection highlight */}
                        <div style={{
                            position: 'absolute', inset: 0, borderRadius: '50%',
                            background: 'conic-gradient(from 45deg, transparent 0deg, rgba(255,255,255,0.07) 50deg, transparent 100deg, rgba(255,255,255,0.07) 230deg, transparent 280deg)',
                            pointerEvents: 'none'
                        }} />
                        {/* Center Vinyl Label with miniature song cover */}
                        <div style={{
                            width: '36%',
                            height: '36%',
                            borderRadius: '50%',
                            overflow: 'hidden',
                            border: '2.5px solid rgba(255,255,255,0.3)',
                            boxShadow: '0 0 14px rgba(0,0,0,0.8)',
                            position: 'relative',
                            animation: isPlaying ? 'spinVinyl 12s linear infinite' : 'none'
                        }}>
                            <img src={getSafeImage(currentSong.image, getImageUrl)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '12px', height: '12px', borderRadius: '50%', background: '#0a0a0f', border: '2px solid rgba(255,255,255,0.5)' }} />
                        </div>
                    </div>
                )}

                {/* Album Cover Card */}
                <div 
                    className={`fs-artwork-wrapper ${isPlaying ? 'playing' : ''}`} 
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    onClick={handleArtworkClick}
                    style={{ 
                        cursor: 'pointer',
                        transform: `translateX(${dragOffset}px) rotate(${rotation}deg) scale(${scale})`,
                        transition: isDragging ? 'none' : 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)', // Elastic snap
                        position: 'relative',
                        zIndex: 2,
                        userSelect: 'none'
                    }}
                >
                    <img 
                        src={getSafeImage(currentSong.image, getImageUrl)} 
                        alt={title} 
                        className="fs-artwork-img" 
                        draggable="false"
                    />

                    {/* Double Tap Visual Indicator overlay */}
                    {showIndicator && (
                        <div style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'rgba(0, 0, 0, 0.55)',
                            backdropFilter: 'blur(4px)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: '24px',
                            animation: 'fadeInOut 0.8s ease',
                            pointerEvents: 'none',
                            zIndex: 10
                        }}>
                            {showIndicator === 'rewind' ? (
                                <div style={{ textAlign: 'center', color: '#fff' }}>
                                    <div style={{ fontSize: '2.5rem', fontWeight: 800 }}>-10s</div>
                                    <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', opacity: 0.6 }}>Rewind</div>
                                </div>
                            ) : (
                                <div style={{ textAlign: 'center', color: '#fff' }}>
                                    <div style={{ fontSize: '2.5rem', fontWeight: 800 }}>+10s</div>
                                    <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', opacity: 0.6 }}>Fast Forward</div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function FullscreenPlayer({ visible, onClose }) {
    const navigate = useNavigate();
    useBackButtonClose(visible, onClose, 'fullscreen-player');

    // Select actions and states separately to avoid re-rendering the parent on progress/time updates
    const currentSong = usePlayerStore(state => state.currentSong);
    const isPlaying = usePlayerStore(state => state.isPlaying);
    const togglePlay = usePlayerStore(state => state.togglePlay);
    const nextSong = usePlayerStore(state => state.nextSong);
    const prevSong = usePlayerStore(state => state.prevSong);
    const volume = usePlayerStore(state => state.volume);
    const setVolume = usePlayerStore(state => state.setVolume);
    const isMuted = usePlayerStore(state => state.isMuted);
    const toggleMute = usePlayerStore(state => state.toggleMute);
    const shuffle = usePlayerStore(state => state.shuffle);
    const toggleShuffle = usePlayerStore(state => state.toggleShuffle);
    const repeat = usePlayerStore(state => state.repeat);
    const cycleRepeat = usePlayerStore(state => state.cycleRepeat);
    const albumColors = usePlayerStore(state => state.albumColors);
    const isAutoMixEnabled = usePlayerStore(state => state.isAutoMixEnabled);
    const isPrepared = usePlayerStore(state => state.isPrepared);
    const setQueueOpen = usePlayerStore(state => state.setQueueOpen);
    const setEqualizerOpen = usePlayerStore(state => state.setEqualizerOpen);
    const setFullScreen = usePlayerStore(state => state.setFullScreen);
    const minimizeToFloating = usePlayerStore(state => state.minimizeToFloating);
    const sleepTimer = usePlayerStore(state => state.sleepTimer);
    const setSleepTimerOpen = usePlayerStore(state => state.setSleepTimerOpen);

    const likedSongs = usePlayerStore(state => state.likedSongs);
    const toggleLike = usePlayerStore(state => state.toggleLike);
    const queue = usePlayerStore(state => state.queue);
    const queueIndex = usePlayerStore(state => state.queueIndex);
    const nextTrack = queue && queueIndex >= 0 && queueIndex + 1 < queue.length ? queue[queueIndex + 1] : null;
    const mixEnabled = usePlayerStore(state => state.mixEnabled);
    const automixPhase = usePlayerStore(state => state.automix?.phase);
    // The AutoMix view takes over the player while the blend runs. The
    // preparation happens in the background, so the normal player stays
    // visible until the transition actually starts.
    const automixTakingOver = mixEnabled
        && (automixPhase === 'scheduled' || automixPhase === 'mixing' || automixPhase === 'done');    const toggleAutoMix = usePlayerStore(state => state.toggleAutoMix);

    const playlists = usePlaylistStore(state => state.playlists);
    const addSongToPlaylist = usePlaylistStore(state => state.addSongToPlaylist);
    const createPlaylist = usePlaylistStore(state => state.createPlaylist);

    const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
    const [newPlaylistName, setNewPlaylistName] = useState('');
    const [touchStart, setTouchStart] = useState({ x: 0, y: 0 });
    const [optionsOpen, setOptionsOpen] = useState(false);
    const [downloading, setDownloading] = useState(false);
    const [isOfflineSaved, setIsOfflineSaved] = useState(false);
    const [showLyrics, setShowLyrics] = useState(false);
    const [mlFeatures, setMlFeatures] = useState(null);
    const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 768);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        if (currentSong?.id) {
            isTrackOffline(currentSong.id).then(setIsOfflineSaved);
        }
    }, [currentSong?.id]);

    // Fetch ML features for generative UI
    useEffect(() => {
        if (!currentSong) return;
        const fetchFeatures = async () => {
            // Goes through our own backend proxy — the ML microservice may be
            // offline, in which case the backend answers 503 and the UI simply
            // skips the generative elements.
            try {
                const res = await fetch(`${API_BASE_URL}/api/ml/features/${encodeURIComponent(currentSong.id)}`).catch(() => null);
                if (res && res.ok) {
                    const payload = await res.json().catch(() => null);
                    const data = payload?.data || payload;
                    if (data && (data.success || data.features)) {
                        setMlFeatures(data);
                    } else {
                        setMlFeatures(null);
                    }
                } else {
                    setMlFeatures(null);
                }
            } catch (e) {
                setMlFeatures(null);
            }
        };
        fetchFeatures();
    }, [currentSong?.id]);

    const handleDownload = async () => {
        if (!currentSong) return;
        setDownloading(true);
        try {
            const rawAudioUrl = getAudioUrl(currentSong.downloadUrl);
            const imgUrl = getImageUrl(currentSong.image);

            if (!rawAudioUrl) {
                throw new Error('No audio URL found for this track');
            }

            // Build proxy URL if it's an external CDN that blocks browser CORS
            let proxyUrl = rawAudioUrl;
            if (!rawAudioUrl.includes('/api/audio/proxy') && (rawAudioUrl.includes('saavncdn.com') || rawAudioUrl.includes('jiosaavn.com') || !rawAudioUrl.startsWith(window.location.origin))) {
                const base = (API_BASE_URL && !API_BASE_URL.includes('vercel.app')) ? API_BASE_URL : 'http://localhost:3001';
                proxyUrl = `${base}/api/audio/proxy?url=${encodeURIComponent(rawAudioUrl)}`;
            }

            // 1. Save for offline playing in Mehfil IndexedDB
            await saveTrackOffline(currentSong, proxyUrl, imgUrl);
            setIsOfflineSaved(true);

            // 2. Trigger browser download with clean filename
            const songTitle = decodeEntities(currentSong.title || currentSong.name || 'track').replace(/[\\/:*?"<>|]/g, '_');
            const songArtist = decodeEntities(currentSong.artist || currentSong.primaryArtists || '').replace(/[\\/:*?"<>|]/g, '_');
            const filename = songArtist ? `${songTitle} - ${songArtist}.mp3` : `${songTitle}.mp3`;

            try {
                const response = await fetch(proxyUrl);
                if (!response.ok) throw new Error(`Blob fetch status ${response.status}`);
                const blob = await response.blob();
                const blobUrl = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = blobUrl;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => window.URL.revokeObjectURL(blobUrl), 15000);
            } catch (blobErr) {
                console.warn('Direct blob fetch failed, falling back to download anchor:', blobErr);
                const link = document.createElement('a');
                link.href = proxyUrl;
                link.download = filename;
                link.target = '_blank';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }

            setOptionsOpen(false);
        } catch (err) {
            console.error('Download failed:', err);
            // Fallback: If anything failed, try direct download anchor
            try {
                const rawAudioUrl = getAudioUrl(currentSong.downloadUrl);
                if (rawAudioUrl) {
                    const base = (API_BASE_URL && !API_BASE_URL.includes('vercel.app')) ? API_BASE_URL : 'http://localhost:3001';
                    const proxiedUrl = `${base}/api/audio/proxy?url=${encodeURIComponent(rawAudioUrl)}`;
                    const link = document.createElement('a');
                    link.href = proxiedUrl;
                    const songTitle = decodeEntities(currentSong.title || 'track').replace(/[\\/:*?"<>|]/g, '_');
                    link.download = `${songTitle}.mp3`;
                    link.target = '_blank';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    setIsOfflineSaved(true);
                    return;
                }
            } catch (fallbackErr) {
                console.error('Fallback download also failed:', fallbackErr);
            }
            alert('Download failed. Please check your connection and try again.');
        } finally {
            setDownloading(false);
        }
    };

    const handleNavigate = (path) => {
        setOptionsOpen(false);
        setFullScreen(false); // Close fullscreen to see the new page
        navigate(path);
    };

    const handleTouchStart = (e) => {
        setTouchStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    };

    const handleTouchEnd = (e) => {
        // Prevent swipe down close if touching buttons, controls, or interactive elements
        if (e.target.closest('button') || e.target.closest('.fs-ctrl-btn') || e.target.closest('.fs-play-btn') || e.target.closest('input')) {
            return;
        }
        const deltaX = e.changedTouches[0].clientX - touchStart.x;
        const deltaY = e.changedTouches[0].clientY - touchStart.y;

        // Only handle swipe down to close
        if (deltaY > 120 && Math.abs(deltaX) < 100) {
            onClose();
        }
    };

    if (!currentSong) return null;

    const liked = Boolean(currentSong && likedSongs.some(s => String(s.id) === String(currentSong.id)));
    const stats = getSongStats(currentSong);
    const title = currentSong ? decodeEntities(currentSong.title) : '';
    const cleanTitle = title
        .replace(/\s*[\(\[](?:From\s+["']?[^"'\]\)]+["']?|Original Motion Picture Soundtrack|Soundtrack Version|Lyrical Video|Official Video|Audio Song|Video Song)[\)\]]/gi, '')
        .trim() || title;
    const artist = currentSong ? decodeEntities(currentSong.primaryArtists || currentSong.subtitle) : '';
    const artistList = (artist || '').split(',').map(s => s.trim()).filter(Boolean);
    const shortArtist = artistList.length > 2 ? `${artistList[0]}, ${artistList[1]}` : artist;

    // Smart album resolution
    const albumId = currentSong?.album?.id || currentSong?.albumId || currentSong?.album_id;
    const rawAlbumName = typeof currentSong?.album === 'string'
        ? currentSong.album
        : (currentSong?.album?.name || currentSong?.album?.title || '');
    const cleanAlbum = rawAlbumName ? decodeEntities(rawAlbumName).trim() : '';
    const isAlbumSameAsTitle = cleanAlbum && cleanAlbum.toLowerCase() === title.toLowerCase();
    const displayAlbum = (!isAlbumSameAsTitle && cleanAlbum) ? cleanAlbum : '';
    const hasAlbum = Boolean(albumId || (cleanAlbum && cleanAlbum.toLowerCase() !== 'unknown' && cleanAlbum.toLowerCase() !== 'single'));

    // Smart artist resolution
    const primaryArtistObj = currentSong?.artists?.primary?.[0] || 
        (Array.isArray(currentSong?.artists) && typeof currentSong.artists[0] === 'object' ? currentSong.artists[0] : null);
    const artistId = primaryArtistObj?.id || currentSong?.artistId || currentSong?.primaryArtistId;
    const rawArtistName = primaryArtistObj?.name || currentSong?.primaryArtists || currentSong?.artist || currentSong?.subtitle || '';
    const cleanArtist = rawArtistName ? decodeEntities(rawArtistName).split(',')[0].trim() : '';
    const hasArtist = Boolean(artistId || (cleanArtist && cleanArtist.toLowerCase() !== 'unknown artist' && cleanArtist.toLowerCase() !== 'unknown'));

    const handleGoToAlbum = () => {
        if (albumId) {
            handleNavigate(`/album/${albumId}`);
        } else if (cleanAlbum) {
            handleNavigate(`/search?q=${encodeURIComponent(cleanAlbum)}`);
        }
    };

    const handleGoToArtist = () => {
        if (artistId) {
            handleNavigate(`/artist/${artistId}`);
        } else if (cleanArtist) {
            handleNavigate(`/search?q=${encodeURIComponent(cleanArtist)}`);
        }
    };

    const handleCreateAndAddPlaylist = (e) => {
        e.preventDefault();
        if (newPlaylistName.trim() && currentSong) {
            const newId = createPlaylist(newPlaylistName.trim());
            if (newId) addSongToPlaylist(newId, currentSong);
            setNewPlaylistName('');
        }
    };

    return (
        <>
        <div className={`fullscreen-player-v3 ${visible ? 'active' : ''}`}
            id="fullscreenPlayerV3"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            style={{
                position: 'fixed', inset: 0, zIndex: 2000,
                background: '#050508',
                display: 'flex', flexDirection: 'column',
                // `visibility` is part of the transition on purpose: it flips to
                // "visible" immediately when opening and only becomes "hidden"
                // once the fade-out has finished, so the animation still plays.
                transition: 'opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.6s linear',
                opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(30px)',
                // This overlay is always mounted, so it covers the whole screen
                // even while it is invisible. `pointer-events: none` alone is
                // NOT enough: several children set `pointer-events: auto`
                // themselves, which re-enables hit-testing for them and makes
                // the invisible player swallow taps meant for the page.
                // `visibility: hidden` removes the whole subtree from
                // hit-testing, which is what we actually need.
                visibility: visible ? 'visible' : 'hidden',
                pointerEvents: visible ? 'auto' : 'none',
                color: '#fff', overflow: 'hidden'
            }}>

            {/* Blurred song cover background */}
            <div style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `url(${getSafeImage(currentSong.image, getImageUrl)})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                filter: 'blur(80px) saturate(140%) brightness(0.35)',
                transform: 'scale(1.15)',
                zIndex: 0,
                opacity: 0.85,
                transition: 'background-image 0.8s cubic-bezier(0.25, 1, 0.5, 1)',
                pointerEvents: 'none'
            }}></div>

            {/* High-density atmospheric overlay - Reacts to Music Energy */}
            <div style={{
                position: 'absolute', inset: 0,
                background: `radial-gradient(circle at 20% 30%, rgba(${albumColors.accentRGB}, ${mlFeatures?.energy > 0.6 ? 0.35 : 0.15}) 0%, transparent ${mlFeatures?.energy > 0.6 ? '60%' : '50%'})`,
                zIndex: 1, pointerEvents: 'none',
                transition: 'all 2s ease-in-out',
                animation: mlFeatures?.energy > 0.6 ? `pulse-energy ${1.5 / mlFeatures.energy}s infinite alternate` : 'none'
            }}></div>
            <style>{`
                @keyframes pulse-energy {
                    0% { transform: scale(1); opacity: 0.8; }
                    100% { transform: scale(1.1); opacity: 1; }
                }
            `}</style>

            {/* Header Area */}
            <header style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: isMobile ? '14px 20px 6px 20px' : '2rem 4rem', position: 'relative', zIndex: 100
            }}>

                <button 
                    onClick={onClose} 
                    style={{
                        background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff',
                        width: '42px', height: '42px', borderRadius: '50%', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'auto'
                    }}
                    aria-label="Close player"
                >
                    {isMobile ? <ArrowLeft size={20} /> : <ChevronDown size={24} />}
                </button>

                <button
                    onClick={minimizeToFloating}
                    style={{
                        background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff',
                        width: '42px', height: '42px', borderRadius: '50%', cursor: 'pointer', marginLeft: '10px',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'auto'
                    }}
                    aria-label="Minimize to floating player"
                    title="Minimize to floating player"
                >
                    <PictureInPicture2 size={20} />
                </button>

                {!isMobile && (
                    <div style={{ textAlign: 'center', maxWidth: '65%', pointerEvents: 'none' }}>
                        <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '2px', opacity: 0.5, textTransform: 'uppercase', marginBottom: '2px' }}>
                            Now Playing
                        </div>
                        {currentSong.mlQueued ? (
                            <div style={{
                                display: 'inline-flex', alignItems: 'center', gap: '4px',
                                background: 'rgba(198, 161, 91, 0.15)', color: 'var(--accent-primary)',
                                padding: '3px 9px', borderRadius: '20px', fontSize: '9px', fontWeight: 600,
                                border: '1px solid rgba(198, 161, 91, 0.3)'
                            }}>
                                <Sparkles size={9} /> Queued via Taste Profile
                            </div>
                        ) : (
                            <div style={{
                                fontSize: '11px',
                                fontWeight: 600,
                                color: 'rgba(255, 255, 255, 0.75)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                            }}>
                                {displayAlbum || 'Mehfil Music'}
                            </div>
                        )}
                    </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', position: 'relative' }}>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            const shareUrl = window.location.origin + `/song/${currentSong.id}`;
                            if (navigator.share) {
                                navigator.share({
                                    title: title,
                                    text: `Listen to "${title}" by ${artist} on Mehfil!`,
                                    url: shareUrl
                                }).catch(() => {});
                            } else {
                                navigator.clipboard.writeText(shareUrl);
                                alert('Song link copied to clipboard!');
                            }
                        }}
                        style={{
                            background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff',
                            width: '42px', height: '42px', borderRadius: '50%', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'auto'
                        }}
                        title="Share song"
                        aria-label="Share song"
                    >
                        <Share2 size={18} />
                    </button>

                    <button
                        onClick={() => setOptionsOpen(!optionsOpen)}
                        style={{
                            background: optionsOpen ? 'var(--accent-primary-soft, rgba(16, 185, 129, 0.25))' : 'rgba(255,255,255,0.08)',
                            border: optionsOpen ? '1px solid var(--accent-primary, #10B981)' : '1px solid rgba(255,255,255,0.1)',
                            color: optionsOpen ? 'var(--accent-secondary, #34D399)' : '#fff',
                            width: '42px', height: '42px', borderRadius: '50%', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'auto',
                            transition: 'all 0.3s ease'
                        }}
                        aria-label="Options"
                    >
                        {isMobile ? <MoreVertical size={20} /> : <MoreHorizontal size={20} />}
                    </button>

                    {optionsOpen && (
                        <>
                            <div 
                                className="options-overlay" 
                                onClick={() => setOptionsOpen(false)} 
                                style={{
                                    position: 'fixed',
                                    top: 0,
                                    left: 0,
                                    width: '100vw',
                                    height: '100vh',
                                    background: 'transparent',
                                    zIndex: 499
                                }}
                            />
                            <div style={{
                                position: 'absolute', top: '120%', right: 0, width: '250px',
                                background: 'rgba(16, 20, 32, 0.96)', backdropFilter: 'blur(25px)',
                                border: '1px solid rgba(255,255,255,0.12)', borderRadius: '18px',
                                padding: '10px', zIndex: 500, boxShadow: '0 20px 45px rgba(0,0,0,0.6)',
                                animation: 'fadeIn 0.2s ease-out', display: 'flex', flexDirection: 'column', gap: '2px'
                            }}>
                                <OptionItem 
                                    icon={<Heart size={18} fill={liked ? '#EF4444' : 'none'} color={liked ? '#EF4444' : '#fff'} />} 
                                    label={liked ? "Liked in Library" : "Add to Favorites"} 
                                    onClick={() => { toggleLike(currentSong); setOptionsOpen(false); }} 
                                />

                                <OptionItem 
                                    icon={<FolderPlus size={18} />} 
                                    label="Add to Playlist" 
                                    onClick={() => { setPlaylistModalOpen(true); setOptionsOpen(false); }} 
                                />

                                <OptionItem 
                                    icon={downloading ? <Loader2 className="spin" size={18} /> : isOfflineSaved ? <CheckCircle size={18} color="#10b981" /> : <Download size={18} />} 
                                    label={isOfflineSaved ? "Saved Offline" : "Download Offline"} 
                                    onClick={() => { handleDownload(); setOptionsOpen(false); }} 
                                />

                                {hasAlbum && (
                                    <OptionItem 
                                        icon={<Disc size={18} />} 
                                        label={cleanAlbum ? `Go to Album (${cleanAlbum.length > 15 ? cleanAlbum.slice(0, 14) + '…' : cleanAlbum})` : "Go to Album"} 
                                        onClick={handleGoToAlbum} 
                                    />
                                )}

                                {hasArtist && (
                                    <OptionItem 
                                        icon={<User size={18} />} 
                                        label={cleanArtist ? `Go to Artist (${cleanArtist.length > 15 ? cleanArtist.slice(0, 14) + '…' : cleanArtist})` : "Go to Artist"} 
                                        onClick={handleGoToArtist} 
                                    />
                                )}

                                <OptionItem 
                                    icon={<Sparkles size={18} />} 
                                    label={isAutoMixEnabled ? "Disable AutoMix" : "Enable AutoMix"} 
                                    onClick={() => { toggleAutoMix(); setOptionsOpen(false); }} 
                                />

                                <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)', margin: '6px 4px' }}></div>

                                <OptionItem 
                                    icon={<Clock size={18} />} 
                                    label={sleepTimer?.active ? `Sleep Timer (${Math.ceil(sleepTimer.remaining / 60)}m left)` : "Set Sleep Timer"} 
                                    onClick={() => { setSleepTimerOpen(true); setOptionsOpen(false); }} 
                                />

                                <OptionItem icon={<Share2 size={18} />} label="Copy Share Link" onClick={() => {
                                    navigator.clipboard.writeText(window.location.origin + `/song/${currentSong.id}`);
                                    setOptionsOpen(false);
                                    alert('Link copied to clipboard!');
                                }} />

                            </div>
                        </>
                    )}
                </div>

            </header>

            {/* Content Body */}
            <main
                className="fs-content-body"
                style={{
                    position: 'relative',
                    zIndex: 50,
                    // On short phone screens the content can exceed the
                    // viewport — let it scroll instead of clipping the
                    // controls off the bottom.
                    overflowY: isMobile ? 'auto' : 'visible',
                    overflowX: 'hidden',
                    WebkitOverflowScrolling: 'touch',
                    opacity: automixTakingOver ? 0 : 1,
                    transform: automixTakingOver ? 'scale(0.96) translateY(-8px)' : 'none',
                    filter: automixTakingOver ? 'blur(6px)' : 'none',
                    transition: 'opacity 0.45s cubic-bezier(0.22,1,0.36,1), transform 0.45s cubic-bezier(0.22,1,0.36,1), filter 0.45s',
                    pointerEvents: automixTakingOver ? 'none' : 'auto',
                }}
            >
                {/* Left: Artwork or Synced Lyrics */}
                {!showLyrics ? (
                    <FullscreenArtworkSection 
                        currentSong={currentSong} 
                        title={title} 
                        prevSong={prevSong} 
                        nextSong={nextSong} 
                        isPlaying={isPlaying}
                    />
                ) : (
                    <div className="fs-artwork-section" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', height: isMobile ? 'auto' : '100%', width: '100%', minHeight: isMobile ? '0' : '380px', maxHeight: isMobile ? '44vh' : 'none', flexShrink: 1, overflow: 'hidden' }}>
                        <FullscreenLyricsPanel isMobile={isMobile} />
                    </div>
                )}

                {/* Right: Info & Controls */}
                <div className="fs-controls-section" style={{ position: 'relative', zIndex: 60 }}>
                    {!isMobile && (
                        <div className="fs-badge-row">
                            {isAutoMixEnabled && (
                                <div className={`fs-automix-badge ${isPrepared ? 'active' : ''}`}>
                                    <Sparkles size={14} className="sparkle-icon" />
                                    <span>{isPrepared ? 'AutoMix Prepped' : 'AutoMix Active'}</span>
                                </div>
                            )}

                            <div className="fs-source-badge">
                                <span className="source-dot"></span>
                                <span>Hi-Fi • Lossless</span>
                            </div>

                            {/* Live Audio Visualizer Equalizer Badge */}
                            <div className={`fs-soundwave-badge ${isPlaying ? 'active' : ''}`} title={isPlaying ? "High fidelity audio stream active" : "Playback paused"}>
                                <div className="fs-eq-bars">
                                    <span className="bar bar-1"></span>
                                    <span className="bar bar-2"></span>
                                    <span className="bar bar-3"></span>
                                    <span className="bar bar-4"></span>
                                </div>
                                <span>{isPlaying ? 'Live Audio' : 'Paused'}</span>
                            </div>
                        </div>
                    )}

                    <div className="fs-info-row">
                        <div className="fs-meta" style={{ width: '100%', minWidth: 0, textAlign: isMobile ? 'center' : 'left' }}>
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: isMobile ? 'center' : 'flex-start',
                                gap: '0.6rem',
                                width: '100%',
                                minWidth: 0
                            }}>
                                <h1 className="fs-title" title={title}>{isMobile ? cleanTitle : title}</h1>
                                {mixEnabled && (
                                    <span
                                        title="Mix is on — tracks blend into each other"
                                        style={{
                                            display: 'inline-flex', alignItems: 'center', gap: '5px',
                                            padding: '3px 9px', borderRadius: '999px',
                                            background: 'var(--accent-primary-soft, rgba(16,185,129,0.15))',
                                            border: '1px solid var(--border-accent, rgba(16,185,129,0.4))',
                                            color: 'var(--accent-secondary, #34D399)', fontSize: '0.62rem', fontWeight: 800,
                                            letterSpacing: '0.08em', flexShrink: 0
                                        }}
                                    >
                                        <Sparkles size={11} />
                                        MIX
                                    </span>
                                )}
                            </div>
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: isMobile ? 'center' : 'flex-start',
                                gap: '6px',
                                marginTop: '4px',
                                width: '100%',
                                minWidth: 0,
                                overflow: 'hidden'
                            }}>
                                <span className="fs-artist" style={{
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    maxWidth: isMobile ? '92vw' : 'auto'
                                }}>
                                    {isMobile ? shortArtist : artist}
                                </span>
                                {displayAlbum && !isMobile && (
                                    <>
                                        <span style={{ color: 'rgba(255,255,255,0.25)', fontSize: '1rem', flexShrink: 0 }}>•</span>
                                        <span 
                                            className="fs-album-link" 
                                            onClick={handleGoToAlbum}
                                            title={`Go to album: ${displayAlbum}`}
                                            style={{ color: 'rgba(255,255,255,0.65)', fontSize: '1.05rem', fontWeight: 500, cursor: 'pointer', transition: 'color 0.2s', flexShrink: 0 }}
                                            onMouseEnter={e => e.currentTarget.style.color = 'var(--accent-secondary, #C084FC)'}
                                            onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.65)'}
                                        >
                                            {displayAlbum}
                                        </span>
                                    </>
                                )}
                                {currentSong?.year && !isMobile && (
                                    <>
                                        <span style={{ color: 'rgba(255,255,255,0.25)', fontSize: '1rem', flexShrink: 0 }}>•</span>
                                        <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.95rem', fontWeight: 500, flexShrink: 0 }}>
                                            {currentSong.year}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                        {!isMobile && (
                            <button
                                onClick={(e) => { e.stopPropagation(); toggleLike(currentSong); }}
                                className={`fs-like-btn ${liked ? 'liked' : ''}`}
                                aria-label={liked ? "Unlike song" : "Like song"}
                                title={liked ? "Remove from Favorites" : "Save to Favorites"}
                            >
                                <Heart 
                                    size={24} 
                                    fill={liked ? '#EF4444' : 'none'} 
                                    color={liked ? '#EF4444' : 'currentColor'} 
                                />
                            </button>
                        )}
                    </div>

                    {/* Quick 4-Action Row on Mobile */}
                    {isMobile && (
                        <div className="fs-mobile-action-row">
                            <button
                                type="button"
                                className="fs-action-circle-btn"
                                onClick={(e) => { e.stopPropagation(); setPlaylistModalOpen(true); }}
                                title="Add to Playlist"
                                aria-label="Add to Playlist"
                            >
                                <FolderPlus size={20} />
                            </button>

                            <button
                                type="button"
                                className={`fs-action-circle-btn ${liked ? 'liked' : ''}`}
                                onClick={(e) => { e.stopPropagation(); toggleLike(currentSong); }}
                                title={liked ? "Unlike" : "Like"}
                                aria-label={liked ? "Unlike" : "Like"}
                                style={liked ? { borderColor: 'rgba(239, 68, 68, 0.55)', background: 'rgba(239, 68, 68, 0.18)', boxShadow: '0 0 16px rgba(239, 68, 68, 0.45)' } : undefined}
                            >
                                <Heart 
                                    size={21} 
                                    fill={liked ? '#EF4444' : 'none'} 
                                    color={liked ? '#EF4444' : 'rgba(255, 255, 255, 0.9)'} 
                                />
                            </button>

                            <button
                                type="button"
                                className="fs-action-circle-btn"
                                onClick={(e) => { e.stopPropagation(); setEqualizerOpen(true); }}
                                title="Audio Equalizer"
                                aria-label="Audio Equalizer"
                            >
                                <SlidersHorizontal size={20} />
                            </button>

                            <button
                                type="button"
                                className="fs-action-circle-btn"
                                onClick={(e) => { e.stopPropagation(); setQueueOpen(true); }}
                                title="Queue"
                                aria-label="Queue"
                            >
                                <ListMusic size={20} />
                            </button>
                        </div>
                    )}

                    {/* Scrubber Area: Waveform on Mobile, straight bar on Desktop */}
                    <FullscreenProgressSection isMobile={isMobile} />

                    {/* Main Controls Overlay */}
                    <div className="fs-main-controls" style={{ position: 'relative', zIndex: 80 }}>
                        <button onClick={(e) => { e.stopPropagation(); toggleShuffle(); }} className={`fs-ctrl-btn ${shuffle ? 'active' : ''}`} title="Shuffle">
                            <Shuffle size={20} />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); prevSong(); }} className="fs-ctrl-btn large" title="Previous Track">
                            <SkipBack size={30} fill="currentColor" />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); togglePlay(); }} className="fs-play-btn" aria-label={isPlaying ? "Pause" : "Play"}>
                            {isPlaying ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" style={{ marginLeft: '4px' }} />}
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); nextSong(); }} className="fs-ctrl-btn large" title="Next Track">
                            <SkipForward size={30} fill="currentColor" />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); cycleRepeat(); }} className={`fs-ctrl-btn ${repeat !== 'off' ? 'active' : ''}`} title="Repeat">
                            {repeat === 'one' ? <Repeat1 size={20} /> : <Repeat size={20} />}
                        </button>
                    </div>

                    {/* Up Next Peek Banner (Desktop only — keep mobile clean) */}
                    {!isMobile && nextTrack && (
                        <div 
                            onClick={() => setQueueOpen(true)}
                            className="fs-up-next-banner"
                            title="Open Playback Queue"
                        >
                            <span className="up-next-label">UP NEXT</span>
                            <span className="up-next-title">{decodeEntities(nextTrack.title || nextTrack.name)}</span>
                            <span className="up-next-bullet" style={{ opacity: 0.35 }}>•</span>
                            <span className="up-next-artist">{decodeEntities(nextTrack.artist || '')}</span>
                            <ChevronDown size={14} style={{ transform: 'rotate(-90deg)', opacity: 0.6, marginLeft: 'auto' }} />
                        </div>
                    )}

                    {/* Minimalist Apple Music-style Lyrics Handle on Mobile */}
                    {isMobile && (
                        <div 
                            className="fs-mobile-lyrics-drawer-trigger"
                            onClick={(e) => { e.stopPropagation(); setShowLyrics(!showLyrics); }}
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '3px',
                                cursor: 'pointer',
                                padding: '10px 0 2px 0',
                                color: showLyrics ? 'var(--accent-secondary, #C084FC)' : 'rgba(255, 255, 255, 0.5)',
                                userSelect: 'none'
                            }}
                            title="Toggle Lyrics"
                        >
                            <div
                                style={{
                                    width: '32px',
                                    height: '3.5px',
                                    borderRadius: '999px',
                                    background: showLyrics ? 'var(--accent-secondary, #C084FC)' : 'rgba(255, 255, 255, 0.28)',
                                    marginBottom: '3px',
                                    transition: 'background 0.3s'
                                }}
                            />
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10px', fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase', color: showLyrics ? 'var(--accent-secondary, #34D399)' : 'rgba(255, 255, 255, 0.65)' }}>
                                {showLyrics ? <ChevronDown size={12} /> : <Mic size={11} />}
                                <span>{showLyrics ? 'Hide Lyrics' : 'Lyrics'}</span>
                            </div>
                        </div>
                    )}

                    {/* Bottom Utility Bar (Desktop only) */}
                    {!isMobile && (
                        <div className="fs-utility-bar" style={{ position: 'relative', zIndex: 90, marginTop: '2rem' }}>
                            <div className="fs-utility-left">
                                <button
                                    onClick={() => setQueueOpen(true)}
                                    className="fs-util-btn"
                                    title="Open Playback Queue"
                                >
                                    <ListMusic size={17} /> <span>Queue</span>
                                </button>
                                <button
                                    onClick={() => setEqualizerOpen(true)}
                                    className="fs-util-btn"
                                    title="Equalizer Settings"
                                >
                                    <SlidersHorizontal size={17} /> <span>EQ</span>
                                </button>

                                {/* Lyrics Button */}
                                <button
                                    onClick={() => setShowLyrics(!showLyrics)}
                                    className={`fs-util-btn ${showLyrics ? 'active' : ''}`}
                                    title="View Synchronized Lyrics"
                                >
                                    <Mic size={17} /> <span>Lyrics</span>
                                </button>

                                {/* YouTube Video Mode Button */}
                                {currentSong?.id?.startsWith('yt_') && (
                                    <button
                                        onClick={() => {
                                            setFullScreen(false);
                                            usePlayerStore.getState().setVideoMode(true);
                                        }}
                                        className="fs-util-btn"
                                        style={{
                                            color: 'var(--accent-secondary, #34D399)',
                                            background: 'var(--accent-primary-soft, rgba(16, 185, 129, 0.15))',
                                            border: '1px solid var(--border-accent, rgba(16, 185, 129, 0.3))'
                                        }}
                                        title="Switch to Video Player"
                                    >
                                        <Tv size={17} /> <span>Watch Video</span>
                                    </button>
                                )}

                                {/* Download for Offline Button */}
                                <button
                                    onClick={handleDownload}
                                    className={`fs-util-btn ${isOfflineSaved ? 'active' : ''}`}
                                    title={isOfflineSaved ? "Saved for Offline Playback" : "Download for Offline"}
                                >
                                    {downloading ? <Loader2 className="spin" size={17} /> : isOfflineSaved ? <CheckCircle size={17} color="#10b981" /> : <Download size={17} />}
                                    <span>{isOfflineSaved ? "Saved" : "Download"}</span>
                                </button>
                            </div>

                            <div className="fs-utility-right">
                                <button
                                    onClick={toggleMute}
                                    aria-label={isMuted ? "Unmute" : "Mute"}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        padding: '4px',
                                        borderRadius: '50%',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: '#fff',
                                        transition: 'background 0.2s',
                                    }}
                                    onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                                >
                                    <VolumeToggleIcon isMuted={isMuted} volume={volume} size={17} style={{ opacity: 0.85 }} />
                                </button>
                                <div className="fs-volume-track" style={{ pointerEvents: 'auto' }}>
                                    <div className="fs-volume-fill" style={{ width: `${volume * 100}%` }}></div>
                                    <input
                                        type="range" min="0" max="1" step="0.01"
                                        value={volume}
                                        onChange={(e) => setVolume(parseFloat(e.target.value))}
                                        style={{ cursor: 'pointer', width: '100%' }}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            {/* ── AutoMix: a full-screen takeover driven by the engine ── */}
            <AutoMixOverlay visible={mixEnabled} />

        </div>


        {/* Fullscreen Add to Playlist Modal */}
        {playlistModalOpen && (
            <div 
                style={{
                    position: 'fixed', inset: 0, zIndex: 3000,
                    background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(12px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: '20px'
                }}
                onClick={() => setPlaylistModalOpen(false)}
            >
                <div 
                    style={{
                        width: '100%', maxWidth: '380px',
                        background: 'rgba(18, 22, 34, 0.96)',
                        border: '1px solid rgba(255,255,255,0.12)',
                        borderRadius: '22px', padding: '24px',
                        boxShadow: '0 25px 50px rgba(0,0,0,0.65)',
                        color: '#fff'
                    }}
                    onClick={e => e.stopPropagation()}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <FolderPlus size={22} style={{ color: 'var(--accent-primary, #C6A15B)' }} />
                            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>Add to Playlist</h3>
                        </div>
                        <button 
                            onClick={() => setPlaylistModalOpen(false)}
                            style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.6)', cursor: 'pointer', padding: '4px' }}
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div style={{ maxHeight: '220px', overflowY: 'auto', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {playlists.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '20px 0', opacity: 0.5, fontSize: '0.9rem' }}>
                                No playlists yet. Create one below!
                            </div>
                        ) : (
                            playlists.map(pl => {
                                const inPlaylist = pl.songs?.some(s => s.id === currentSong.id);
                                return (
                                    <div 
                                        key={pl.id}
                                        onClick={() => {
                                            if (!inPlaylist) {
                                                addSongToPlaylist(pl.id, currentSong);
                                            }
                                        }}
                                        style={{
                                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                            padding: '12px 14px', borderRadius: '12px',
                                            background: inPlaylist ? 'rgba(198, 161, 91, 0.15)' : 'rgba(255,255,255,0.05)',
                                            border: inPlaylist ? '1px solid rgba(198, 161, 91, 0.4)' : '1px solid transparent',
                                            cursor: inPlaylist ? 'default' : 'pointer',
                                            transition: 'all 0.2s'
                                        }}
                                    >
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{pl.name}</div>
                                            <div style={{ fontSize: '0.75rem', opacity: 0.5 }}>{pl.songs?.length || 0} tracks</div>
                                        </div>
                                        {inPlaylist ? (
                                            <span style={{ color: 'var(--accent-primary, #C6A15B)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 600 }}>
                                                <Check size={16} /> Added
                                            </span>
                                        ) : (
                                            <Plus size={16} style={{ opacity: 0.6 }} />
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>

                    <form onSubmit={handleCreateAndAddPlaylist} style={{ display: 'flex', gap: '8px' }}>
                        <input 
                            type="text"
                            placeholder="New playlist name..."
                            value={newPlaylistName}
                            onChange={e => setNewPlaylistName(e.target.value)}
                            style={{
                                flex: 1, padding: '10px 14px', borderRadius: '12px',
                                background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)',
                                color: '#fff', fontSize: '0.9rem', outline: 'none'
                            }}
                        />
                        <button
                            type="submit"
                            disabled={!newPlaylistName.trim()}
                            style={{
                                padding: '10px 16px', borderRadius: '12px',
                                background: newPlaylistName.trim() ? 'var(--accent-primary, #C6A15B)' : 'rgba(255,255,255,0.1)',
                                border: 'none', color: '#000', fontWeight: 700, cursor: newPlaylistName.trim() ? 'pointer' : 'not-allowed',
                                fontSize: '0.88rem'
                            }}
                        >
                            Create
                        </button>
                    </form>
                </div>
            </div>
        )}

        </>
    );
}
