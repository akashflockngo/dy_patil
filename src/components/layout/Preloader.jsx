import { useEffect, useRef, useState } from 'react';
import { Crest } from '../ui/index.js';
import { scrollToTarget, startScroll, stopScroll } from '../../hooks/useScrollProgress.js';
import { useApp } from '../../app/providers/AppProvider.jsx';
import { elementForHash } from '../../app/router.js';
import { whenCanvasReady } from '../../three/canvasEvents.js';
import { reportStage, useLoadProgress } from '../../three/loadProgress.js';

// Never hold the visitor longer than this, even on a very slow connection: past it the page opens and
// the remaining scenes keep loading in the background (each still appears when it is reached).
const MAX_WAIT_MS = 30000;

/**
 * Loading screen for the home page. It stays until every 3D scene is prepared (see three/loadProgress.js):
 * 100% is shown only when the gate, campus, library, stadium and convocation scenes are all ready.
 */
export function Preloader() {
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

  useEffect(() => {
    stopScroll();
    document.body.style.overflow = 'hidden';
    window.scrollTo(0, 0);
    const t = setTimeout(() => setMinTime(true), webglEnabled ? 900 : 250);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = '';
    };
  }, [webglEnabled]);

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
      const target = elementForHash(window.location.hash);
      if (target) scrollToTarget(target, { immediate: true, force: true });
      return undefined;
    }
    if (minTime && ready && counted) {
      const t = setTimeout(() => setDone(true), 350); // let 100% register before the screen lifts
      return () => clearTimeout(t);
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
