// A return visit to the home page, as public/boot.js marked it before the first paint: the browser
// already holds the 3D scenes, so there is no loading screen and nothing replays its entrance. Keep the
// keys in step with public/boot.js.
export const PLACE_KEY = 'dypu:place:/';

const html = () => (typeof document === 'undefined' ? null : document.documentElement);

/** The browser holds the 3D scenes from an earlier visit: no loading screen, no entrance animations. */
export const isReturningVisit = () => Boolean(html()?.classList.contains('returning'));

/**
 * On a refresh of a return visit, scroll back to where the visitor was and let the page paint. Called
 * once, before React renders over the prerendered page (which already has its full height).
 */
export function restorePlace() {
  const root = html();
  if (!root?.classList.contains('restoring')) return;
  try {
    const y = Number(sessionStorage.getItem(PLACE_KEY));
    if (y > 0) window.scrollTo(0, y);
  } catch {
    // storage blocked: stay at the top
  }
  root.classList.remove('restoring');
}
