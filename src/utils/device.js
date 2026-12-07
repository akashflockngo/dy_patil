/**
 * Phones, small tablets and low-core devices get lighter 3D (smaller shadow maps, fewer bloom levels,
 * canvases released when far away). Kept free of three.js so the first screen can use it before
 * the 3D libraries have loaded.
 */
export function isConstrainedGPU() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(max-width: 860px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
}

/**
 * Whether this device keeps every 3D chapter once built (paused while off screen) and builds them ahead
 * in scroll pauses. Rebuilding a released chapter on the way back up froze phones for seconds (measured
 * with scripts/measure-scroll.mjs), so a phone with memory to spare keeps them too. Phones that report
 * less, or nothing (iOS), release far chapters and build each one only when it is near.
 */
export function keepsScenes() {
  if (typeof window === 'undefined') return true;
  return !isConstrainedGPU() || (navigator.deviceMemory || 0) >= 6;
}
