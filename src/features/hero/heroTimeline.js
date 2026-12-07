import { band, clamp } from '../../utils/math.js';

/**
 * The hero is one pinned section in two acts, both driven by the scrollbar:
 *   1. the 3D gate opens (GATE_SCREENS screens of scroll);
 *   2. a warm light fills the screen and the camera walks on through the academic building, past
 *      rooms that show real photographs of students (interiorWalk.js), ending at a window onto the
 *      campus under the "80-acre campus" title.
 * Measured in pixels from the section's rect rather than as a share of the section's height, so the
 * gate's pace stays the same on phones, where 100vh and innerHeight differ (browser bars).
 */
export const HERO_HEIGHT_VH = 780;
export const GATE_SCREENS = 3.8;
/** gate progress at which the walk's phase begins (the light starts to rise) */
export const WALK_FROM_GATE = 0.8;
/** gate progress at which the scene changes from the gate to the building, under the full light */
export const ENTER_AT = 0.88;

export function heroPhases(el) {
  if (!el || typeof window === 'undefined') return { gate: 0, walk: 0, total: 0 };
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;
  const scrolled = -r.top;
  const end = Math.max(1, r.height - vh);
  const gateSpan = Math.min(end, GATE_SCREENS * vh);
  const walkStart = gateSpan * WALK_FROM_GATE;
  return {
    gate: clamp(scrolled / gateSpan),
    walk: clamp((scrolled - walkStart) / Math.max(1, end - walkStart)),
    total: clamp(scrolled / end)
  };
}

/**
 * The dissolve between the gate and the building (.hero-veil, a still of the corridor's first frame):
 * the gate fades into it, the scene changes underneath, and it clears quickly, before the walk's camera
 * has moved on from the frame it shows.
 */
export const veilAt = (gate) => band(gate, WALK_FROM_GATE, ENTER_AT - 0.008, ENTER_AT + 0.004, ENTER_AT + 0.03);
