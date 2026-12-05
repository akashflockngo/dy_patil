import { useEffect, useState } from 'react';
import { Crest } from '../ui/index.js';
import { startScroll, stopScroll } from '../../hooks/useScrollProgress.js';
import { useApp } from '../../app/providers/AppProvider.jsx';
import { whenCanvasReady } from '../../three/canvasEvents.js';
import { useLoadProgress } from '../../three/loadProgress.js';

export function Preloader() {
  const { progress, active } = useLoadProgress();
  const { webglEnabled } = useApp();
  const [done, setDone] = useState(false);
  const [minTime, setMinTime] = useState(false);
  // the opening gate scene has drawn (downloads finishing is not enough: shaders still have to compile)
  const [gateReady, setGateReady] = useState(false);

  useEffect(() => {
    if (!webglEnabled) return undefined;
    let live = true;
    whenCanvasReady('top', 6000).then(() => live && setGateReady(true));
    return () => {
      live = false;
    };
  }, [webglEnabled]);

  useEffect(() => {
    stopScroll();
    document.body.style.overflow = 'hidden';
    window.scrollTo(0, 0);
    const minMs = webglEnabled ? 550 : 250;
    const t = setTimeout(() => setMinTime(true), minMs);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = '';
    };
  }, [webglEnabled]);

  useEffect(() => {
    if (done) {
      document.body.style.overflow = '';
      startScroll();
      return undefined;
    }
    if (!webglEnabled && minTime) {
      setDone(true);
      return undefined;
    }
    if (minTime && gateReady && !active && progress >= 100) {
      const t = setTimeout(() => setDone(true), 220);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [done, minTime, gateReady, active, progress, webglEnabled]);

  // Safety timeout: never trap the visitor or block LCP on slow networks
  useEffect(() => {
    const t = setTimeout(() => setDone(true), 6500);
    return () => clearTimeout(t);
  }, []);

  const displayProgress = webglEnabled ? Math.round(progress) : 100;

  return (
    <div className={`preloader ${done ? 'done' : ''}`} aria-hidden={done}>
      <div className="pl-inner">
        <Crest size={64} className="pl-crest" />
        <p className="pl-kicker">D Y Patil University, Pune | Ambi</p>
        <p className="pl-title">
          Knowledge is Supreme
        </p>
        <div className="pl-bar">
          <span style={{ transform: `scaleX(${Math.max(0.04, displayProgress / 100)})` }} />
        </div>
        <p className="pl-pct">{displayProgress}%</p>
      </div>
    </div>
  );
}
