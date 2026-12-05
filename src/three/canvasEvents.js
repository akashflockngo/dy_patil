/**
 * Coordination between the 3D canvases (LazyCanvas), the background warm-up and the preloader.
 * Canvases are identified by the id of the section they sit in (top, campus, library, ...).
 */
const PREMOUNT = 'dypu:premount-canvas';
const READY = 'dypu:canvas-ready';
const ready = new Set();

/** Ask the canvas in section `id` to build itself now, off-screen, ahead of the visitor. */
export function requestPremount(id) {
  window.dispatchEvent(new CustomEvent(PREMOUNT, { detail: id }));
}

export function onPremountRequest(id, handler) {
  const listener = (e) => e.detail === id && handler();
  window.addEventListener(PREMOUNT, listener);
  return () => window.removeEventListener(PREMOUNT, listener);
}

/** Called by a canvas when its scene has drawn its first frames (or has been released). */
export function setCanvasReady(id, isReady) {
  if (!id) return;
  if (isReady) {
    ready.add(id);
    window.dispatchEvent(new CustomEvent(READY, { detail: id }));
  } else {
    ready.delete(id);
  }
}

/** Resolves true when the canvas in section `id` is drawing, or false after timeoutMs. */
export function whenCanvasReady(id, timeoutMs = 15000) {
  if (ready.has(id)) return Promise.resolve(true);
  return new Promise((resolve) => {
    const listener = (e) => {
      if (e.detail !== id) return;
      clearTimeout(timer);
      window.removeEventListener(READY, listener);
      resolve(true);
    };
    const timer = setTimeout(() => {
      window.removeEventListener(READY, listener);
      resolve(false);
    }, timeoutMs);
    window.addEventListener(READY, listener);
  });
}

/**
 * Resolves once the visitor has not scrolled, tapped or typed for quietMs (and the browser is idle). Heavy, unavoidable
 * main-thread work for chapters that are not on screen yet (creating the GL context, first draws,
 * texture uploads) waits for this, so it lands while the visitor is reading instead of mid-scroll.
 */
let lastScroll = 0;
let listening = false;
function trackScroll() {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  const mark = () => (lastScroll = performance.now());
  // any input counts: a build that starts just after a tap would delay the tap's visual response
  for (const type of ['scroll', 'wheel', 'touchmove', 'pointerdown', 'keydown']) window.addEventListener(type, mark, { passive: true });
}

export function whenScrollIdle(quietMs = 350, maxWaitMs = 6000) {
  trackScroll();
  const started = performance.now();
  return new Promise((resolve) => {
    const check = () => {
      const now = performance.now();
      if (now - lastScroll >= quietMs || now - started > maxWaitMs) {
        if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 500 });
        else resolve();
      } else {
        setTimeout(check, Math.max(50, quietMs - (now - lastScroll)));
      }
    };
    check();
  });
}

/**
 * Something on screen can hold back background canvas builds while it needs the GPU process to
 * itself. The hero film does, while it is scrubbed: building a WebGL scene then stalled its video
 * decoder for up to 1.5 s per seek.
 */
const holds = new Set();
const releaseWaiters = new Set();

export function setWarmupHold(reason, held) {
  if (held) {
    holds.add(reason);
    return;
  }
  holds.delete(reason);
  if (holds.size === 0) {
    releaseWaiters.forEach((resolve) => resolve());
    releaseWaiters.clear();
  }
}

/** Resolves when nothing holds back background builds, then the visitor pauses scrolling. */
export async function whenBuildAllowed(quietMs, maxWaitMs) {
  for (;;) {
    if (holds.size) await new Promise((resolve) => releaseWaiters.add(resolve));
    await whenScrollIdle(quietMs, maxWaitMs);
    if (!holds.size) return;
  }
}
