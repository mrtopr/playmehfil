import React from 'react';
import '../../../styles/floating-player.css';
import { SkipBack, SkipForward, Play, Pause, Maximize2, PanelBottomClose, Volume2, VolumeX, ListMusic } from 'lucide-react';
import { usePlayerStore } from '../../store/usePlayerStore';
import { getImageUrl } from '../../api/client.js';
import { formatTime, decodeEntities, getSafeImage } from '../../utils/helpers.js';
import { useFloatingDrag } from '../../hooks/useFloatingDrag.js';

const W = 348;

/**
 * Desktop minimized player: a small premium rectangular card floating in
 * the app window (draggable, position remembered). In the Electron shell
 * the same minimize action detaches a real always-on-top OS window instead
 * (electron/float.html), and this card is not shown.
 */
export default function FloatingPlayerCard({ onQueue }) {
    const currentSong = usePlayerStore(s => s.currentSong);
    const isPlaying = usePlayerStore(s => s.isPlaying);
    const progress = usePlayerStore(s => s.progress || 0);
    const currentTime = usePlayerStore(s => s.currentTime || 0);
    const duration = usePlayerStore(s => s.duration || 0);
    const volume = usePlayerStore(s => s.volume);
    const isMuted = usePlayerStore(s => s.isMuted);
    const togglePlay = usePlayerStore(s => s.togglePlay);
    const nextSong = usePlayerStore(s => s.nextSong);
    const prevSong = usePlayerStore(s => s.prevSong);
    const seek = usePlayerStore(s => s.seek);
    const toggleMute = usePlayerStore(s => s.toggleMute);
    const setFullScreen = usePlayerStore(s => s.setFullScreen);
    const restoreDocked = usePlayerStore(s => s.restoreDocked);

    const { pos, bindDrag } = useFloatingDrag({ storageKey: 'mehfil_floatcard_pos', width: W, height: 188 });

    if (!currentSong || !pos) return null;

    const imageUrl = getSafeImage(currentSong.image, getImageUrl);
    const title = decodeEntities(currentSong.title || 'Unknown');
    const artist = decodeEntities(currentSong.primaryArtists || currentSong.subtitle || 'Unknown');

    const expand = () => {
        // docked so closing fullscreen returns to the mini bar, not the bubble
        usePlayerStore.getState().setPlayerMode('docked');
        window.mehfilElectron?.restoreMain();
        setFullScreen(true);
    };

    return (
        <div
            className={`floating-card ${isPlaying ? 'playing' : ''}`}
            style={{ left: pos.x, top: pos.y, width: W }}
            role="region"
            aria-label="Floating player"
        >
            <div className="fc-progress">
                <div className="fc-progress-fill" style={{ width: `${progress}%` }} />
                <input
                    type="range" min="0" max="100" value={progress}
                    onChange={(e) => seek(Number(e.target.value))}
                    aria-label="Seek"
                />
            </div>

            <div className="fc-body" {...bindDrag(() => { })}>
                <img className="fc-art" src={imageUrl} alt="" draggable={false} />
                <div className="fc-titles">
                    <div className="fc-title" title={title}>{title}</div>
                    <div className="fc-artist" title={artist}>{artist}</div>
                    <div className="fc-times">
                        <span>{formatTime(currentTime)}</span><span>{formatTime(duration)}</span>
                    </div>
                </div>
            </div>

            <div className="fc-controls">
                <button type="button" className="fc-icon-btn" onClick={prevSong} aria-label="Previous" title="Previous"><SkipBack size={17} /></button>
                <button type="button" className="fc-play-btn" onClick={togglePlay} aria-label={isPlaying ? 'Pause' : 'Play'} title={isPlaying ? 'Pause' : 'Play'}>
                    {isPlaying ? <Pause size={19} /> : <Play size={19} />}
                </button>
                <button type="button" className="fc-icon-btn" onClick={nextSong} aria-label="Next" title="Next"><SkipForward size={17} /></button>

                <span className="fc-spacer" />

                <button type="button" className="fc-icon-btn" onClick={toggleMute} aria-label={isMuted ? 'Unmute' : 'Mute'} title={isMuted ? 'Unmute' : 'Mute'}>
                    {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                {onQueue && (
                    <button type="button" className="fc-icon-btn" onClick={onQueue} aria-label="Queue" title="Queue"><ListMusic size={16} /></button>
                )}
                <button type="button" className="fc-icon-btn" onClick={expand} aria-label="Open fullscreen player" title="Open fullscreen player"><Maximize2 size={15} /></button>
                <button type="button" className="fc-icon-btn" onClick={restoreDocked} aria-label="Restore bottom bar" title="Restore bottom bar"><PanelBottomClose size={16} /></button>
            </div>
        </div>
    );
}
