import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import '../../three/trackLoading.js';

// The WebGL part of LazyCanvas, split out so three.js and React Three Fiber load on demand.

/**
 * Compiles every shader of the scene on the GPU's background threads (KHR_parallel_shader_compile)
 * before the first frame is drawn. Compiling synchronously blocked the page for 1-3 s per chapter.
 *
 * All scenes render through the post-processing composer into an off-screen buffer, and three.js
 * builds a different shader variant for off-screen targets (no tone mapping, linear output) than for
 * the screen. So compile against an off-screen target too, or every shader is compiled again on the
 * first real frame. Hidden objects are made visible for the compile so they don't stall when revealed.
 */
function PrecompileScene({ onDone }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    let cancelled = false;
    const finish = () => !cancelled && onDone();
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    const hidden = [];
    scene.traverse((o) => {
      if (o.visible === false) {
        hidden.push(o);
        o.visible = true;
      }
    });
    const previous = gl.getRenderTarget();
    let materials = new Set();
    try {
      gl.setRenderTarget(target);
      materials = gl.compile(scene, camera); // queues every program on the background compile threads
    } catch {
      /* nothing to wait for */
    } finally {
      gl.setRenderTarget(previous);
      hidden.forEach((o) => (o.visible = false));
    }
    // Wait until every program reports ready. This is three's compileAsync, done here so that it stops when
    // the scene is removed: three's own loop keeps polling after unmount and throws on a disposed material.
    const started = performance.now();
    let timer = 0;
    const check = () => {
      if (cancelled) return;
      materials.forEach((m) => {
        const program = gl.properties.get(m).currentProgram;
        if (!program || program.isReady()) materials.delete(m); // disposed meanwhile, or compiled
      });
      // never let a stuck driver keep the chapter on its photo forever
      if (materials.size === 0 || performance.now() - started > 8000) finish();
      else timer = setTimeout(check, 10);
    };
    check();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      target.dispose();
    };
  }, [gl, scene, camera, onDone]);
  return null;
}

/** Signals once the scene has drawn real frames, i.e. everything inside Suspense has loaded. */
function FirstFrames({ onReady }) {
  const frames = useRef(0);
  const sent = useRef(false);
  useFrame(() => {
    if (sent.current || ++frames.current < 2) return;
    sent.current = true;
    onReady();
  });
  return null;
}

// Resolution governor: every scene keeps its own frame rate up by drawing fewer pixels when the GPU
// falls behind, and more again once it has room. Scroll drives everything on this site, so a steady
// frame rate matters more than the last bit of sharpness. Measured on an integrated GPU, the library and
// campus scenes ran at 28-35 ms a frame at full resolution while scrolling.
const SLOW_MS = 22; // under about 45 fps: draw fewer pixels
const FAST_MS = 12; // clear headroom: draw more again
const STEP = 0.25;
const MIN_DPR = 0.75;
const WINDOW = 30; // frames averaged
const COOLDOWN_MS = 1000;

function AdaptiveResolution() {
  const setDpr = useThree((s) => s.setDpr);
  const start = useThree((s) => s.viewport.dpr);
  const st = useRef(null);
  if (!st.current) st.current = { dpr: start, max: start, times: [], last: 0, changed: 0, fastSince: 0 };

  useFrame(() => {
    // scripts/build-posters.mjs captures stills at full resolution
    if (window.__fullResolution) return;
    const s = st.current;
    const now = performance.now();
    const dt = now - s.last;
    s.last = now;
    // ignore the gap after a pause (off screen, or covered) and one-off hitches such as a texture upload
    if (dt <= 0 || dt > 250) return;
    s.times.push(dt);
    if (s.times.length > WINDOW) s.times.shift();
    if (s.times.length < WINDOW || now - s.changed < COOLDOWN_MS) return;
    const avg = s.times.reduce((t, x) => t + x, 0) / s.times.length;
    let next = s.dpr;
    if (avg > SLOW_MS && s.dpr > MIN_DPR) {
      next = Math.max(MIN_DPR, s.dpr - STEP);
      s.fastSince = 0;
    } else if (avg < FAST_MS && s.dpr < s.max) {
      if (!s.fastSince) s.fastSince = now;
      // only after a couple of seconds of headroom, so it never flickers between two sizes
      if (now - s.fastSince > 2000) next = Math.min(s.max, s.dpr + STEP);
    } else {
      s.fastSince = 0;
    }
    if (next !== s.dpr) {
      s.dpr = next;
      s.changed = now;
      s.fastSince = 0;
      s.times.length = 0;
      setDpr(next);
    }
  });
  return null;
}

export default function CanvasHost({ children, shadows, dpr, frameloop, camera, gl, compiled, onCreated, onCompiled, onReady }) {
  return (
    <Canvas
      shadows={shadows ? 'soft' : false}
      dpr={dpr}
      frameloop={frameloop}
      camera={{ fov: 38, near: 0.1, far: 400, position: [0, 2, 20], ...camera }}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false, ...gl }}
      onCreated={({ gl: renderer }) => {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        onCreated(renderer);
      }}
    >
      <Suspense fallback={null}>
        {children}
        <PrecompileScene onDone={onCompiled} />
        {compiled && <FirstFrames onReady={onReady} />}
        {compiled && <AdaptiveResolution />}
      </Suspense>
    </Canvas>
  );
}
