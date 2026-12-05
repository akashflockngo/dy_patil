/**
 * Phones, small tablets and low-core devices get lighter 3D (smaller shadow maps, fewer bloom levels,
 * canvases released when far away). Kept free of three.js so the first screen can use it before
 * the 3D libraries have loaded.
 */
export function isConstrainedGPU() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(max-width: 860px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
}
