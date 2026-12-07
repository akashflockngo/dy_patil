/**
 * Background warm-up of the 3D chapters.
 *
 * Without this, a chapter's code chunk, textures, models and HDRI only start downloading when the
 * visitor is already about to see it, so the 3D appears late on the first scroll. After the page has
 * settled, this imports each chapter's scene module in scroll order. Importing a module runs its
 * preloadAssets() call, which fills the same loader caches the scene reads from when it mounts.
 *
 * On capable devices it then asks that chapter's canvas to build itself off-screen and compile its
 * shaders, and waits until it has drawn, so by the time the visitor scrolls there the 3D is already
 * running. Downloading alone was not enough: building and compiling a chapter takes 1-2 s on an
 * integrated GPU, longer than a visitor takes to scroll the last two screens before it.
 *
 * One chapter at a time, in idle time, so the warm-up never competes with itself or with what the
 * visitor is looking at. Skipped on Data Saver and 2G.
 */
import { keepsScenes } from '../utils/device.js';
import { requestPremount, whenBuildAllowed, whenCanvasReady } from './canvasEvents.js';
import { preparedBefore, reportStage } from './loadProgress.js';

const CHAPTERS = [
  { id: 'campus', load: () => import('../features/campus-tour/three/CampusScene.jsx') },
  { id: 'library', load: () => import('../features/library/three/LibraryScene.jsx') },
  { id: 'sports', load: () => import('../features/sports/three/StadiumScene.jsx') },
  { id: 'convocation', load: () => import('../features/convocation/three/ConvocationScene.jsx') }
];

let started = false;

/**
 * Resolves a moment after the loading screen has lifted (it sets data-loaded on <html>). On a return
 * visit the loading screen waits only for the gate, so the later chapters must not be built while it
 * is still up: building them blocks the main thread, which held the screen for 14 s instead of 2.
 */
function whenPageShown(settleMs = 1200) {
  const html = document.documentElement;
  return new Promise((resolve) => {
    const settle = () => setTimeout(resolve, settleMs);
    if ('loaded' in html.dataset) return settle();
    const watch = new MutationObserver(() => {
      if (!('loaded' in html.dataset)) return;
      watch.disconnect();
      settle();
    });
    watch.observe(html, { attributes: true, attributeFilter: ['data-loaded'] });
  });
}

const idle = () =>
  new Promise((resolve) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 2500 });
    else setTimeout(resolve, 400);
  });

/**
 * Resolves once every URL has finished downloading (or after timeoutMs, whichever is first), calling
 * onProgress(0..1) with the share already downloaded.
 */
function whenDownloaded(urls, onProgress = () => {}, timeoutMs = 25000) {
  if (!urls?.length || !('performance' in window)) return Promise.resolve();
  const wanted = urls.map((u) => new URL(u, window.location.href).href);
  const done = () => {
    const finished = new Set(
      performance
        .getEntriesByType('resource')
        .filter((e) => e.responseEnd > 0)
        .map((e) => e.name)
    );
    const count = wanted.filter((u) => finished.has(u)).length;
    onProgress(count / wanted.length);
    return count === wanted.length;
  };
  return new Promise((resolve) => {
    const start = performance.now();
    const check = () => {
      if (done() || performance.now() - start > timeoutMs) resolve();
      else setTimeout(check, 250);
    };
    check();
  });
}

export function shouldWarmUp(connection = typeof navigator !== 'undefined' ? navigator.connection : undefined) {
  if (!connection) return true;
  if (connection.saveData) return false;
  return !/(^|-)2g$/.test(connection.effectiveType || '');
}

export function warmUpScenes({ delayMs = 1200 } = {}) {
  if (started || typeof window === 'undefined') return;
  started = true;
  if (!shouldWarmUp()) {
    // Data Saver or 2G: nothing is fetched ahead; each chapter loads when the visitor reaches it
    CHAPTERS.forEach(({ id }) => reportStage(id, { skipped: true }));
    return;
  }
  // the resource timing buffer defaults to 250 entries; this page loads more than that
  performance.setResourceTimingBufferSize?.(2000);
  setTimeout(async () => {
    const build = keepsScenes(); // phones short of memory only download ahead; they build when the chapter is near
    // the opening scene first: chapters download after it, so they never slow the first thing seen
    await whenCanvasReady('top', 15000);
    // first visit: the loading screen is waiting for these chapters. Return visit: it is not, and their
    // files are already cached, so build them once the visitor is looking at the page.
    if (preparedBefore()) await whenPageShown();
    for (const chapter of CHAPTERS) {
      await idle();
      try {
        const mod = await chapter.load();
        await whenDownloaded(mod.PRELOAD_URLS, (share) => reportStage(chapter.id, { download: share }));
        reportStage(chapter.id, { download: 1 });
        if (build) {
          // building a context and uploading textures costs main-thread and GPU-process time: do it in a
          // scroll pause, and never during the hero's walk through the building
          await whenBuildAllowed();
          requestPremount(chapter.id);
          await whenCanvasReady(chapter.id, 20000);
        }
        // phones short of memory stop at downloading: they build a chapter only when it is near
        reportStage(chapter.id, { built: true });
      } catch {
        // a failed warm-up is harmless: the chapter loads normally when reached
        reportStage(chapter.id, { skipped: true });
      }
    }
    // a marker for the quality tests (QUALITY.md, R5), which measure responsiveness once this is done
    document.documentElement.dataset.warmup = 'done';
  }, delayMs);
}
