import React, { useEffect, useRef, useState } from 'react';
import '../../../styles/floating-player.css';
import { SkipBack, SkipForward, Play, Pause, Maximize2, PanelBottomClose } from 'lucide-react';
import { usePlayerStore } from '../../store/usePlayerStore';
import { getImageUrl } from '../../api/client.js';
import { decodeEntities, getSafeImage } from '../../utils/helpers.js';
import { useFloatingDrag } from '../../hooks/useFloatingDrag.js';

const SIZE = 62;
const RING_R = 29;
const RING_C = 2 * Math.PI * RING_R;

/**
 * Mobile minimized player: a small circular bubble docked to the screen
 * edge. Tap reveals Prev / Play-Pause / Next (+ expand / dock back); drag
 * moves it and it snaps to the nearest edge. Tap again (or the expand
 * button) opens the fullscreen player.
 */
export default function FloatingBubblePlayer() {
    const currentSong = usePlayerStore(s => s.currentSong);
    const isPlaying = usePlayerStore(s => s.isPlaying);
    const progress = usePlayerStore(s => s.progress || 0);
    const togglePlay = usePlayerStore(s => s.togglePlay);
    const nextSong = usePlayerStore(s => s.nextSong);
    const prevSong = usePlayerStore(s => s.prevSong);
    const setFullScreen = usePlayerStore(s => s.setFullScreen);
    const setPlayerMode = usePlayerStore(s => s.setPlayerMode);

    const [expanded, setExpanded] = useState(false);
    const collapseTimer = useRef(null);
    const { pos, bindDrag } = useFloatingDrag({
        storageKey: 'mehfil_bubble_pos', width: SIZE, height: SIZE, snapToEdge: true,
    });

    // Auto-collapse the revealed controls after a few seconds idle.
    useEffect(() => {
        if (!expanded) return;
        clearTimeout(collapseTimer.current);
        collapseTimer.current = setTimeout(() => setExpanded(false), 3500);
        return () => clearTimeout(collapseTimer.current);
    }, [expanded]);

    // A new track starts collapsed — the bubble stays out of the way.
    useEffect(() => { setExpanded(false); }, [currentSong?.id]);

    if (!currentSong || !pos) return null;

    const imageUrl = getSafeImage(currentSong.image, getImageUrl);
    const title = decodeEntities(currentSong.title || 'Unknown');
    const dockedRight = pos.x + SIZE / 2 >= window.innerWidth / 2;

    const openFullscreen = () => {
        setExpanded(false);
        setPlayerMode('docked');
        setFullScreen(true);
    };

    const roundBtn = (label, onClick, children) => (
        <button
            type="button"
            aria-label={label}
            title={label}
            className="fpb-btn"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onClick(); }}
        >
            {children}
        </button>
    );

    return (
        <div
            className={`floating-bubble ${expanded ? 'expanded' : ''} ${isPlaying ? 'playing' : ''}`}
            style={dockedRight
                ? { right: Math.max(8, window.innerWidth - pos.x - SIZE), top: pos.y, flexDirection: 'row-reverse' }
                : { left: pos.x, top: pos.y, flexDirection: 'row' }}
        >
            {expanded && (
                <div className="fpb-controls" role="group" aria-label="Playback controls">
                    {roundBtn('Previous', prevSong, <SkipBack size={18} />)}
                    {roundBtn(isPlaying ? 'Pause' : 'Play', togglePlay, isPlaying ? <Pause size={20} /> : <Play size={20} />)}
                    {roundBtn('Next', nextSong, <SkipForward size={18} />)}
                    {roundBtn('Open fullscreen player', openFullscreen, <Maximize2 size={16} />)}
                    {roundBtn('Restore bottom bar', () => setPlayerMode('docked'), <PanelBottomClose size={16} />)}
                </div>
            )}

            <button
                type="button"
                className="fpb-circle"
                aria-label={`${title} — tap for controls`}
                title={title}
                {...bindDrag(() => (expanded ? openFullscreen() : setExpanded(true)))}
            >
                <svg className="fpb-ring" width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
                    <circle cx={SIZE / 2} cy={SIZE / 2} r={RING_R} className="fpb-ring-track" />
                    <circle
                        cx={SIZE / 2} cy={SIZE / 2} r={RING_R}
                        className="fpb-ring-progress"
                        strokeDasharray={RING_C}
                        strokeDashoffset={RING_C * (1 - Math.min(100, Math.max(0, progress)) / 100)}
                    />
                </svg>
                <img src={imageUrl} alt="" draggable={false} />
                {isPlaying && (
                    <span className="fpb-eq" aria-hidden="true"><i /><i /><i /></span>
                )}
            </button>
        </div>
    );
}
