import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ErrorBoundary from './ErrorBoundary.jsx';
import { useApp } from '../../app/providers/AppProvider.jsx';
import { isConstrainedGPU, keepsScenes } from '../../utils/device.js';
import { onPremountRequest, setCanvasReady } from '../../three/canvasEvents.js';

// A chapter's canvas is built when it comes within MOUNT_MARGIN of the viewport, or earlier when the
// background warm-up asks for it (three/warmup.js). On capable devices it is then kept alive, paused
// while off-screen, so scrolling back up never waits for a rebuild. Phones and low-core devices
// release a canvas once it is beyond RELEASE_MARGIN to save memory; the gap between the two margins
// (hysteresis) stops a canvas being rebuilt over and over around one boundary.
const MOUNT_MARGIN = '200% 0px';
const RELEASE_MARGIN = '450% 0px';
const MAX_RECOVERIES = 2;

// The WebGL canvas itself (three.js, React Three Fiber) loads on demand, in parallel with the rest of
// the page, so the page's own code is interactive before the 3D libraries have arrived.
const loadCanvasHost = () => import('./CanvasHost.jsx');
const CanvasHost = lazy(loadCanvasHost);

/**
 * Mounts a WebGL canvas while its section is near the viewport and pauses rendering when off-screen.
 * The section's photo stays on top until the scene has drawn its first frames, then crossfades away,
 * so a chapter never shows an empty canvas while it loads. Falls back to the photo when WebGL is
 * unavailable, the scene fails, or the GPU keeps losing the context.
 */
export default function LazyCanvas({
  children,
  className = '',
  camera,
  shadows = true,
  eager = false,
  dpr,
  gl,
  fallbackImage = '',
  paused = false // the owner can stop drawing while something covers the scene
}) {
  const ref = useRef(null);
  const { webglEnabled } = useApp();
  const [mounted, setMounted] = useState(eager);
  const [visible, setVisible] = useState(eager);
  const [ready, setReady] = useState(false);
  const [compiled, setCompiled] = useState(false);
  const [generation, setGeneration] = useState(0); // bumped to rebuild the canvas after a real context loss
  const [gaveUp, setGaveUp] = useState(false);
  const recoveries = useRef(0);
  const cleanupCanvas = useRef(null);
  const sectionId = useRef('');
  const keepAlive = useMemo(() => keepsScenes(), []);

  const adaptiveDpr = useMemo(() => {
    if (dpr) return dpr;
    return isConstrainedGPU() ? [1, 1.25] : [1, 1.5];
  }, [dpr]);

  useEffect(() => {
    if (!webglEnabled) return undefined;
    const el = ref.current;
    if (!el) return undefined;

    const near = new IntersectionObserver(([entry]) => entry.isIntersecting && setMounted(true), {
      rootMargin: MOUNT_MARGIN
    });
    const far = new IntersectionObserver(
      ([entry]) => !entry.isIntersecting && !eager && !keepAlive && setMounted(false),
      { rootMargin: RELEASE_MARGIN }
    );
    const vis = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: '10% 0px'
    });

    near.observe(el);
    far.observe(el);
    vis.observe(el);
    sectionId.current = el.closest('section')?.id || '';
    const stopListening = onPremountRequest(sectionId.current, () => setMounted(true));
    return () => {
      near.disconnect();
      far.disconnect();
      vis.disconnect();
      stopListening();
    };
  }, [eager, webglEnabled, keepAlive]);

  useEffect(() => {
    setCanvasReady(sectionId.current, ready);
  }, [ready]);

  // a released canvas has to show the photo again until it is rebuilt and has drawn
  useEffect(() => {
    if (!mounted) {
      setReady(false);
      setCompiled(false);
    }
  }, [mounted]);

  useEffect(() => () => cleanupCanvas.current?.(), []);

  const handleCreated = useCallback((renderer) => {
    const canvas = renderer.domElement;
    if (import.meta.env.DEV) {
      // dev-only: lets the perf scripts read renderer.info per section
      window.__renderers = window.__renderers || {};
      window.__renderers[ref.current?.closest('section')?.id || 'canvas'] = renderer;
    }

    const onLost = (e) => {
      // React Three Fiber calls forceContextLoss() itself when we release a canvas that scrolled far
      // away. That is intentional: by then the canvas has left the document, so ignore it. Treating it
      // as a crash is what used to switch chapters to still photos after scrolling back up.
      if (!canvas.isConnected) return;
      e.preventDefault();
      setReady(false);
      setCompiled(false);
      if (recoveries.current >= MAX_RECOVERIES) {
        setGaveUp(true);
        return;
      }
      recoveries.current += 1;
      // a real loss (driver reset, too many contexts, tab in background on mobile): rebuild the canvas
      setTimeout(() => setGeneration((g) => g + 1), 300);
    };
    canvas.addEventListener('webglcontextlost', onLost, false);
    cleanupCanvas.current?.();
    cleanupCanvas.current = () => canvas.removeEventListener('webglcontextlost', onLost, false);
  }, []);

  const handleReady = useCallback(() => setReady(true), []);
  const handleCompiled = useCallback(() => setCompiled(true), []);
  // nothing is drawn until the shaders exist; after that, draw while on screen (and not covered) or until the first frames are out
  const frameloop = compiled && (!ready || (visible && !paused)) ? 'always' : 'never';

  const showPhoto = !webglEnabled || gaveUp || !ready;
  const photo = (
    <div
      className={`canvas-fallback ${showPhoto ? '' : 'is-hidden'}`}
      style={fallbackImage ? { backgroundImage: `url(${fallbackImage})` } : undefined}
      aria-hidden="true"
    />
  );

  return (
    <div ref={ref} className={`canvas-wrap ${className}`} data-ready={ready ? 'true' : 'false'}>
      {webglEnabled && !gaveUp && (
        <ErrorBoundary fallback={null}>
          {mounted && (
            <Suspense fallback={null}>
              <CanvasHost
                key={generation}
                shadows={shadows}
                dpr={adaptiveDpr}
                frameloop={frameloop}
                camera={camera}
                gl={gl}
                compiled={compiled}
                onCreated={handleCreated}
                onCompiled={handleCompiled}
                onReady={handleReady}
              >
                {children}
              </CanvasHost>
            </Suspense>
          )}
        </ErrorBoundary>
      )}
      {photo}
    </div>
  );
}
