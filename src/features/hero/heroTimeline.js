import { clamp } from '../../utils/math.js';

/**
 * The hero is one pinned section in two acts, both driven by the scrollbar:
 *   1. the 3D gate opens (GATE_SCREENS screens of scroll, unchanged from before);
 *   2. the campus film fades in over the gate and is scrubbed by scroll, frame by frame, forwards
 *      and backwards, ending on the "80-acre campus" title.
 * Measured in pixels from the section's rect rather than as a share of the section's height, so the
 * gate's pace stays the same on phones, where 100vh and innerHeight differ (browser bars).
 */
export const HERO_HEIGHT_VH = 780;
export const GATE_SCREENS = 3.8;
/** gate progress at which the film starts to fade in over the 3D */
export const FILM_FROM_GATE = 0.8;
/** the film reaches its last frame here and holds it under the closing title */
export const FILM_HOLD_FROM = 0.86;

export function heroPhases(el) {
  if (!el || typeof window === 'undefined') return { gate: 0, film: 0, total: 0 };
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;
  const scrolled = -r.top;
  const end = Math.max(1, r.height - vh);
  const gateSpan = Math.min(end, GATE_SCREENS * vh);
  const filmStart = gateSpan * FILM_FROM_GATE;
  return {
    gate: clamp(scrolled / gateSpan),
    film: clamp((scrolled - filmStart) / Math.max(1, end - filmStart)),
    total: clamp(scrolled / end)
  };
}

/** Position in the film (0..1) for a film-phase progress; the last frame holds under the closing title. */
export const filmFraction = (film) => clamp(film / FILM_HOLD_FROM);
