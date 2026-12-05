import Lenis from 'lenis';
import { useEffect, useRef } from 'react';
import { clamp } from '../utils/math.js';

let lenis = null;
let rafId = 0;

export function initLenis() {
  if (lenis || typeof window === 'undefined' || typeof ResizeObserver === 'undefined') return lenis;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  lenis = new Lenis({
    duration: 1.25,
    smoothWheel: true,
    wheelMultiplier: 0.9,
    touchMultiplier: 1.4
  });
  window.__lenis = lenis;
  const raf = (t) => {
    lenis.raf(t);
    rafId = requestAnimationFrame(raf);
  };
  rafId = requestAnimationFrame(raf);
  return lenis;
}

export function destroyLenis() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  if (lenis) {
    lenis.destroy();
    lenis = null;
    if (typeof window !== 'undefined') delete window.__lenis;
  }
}

export const getLenis = () => lenis;

export function scrollToTarget(target, opts = {}) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (lenis) {
    lenis.scrollTo(el ?? target, { duration: 1.6, ...opts });
  } else if (el && el.scrollIntoView) {
    el.scrollIntoView({ behavior: 'smooth' });
  } else if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: 'smooth' });
  }
}

export const stopScroll = () => lenis && lenis.stop();
/** Re-measures the page; needed straight after the page's height changes (switching between pages). */
export const resizeScroll = () => lenis && lenis.resize();
export const startScroll = () => lenis && lenis.start();

/** 0..1 progress of a tall (sticky) section: 0 when top hits viewport top, 1 when bottom hits viewport bottom */
export function sectionProgress(el) {
  if (!el) return 0;
  const r = el.getBoundingClientRect();
  const span = r.height - window.innerHeight;
  return span <= 0 ? clamp(-r.top / window.innerHeight) : clamp(-r.top / span);
}

/** Calls cb(progress) on animation frames while the section is near the viewport (no React re-renders) */
export function useSectionProgress(ref, cb) {
  const cbRef = useRef(cb);
  cbRef.current = cb;
  useEffect(() => {
    let raf;
    let last = -1;
    let near = true;
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
      },
      { rootMargin: '50% 0px' }
    );
    if (ref.current) io.observe(ref.current);
    const tick = () => {
      if (near && ref.current) {
        const p = sectionProgress(ref.current);
        if (Math.abs(p - last) > 0.0002) {
          last = p;
          cbRef.current(p);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [ref]);
}
