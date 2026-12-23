import React, { forwardRef } from 'react';

/**
 * Lightweight shim for motion/react used by icon components.
 * Renders plain SVG/HTML elements (no animation runtime) so the 130kB motion
 * library is not pulled into the initial mobile bundle. AutoMixOverlay still
 * imports the real motion/react (lazy-loaded route).
 */
const MOTION_PROPS = new Set([
  'animate', 'initial', 'exit', 'variants', 'transition', 'whileHover', 'whileTap',
  'whileFocus', 'whileInView', 'whileDrag', 'layout', 'layoutId', 'custom',
  'drag', 'dragConstraints', 'dragElastic', 'dragMomentum', 'onAnimationStart',
  'onAnimationComplete', 'onUpdate', 'transformTemplate',
]);

function filterProps(props) {
  if (!props) return props;
  const out = {};
  for (const k of Object.keys(props)) {
    if (!MOTION_PROPS.has(k)) out[k] = props[k];
  }
  return out;
}

const cache = new Map();
function makeTag(tag) {
  if (cache.has(tag)) return cache.get(tag);
  const Comp = forwardRef(function MotionShim(props, ref) {
    return React.createElement(tag, { ...filterProps(props), ref });
  });
  Comp.displayName = `motion.${String(tag)}`;
  cache.set(tag, Comp);
  return Comp;
}

export const motion = new Proxy({}, {
  get: (_target, tag) => makeTag(tag),
});

export function AnimatePresence({ children }) {
  return React.createElement(React.Fragment, null, children);
}

export function useAnimation() {
  return {
    start: () => Promise.resolve(),
    stop: () => {},
    set: () => {},
  };
}

export function useMotionValue(v) {
  return { get: () => v, set: () => {}, on: () => () => {} };
}

export function useTransform(_v, _in, out) {
  return { get: () => (Array.isArray(out) ? out[0] : out), on: () => () => {} };
}
