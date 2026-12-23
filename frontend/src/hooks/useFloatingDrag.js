import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Dragging for the floating players (mobile bubble + desktop card).
 * Pointer-based so mouse + touch share one path; a move beyond `threshold`
 * counts as a drag, anything less is reported as a tap via `onTap`.
 * Position is clamped to the viewport (with safe padding) and persisted.
 */
export function useFloatingDrag({ storageKey, width = 0, height = 0, snapToEdge = false, threshold = 7 }) {
    const clamp = useCallback((x, y, w = width, h = height) => ({
        x: Math.min(Math.max(8, x), Math.max(8, window.innerWidth - w - 8)),
        y: Math.min(Math.max(8, y), Math.max(8, window.innerHeight - h - 8)),
    }), [width, height]);

    const [pos, setPos] = useState(() => {
        try {
            const raw = localStorage.getItem(storageKey);
            if (raw) {
                const p = JSON.parse(raw);
                if (Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
            }
        } catch { }
        return null; // positioned by the effect below once measured
    });

    // First mount / resize: place (or re-clamp) within the viewport.
    useEffect(() => {
        const place = () => setPos((p) => {
            const base = p || {
                x: window.innerWidth - width - 16,
                y: window.innerHeight - height - (width <= 72 ? 140 : 24),
            };
            return clamp(base.x, base.y);
        });
        place();
        window.addEventListener('resize', place);
        return () => window.removeEventListener('resize', place);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!pos) return;
        try { localStorage.setItem(storageKey, JSON.stringify(pos)); } catch { }
    }, [pos, storageKey]);

    const drag = useRef(null);
    const tapRef = useRef(null);

    const bindDrag = useCallback((onTap) => {
        tapRef.current = onTap;
        return {
            onPointerDown: (e) => {
                if (e.button !== undefined && e.button !== 0) return;
                drag.current = {
                    startX: e.clientX, startY: e.clientY,
                    origX: pos?.x ?? 0, origY: pos?.y ?? 0, moved: false,
                    id: e.pointerId,
                };
                try { e.currentTarget.setPointerCapture(e.pointerId); } catch { }
            },
            onPointerMove: (e) => {
                const d = drag.current;
                if (!d || e.pointerId !== d.id) return;
                const dx = e.clientX - d.startX;
                const dy = e.clientY - d.startY;
                if (!d.moved && Math.hypot(dx, dy) < threshold) return;
                d.moved = true;
                setPos(clamp(d.origX + dx, d.origY + dy));
            },
            onPointerUp: (e) => {
                const d = drag.current;
                drag.current = null;
                if (!d || e.pointerId !== d.id) return;
                if (!d.moved) { tapRef.current?.(); return; }
                if (snapToEdge) {
                    setPos((p) => {
                        if (!p) return p;
                        const toLeft = p.x + width / 2 < window.innerWidth / 2;
                        return clamp(toLeft ? 10 : window.innerWidth - width - 10, p.y);
                    });
                }
            },
            onPointerCancel: () => { drag.current = null; },
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pos, width, clamp, snapToEdge, threshold]);

    return { pos, setPos, clamp, bindDrag };
}
