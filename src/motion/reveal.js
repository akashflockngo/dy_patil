import { useEffect } from 'react';

/**
 * Scroll reveals for the regular content (everything outside the pinned 3D chapters, which have their own
 * scroll-driven motion). Elements are found by what they are, so sections need no extra markup:
 *
 * - words:  headings made with <Heading> rise word by word from behind a line
 * - media:  photographs open like a shutter from the bottom and settle from a slight zoom
 * - up:     paragraphs, list items, figures, forms and cards fade and rise; siblings that arrive together
 *           follow each other by a beat. Published figures count up to their value.
 *
 * Nothing is hidden until this script has run, nothing that is already on screen at first paint is hidden
 * afterwards (no flash), and a visitor who asked for reduced motion gets the content as it is. When an
 * element has played its entrance, the attributes are removed and it goes back to its own styling.
 * The look of each kind of entrance is in styles/motion.css.
 */

const WORDS = '[data-split]';
const MEDIA = 'img';
const UP = [
  'p',
  'li',
  'h3',
  'h4',
  'dl > div',
  '.btn',
  'form',
  'details',
  'blockquote',
  'table',
  'article',
  'figcaption',
  '.marquee',
  '.room-stack',
  '.quote-card',
  '.voice-thumbs',
  '.pg-h2',
  // a list set in CSS columns moves as one: WebKit misplaces transformed items inside columns
  '.pg-cols'
].join(', ');
const ALL = `${WORDS}, ${MEDIA}, ${UP}`;
// left alone: the pinned chapters, navigation, fixed bars, and anything marked off
const SKIP = '.pin, nav, [data-motion="off"], .pg-hero-media';
// a photograph inside one of these keeps its own shutter while the block rises; elsewhere it moves with its block
const MEDIA_INSIDE = 'article, li, figure';

const STAGGER_MS = 80;
const MAX_STAGGER = 8;
const DONE_AFTER_MS = 1700; // longest entrance (media), plus a margin

export const motionAllowed = () =>
  typeof window !== 'undefined' &&
  'IntersectionObserver' in window &&
  !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function kindOf(el, root) {
  if (el.closest(SKIP)) return null;
  const parent = el.parentElement?.closest(UP);
  const blocked = parent && root.contains(parent);
  if (el.matches(MEDIA)) {
    if (!blocked) return 'media';
    return parent.matches(MEDIA_INSIDE) ? 'media' : null;
  }
  if (blocked || el.parentElement?.closest(WORDS)) return null;
  return el.matches(WORDS) ? 'words' : 'up';
}

const onScreen = (el) => {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
};

// "3,75,000" in a figure counts up from zero, keeping the Indian digit grouping the page uses
function countUp(item, delay) {
  const dd = item.querySelector('dd');
  const node = dd?.firstChild;
  if (!node || node.nodeType !== 3) return;
  const text = node.nodeValue;
  const target = Number(text.replace(/,/g, ''));
  if (!Number.isFinite(target) || target <= 0 || !/^[\d,]+$/.test(text.trim())) return;
  const start = performance.now() + delay;
  const duration = 1600;
  const tick = (now) => {
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    const eased = 1 - (1 - t) ** 4;
    node.nodeValue = t < 1 ? Math.round(target * eased).toLocaleString('en-IN') : text;
    if (t < 1) requestAnimationFrame(tick);
  };
  node.nodeValue = '0';
  requestAnimationFrame(tick);
}

/**
 * Watches `root` and reveals its content as it scrolls into view. `animateVisible`: also play the entrance
 * for what is on screen right now (true when the content has just been put there by a navigation or is
 * still covered by the loading screen; false on a page that has already painted). Returns a cleanup.
 */
export function revealIn(root, { animateVisible = true } = {}) {
  if (!root || !motionAllowed()) return () => {};
  document.documentElement.classList.add('motion');

  const seen = new WeakSet();
  const pending = new Set();
  const timers = new Set();
  // A photograph is watched through its frame: a fully clipped image counts as off screen to the browser,
  // so neither this observer nor lazy loading would ever see it.
  const watched = new Map(); // observed element -> the elements it stands for
  // ...and its file is fetched a screen and a half ahead, as lazy loading would have done, so a photo is
  // ready when it arrives and never changes the page's height while it is being read
  const near = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        near.unobserve(e.target);
        e.target.querySelectorAll('img[loading="lazy"]').forEach((img) => (img.loading = 'eager'));
      }),
    { rootMargin: '150% 0px' }
  );
  const watch = (target, el) => {
    const fresh = !watched.has(target);
    if (fresh) watched.set(target, []);
    watched.get(target).push(el);
    if (fresh) io.observe(target);
  };

  const finish = (el) => {
    delete el.dataset.rv;
    delete el.dataset.rvIn;
    delete el.dataset.rvZoom;
    el.style.removeProperty('--rv-delay');
    pending.delete(el);
  };

  const play = (el, delay) => {
    el.style.setProperty('--rv-delay', `${delay}ms`);
    el.dataset.rvIn = '';
    if (el.matches('dl > div')) countUp(el, delay);
    const words = el.dataset.rv === 'words' ? el.querySelectorAll('.w').length : 0;
    const t = setTimeout(() => {
      timers.delete(t);
      finish(el);
    }, delay + DONE_AFTER_MS + words * 45);
    timers.add(t);
  };

  const io = new IntersectionObserver(
    (entries) => {
      const arriving = entries
        .filter((e) => e.isIntersecting)
        .flatMap((e) => {
          io.unobserve(e.target);
          const els = watched.get(e.target) || [];
          watched.delete(e.target);
          return els;
        })
        .sort((a, b) => {
          const ra = a.getBoundingClientRect();
          const rb = b.getBoundingClientRect();
          return ra.top - rb.top || ra.left - rb.left;
        });
      arriving.forEach((el, i) => {
        const delay = Math.min(i, MAX_STAGGER) * STAGGER_MS;
        // a photograph waits for its file, so the shutter never opens on an empty frame
        if (el.dataset.rv === 'media' && !el.complete) {
          el.loading = 'eager';
          let started = false;
          const go = () => {
            if (started) return;
            started = true;
            play(el, delay);
          };
          el.addEventListener('load', go, { once: true });
          el.addEventListener('error', go, { once: true });
          const t = setTimeout(go, 2500);
          timers.add(t);
        } else {
          play(el, delay);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0 }
  );

  const consider = (el, allowVisible) => {
    if (seen.has(el)) return;
    seen.add(el);
    const kind = kindOf(el, root);
    if (!kind) return;
    if (!allowVisible && onScreen(el)) return;
    el.dataset.rv = kind;
    if (kind === 'media') {
      const frame = el.parentElement && getComputedStyle(el.parentElement).overflow;
      if (frame === 'hidden' || frame === 'clip') el.dataset.rvZoom = '';
    }
    pending.add(el);
    if (kind === 'media') {
      near.observe(el.parentElement);
      watch(el.parentElement, el);
    } else watch(el, el);
  };

  const scan = (node, allowVisible) => {
    if (node.nodeType !== 1) return;
    if (node.matches(ALL)) consider(node, allowVisible);
    node.querySelectorAll(ALL).forEach((el) => consider(el, allowVisible));
  };

  scan(root, animateVisible);

  // Content the page has already moved past (a jump to a far section, or a scroll faster than the browser
  // checks) is shown as it is, so scrolling back up never finds anything still waiting to appear.
  let raf = 0;
  // At the very end of the page the last lines cannot scroll up to the trigger line, so they play there.
  const sweep = () => {
    raf = 0;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    let n = 0;
    watched.forEach((els, target) => {
      const r = target.getBoundingClientRect();
      if (!r.width && !r.height) return; // not displayed (the home page while another page is open)
      const passed = r.bottom <= 0;
      if (!passed && !(atEnd && r.top < window.innerHeight)) return;
      io.unobserve(target);
      watched.delete(target);
      if (passed) els.forEach(finish);
      else els.forEach((el) => play(el, Math.min(n++, MAX_STAGGER) * STAGGER_MS));
    });
  };
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(sweep);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  // content that appears later (a filtered list, the next page's sections) plays its entrance too
  const mo = new MutationObserver((records) => {
    for (const r of records) r.addedNodes.forEach((n) => scan(n, true));
  });
  mo.observe(root, { childList: true, subtree: true });

  return () => {
    io.disconnect();
    near.disconnect();
    mo.disconnect();
    window.removeEventListener('scroll', onScroll);
    cancelAnimationFrame(raf);
    timers.forEach(clearTimeout);
    // never leave anything hidden behind
    pending.forEach(finish);
  };
}

/** Runs revealIn on the element in `ref` while `active`, starting again whenever `key` changes. */
export function useReveal(ref, { active = true, key, animateVisible = true } = {}) {
  useEffect(() => {
    if (!active) return undefined;
    return revealIn(ref.current, { animateVisible });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, key]);
}
