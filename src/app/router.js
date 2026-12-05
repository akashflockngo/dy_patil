// A small History-API router: the site has a handful of route shapes and no nested layouts, so this is
// lighter than a routing library and keeps the home page's first-load JavaScript where it is.
//
// - Paths are read through useSyncExternalStore, so a navigation re-renders once and the server render
//   (scripts/prerender.mjs) can set the path it is rendering with setServerPath().
// - Each history entry remembers its scroll position (history.state.y), so Back returns the visitor to
//   the exact spot they left, including deep inside the home page's scroll story.
// - Where the browser supports it, the change runs inside a View Transition for a cross-fade between pages.
import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { resizeScroll, scrollToTarget } from '../hooks/useScrollProgress.js';

const listeners = new Set();
let navigated = false;
let serverPath = '/';
let current = typeof window === 'undefined' ? null : readLocation();

function readLocation() {
  return { path: normalise(window.location.pathname), hash: window.location.hash };
}

/** Strips a trailing slash and a trailing index.html so /programmes/mba/ and /programmes/mba match. */
export function normalise(path) {
  const p = String(path || '/').replace(/\/index\.html$/, '/').replace(/\/+$/, '');
  return p || '/';
}

export function setServerPath(path) {
  serverPath = normalise(path);
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getPath = () => current.path;
const getServerPath = () => serverPath;

export function usePath() {
  return useSyncExternalStore(subscribe, getPath, getServerPath);
}

/** The element a "#id" hash points at, or null (also for malformed hashes). */
export function elementForHash(hash) {
  if (!hash || hash.length < 2) return null;
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Applies a location change to the React tree, then puts the scroll position where it belongs. */
function commit(next, scroll) {
  navigated = true;
  const pathChanged = next.path !== current.path;
  const apply = () => {
    flushSync(() => {
      current = next;
      emit();
    });
    restoreScroll(scroll, next.hash);
  };
  if (pathChanged && document.startViewTransition && !reducedMotion()) {
    document.startViewTransition(apply);
  } else {
    apply();
  }
}

function restoreScroll(y, hash) {
  // the smooth scroller still knows the old page's height until it re-measures
  resizeScroll();
  let top = 0;
  if (typeof y === 'number') top = y;
  else {
    const target = elementForHash(hash);
    if (target && target.offsetParent !== null) top = target.getBoundingClientRect().top + window.scrollY;
  }
  window.scrollTo(0, top);
  scrollToTarget(top, { immediate: true, force: true });
}

/**
 * Goes to a path inside the site. `to` may carry a hash ("/#apply"). Returns false when the link
 * leaves the site, so the caller can let the browser handle it.
 */
export function navigate(to, { replace = false } = {}) {
  const url = new URL(to, window.location.href);
  if (url.origin !== window.location.origin) return false;
  const next = { path: normalise(url.pathname), hash: url.hash };

  if (next.path === current.path && !replace) {
    // same page: just move to the section
    if (url.hash) {
      history.replaceState({ ...history.state }, '', url.pathname + url.search + url.hash);
      const el = elementForHash(url.hash);
      if (el) scrollToTarget(el);
    } else {
      scrollToTarget(0);
    }
    return true;
  }

  // remember where the visitor was on the page they are leaving
  history.replaceState({ ...history.state, y: window.scrollY }, '');
  if (replace) history.replaceState({ y: undefined }, '', url.pathname + url.search + url.hash);
  else history.pushState({ y: undefined }, '', url.pathname + url.search + url.hash);
  commit(next, undefined);
  return true;
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', (e) => {
    const next = readLocation();
    if (next.path === current.path && next.hash !== current.hash) {
      current = next;
      return; // in-page anchor history: the browser already handled it
    }
    commit(next, e.state?.y);
  });
}

/** True once the visitor has moved between pages in this tab (false on the first page load). */
export const hasNavigated = () => navigated;

/** True when a click should stay with the browser (new tab, download, modifier keys, other target). */
export function isPlainLeftClick(e) {
  return !(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
}

/**
 * Moves to a section of the home page ("#schools") from any page: scrolls on the home page, and goes
 * home first from anywhere else. The footer ("#contact") is on every page, so it is scrolled to directly.
 */
export function goToSection(hash) {
  const onHome = current.path === '/';
  if (onHome || hash === '#contact') {
    scrollToTarget(hash);
    return;
  }
  navigate(`/${hash}`);
}

/** The href a home-page section link should carry on the current page (so it also opens in a new tab). */
export const sectionHref = (hash, isHome) => (isHome || hash === '#contact' ? hash : `/${hash}`);
