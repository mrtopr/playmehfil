// Floating window UI. Pure view: state arrives over floatBridge.onState,
// buttons send commands back to the main window's player store.
const $ = (id) => document.getElementById(id);
const els = {
    card: $('card'), art: $('art'), title: $('title'), artist: $('artist'),
    progressFill: $('progressFill'), progressInput: $('progressInput'),
    currentTime: $('currentTime'), duration: $('duration'),
    playBtn: $('playBtn'), muteBtn: $('muteBtn'),
};

const fmt = (sec) => {
    if (!Number.isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
};

let scrubbing = false;
els.progressInput.addEventListener('pointerdown', () => { scrubbing = true; });
els.progressInput.addEventListener('change', (e) => {
    scrubbing = false;
    window.floatBridge?.sendCommand('seek', Number(e.target.value));
});

window.floatBridge?.onState((state) => {
    if (!state) return;
    els.title.textContent = state.title || 'Nothing playing';
    els.artist.textContent = state.artist || 'Mehfil';
    if (state.image && els.art.getAttribute('src') !== state.image) els.art.src = state.image;
    els.currentTime.textContent = fmt(state.currentTime);
    els.duration.textContent = fmt(state.duration);
    const pct = Math.min(100, Math.max(0, state.progress || 0));
    els.progressFill.style.width = `${pct}%`;
    if (!scrubbing) els.progressInput.value = pct;
    els.playBtn.innerHTML = state.isPlaying ? '&#10073;&#10073;' : '&#9654;';
    els.muteBtn.innerHTML = state.isMuted || state.volume === 0 ? '&#x1F507;' : '&#x1F50A;';
    els.card.classList.toggle('playing', !!state.isPlaying);
});

$('prevBtn').addEventListener('click', () => window.floatBridge?.sendCommand('prev'));
$('nextBtn').addEventListener('click', () => window.floatBridge?.sendCommand('next'));
$('playBtn').addEventListener('click', () => window.floatBridge?.sendCommand('toggle'));
$('muteBtn').addEventListener('click', () => window.floatBridge?.sendCommand('mute'));
$('queueBtn').addEventListener('click', () => window.floatBridge?.sendCommand('queue'));
$('expandBtn').addEventListener('click', () => window.floatBridge?.sendCommand('expand'));
$('closeBtn').addEventListener('click', () => window.floatBridge?.sendCommand('close'));
