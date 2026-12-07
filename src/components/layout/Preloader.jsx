import { useEffect, useRef, useState } from 'react';
import { Crest } from '../ui/index.js';
import { scrollToTarget, startScroll, stopScroll } from '../../hooks/useScrollProgress.js';
import { useApp } from '../../app/providers/AppProvider.jsx';
import { elementForHash } from '../../app/router.js';
import { requestPremount, whenCanvasReady } from '../../three/canvasEvents.js';
import { reportStage, useLoadProgress } from '../../three/loadProgress.js';
import { PLACE_KEY, isReturningVisit } from '../../app/returnVisit.js';

// Never hold the visitor longer than this, even on a very slow connection: past it the page opens and
// the remaining scenes keep loading in the background (each still appears when it is reached).
const MAX_WAIT_MS = 30000;

// A refresh brings the visitor back to where they were, instead of to the top of the gate again. On a
// return visit public/boot.js and app/returnVisit.js do that before the first paint, with no loading
// screen; on a first visit it happens here, under the loading screen.
const isRefresh = () => performance.getEntriesByType?.('navigation')[0]?.type === 'reload';
function savedPlace() {
  try {
    const y = Number(sessionStorage.getItem(PLACE_KEY));
    return isRefresh() && y > 0 ? y : 0;
  } catch {
    return 0;
  }
}
/** The 3D chapter filling the middle of the screen, if any (its section id). */
function sceneInView() {
  const mid = window.innerHeight / 2;
  for (const canvas of document.querySelectorAll('section[id] .canvas-wrap')) {
    const section = canvas.closest('section[id]');
    const r = section.getBoundingClientRect();
    if (r.top <= mid && r.bottom >= mid) return section.id;
  }
  return '';
}

/**
 * Back to the saved place while the loading screen still covers the page, and wait (briefly) for the
 * 3D there to draw, so the screen lifts on the finished scene rather than on its stand-in photo.
 */
async function returnToPlace(place) {
  scrollToTarget(place, { immediate: true, force: true });
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const id = sceneInView();
  if (!id) return;
  requestPremount(id);
  await whenCanvasReady(id, 6000);
}

function rememberPlace() {
  try {
    if (window.location.pathname === '/') sessionStorage.setItem(PLACE_KEY, String(Math.round(window.scrollY)));
  } catch {
    // storage blocked: a refresh starts at the top, as before
  }
}

/**
 * Loading screen for the home page. It stays until every 3D scene is prepared (see three/loadProgress.js):
 * 100% is shown only when the gate, campus, library, stadium and convocation scenes are all ready.
 * A return visit, whose browser already holds the scenes, never shows it (public/boot.js hides it
 * before the first paint) and the page opens as it was left.
 */
export function Preloader() {
  const [returning] = useState(isReturningVisit);
  const { progress, done: scenesReady, label } = useLoadProgress();
  const { webglEnabled } = useApp();
  const [done, setDone] = useState(false);
  const [minTime, setMinTime] = useState(false);
  const [shown, setShown] = useState(0); // the number on screen, counting smoothly up to `progress`
  const shownRef = useRef(0);

  // the opening gate scene has drawn its first frame (downloads alone are not enough: shaders compile)
  useEffect(() => {
    if (!webglEnabled) return undefined;
    let live = true;
    whenCanvasReady('top', 15000).then((ok) => live && reportStage('top', ok ? { built: true } : { skipped: true }));
    return () => {
      live = false;
    };
  }, [webglEnabled]);

  // the home page stays mounted while other pages are open, so the place is only taken on the home page
  useEffect(() => {
    const onHide = () => rememberPlace();
    window.addEventListener('pagehide', onHide);
    return () => window.removeEventListener('pagehide', onHide);
  }, []);

  useEffect(() => {
    if (returning) {
      setDone(true);
      return undefined;
    }
    stopScroll();
    document.body.style.overflow = 'hidden';
    window.scrollTo(0, 0);
    const t = setTimeout(() => setMinTime(true), webglEnabled ? 900 : 250);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = '';
    };
  }, [webglEnabled, returning]);

  // count the displayed number towards the real progress instead of jumping between values
  const target = webglEnabled ? progress : 100;
  useEffect(() => {
    let raf = 0;
    const step = () => {
      const current = shownRef.current;
      if (current >= target) return;
      const next = Math.min(target, current + Math.max(0.4, (target - current) * 0.12));
      shownRef.current = next;
      setShown(next);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  const ready = !webglEnabled || scenesReady;
  const counted = Math.floor(shown) >= 100 || !webglEnabled;

  useEffect(() => {
    if (done) {
      // starts the opening screen's entrance (styles/motion.css) as the loading screen lifts
      document.documentElement.dataset.loaded = '';
      document.body.style.overflow = '';
      startScroll();
      // arrived with a section in the address (/#schools, or from a link on another page): go there now
      // (a refresh was already taken back to its place, under the loading screen)
      const target = elementForHash(window.location.hash);
      if (target) scrollToTarget(target, { immediate: true, force: true });
      return undefined;
    }
    if (minTime && ready && counted) {
      let live = true;
      let t = 0;
      const place = elementForHash(window.location.hash) ? 0 : savedPlace();
      (place ? returnToPlace(place) : Promise.resolve()).then(() => {
        if (live) t = setTimeout(() => setDone(true), 350); // let 100% register before the screen lifts
      });
      return () => {
        live = false;
        clearTimeout(t);
      };
    }
    return undefined;
  }, [done, minTime, ready, counted]);

  useEffect(() => {
    const t = setTimeout(() => setDone(true), MAX_WAIT_MS);
    return () => clearTimeout(t);
  }, []);

  const pct = Math.floor(shown);
  let stepText = 'Loading';
  if (pct >= 100) stepText = 'Ready';
  else if (webglEnabled) stepText = scenesReady ? 'Finishing' : `Preparing the ${label.toLowerCase()}`;

  return (
    <div className={`preloader ${done ? 'done' : ''}`} aria-hidden={done}>
      <div className="pl-inner">
        <Crest size={64} className="pl-crest" />
        <p className="pl-kicker">D Y Patil University, Pune | Ambi</p>
        <p className="pl-title">Knowledge is Supreme</p>
        <div
          className="pl-bar"
          role="progressbar"
          aria-label="Preparing the campus in 3D"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <span style={{ transform: `scaleX(${Math.max(0.02, shown / 100)})` }} />
        </div>
        <div className="pl-status">
          <span className="pl-step">{stepText}</span>
          <span className="pl-pct">{pct}%</span>
        </div>
      </div>
    </div>
  );
}
