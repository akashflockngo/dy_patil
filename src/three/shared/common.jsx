import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useEnvironment, useGLTF, useTexture } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode, BlendFunction } from 'postprocessing';
import { isConstrainedGPU } from '../../utils/device.js';

const T = '/3d/textures';

/*
 * Asset preloading. Each scene module calls preloadAssets() at import time with exactly the URLs its
 * components request, so the files land in the same loader caches those components read from.
 * Importing a scene module early (see three/warmup.js) therefore downloads and decodes its assets
 * before the visitor reaches the chapter. Returns the URLs so the warm-up can wait for them.
 */
const pbrUrls = (name) => [`${T}/${name}/Diffuse.jpg`, `${T}/${name}/nor_gl.jpg`, `${T}/${name}/arm.jpg`];

export function preloadAssets({ pbr = [], textures = [], models = [], hdri = [] } = {}) {
  const urls = [];
  if (typeof window === 'undefined') return urls; // build-time prerender: nothing to fetch
  for (const name of pbr) {
    const set = pbrUrls(name);
    useTexture.preload(set); // same array as usePBR() requests, so the cache key matches
    urls.push(...set);
  }
  for (const url of textures) {
    useTexture.preload(url);
    urls.push(url);
  }
  for (const id of models) {
    useGLTF.preload(MODEL(id));
    urls.push(MODEL(id));
  }
  for (const files of hdri) {
    useEnvironment.preload({ files });
    urls.push(files);
  }
  return urls;
}

export const HDRI = {
  dawn: '/3d/hdri/kiara_1_dawn_1k.hdr',
  sky: '/3d/hdri/kloofendal_48d_partly_cloudy_puresky_2k.hdr',
  hall: '/3d/hdri/entrance_hall_1k.hdr',
  night: '/3d/hdri/dikhololo_night_1k.hdr'
};

export const MODEL = (id) => `/3d/models/${id}/${id}.gltf`;

export { isConstrainedGPU };

/**
 * Poly Haven PBR set (diffuse / normal / ARM) -> material props, cloned so each use can have its own tiling.
 * Disposes cloned textures cleanly when unmounted.
 */
export function usePBR(name, repeat = [1, 1], { metal = false, normalScale = 1 } = {}) {
  const [map, normalMap, arm] = useTexture(pbrUrls(name));
  const rx = repeat[0];
  const ry = repeat[1];

  const bundle = useMemo(() => {
    const prep = (t, srgb) => {
      const c = t.clone();
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(rx, ry);
      c.anisotropy = isConstrainedGPU() ? 4 : 8;
      c.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      c.needsUpdate = true;
      return c;
    };
    const m = prep(map, true);
    const n = prep(normalMap, false);
    const a = prep(arm, false);
    const props = {
      map: m,
      normalMap: n,
      roughnessMap: a,
      aoMap: a,
      normalScale: new THREE.Vector2(normalScale, normalScale)
    };
    if (metal) props.metalnessMap = a;
    return { props, disposable: [m, n, a] };
  }, [map, normalMap, arm, rx, ry, metal, normalScale]);

  useEffect(() => {
    return () => {
      bundle.disposable.forEach((tex) => tex.dispose());
    };
  }, [bundle]);

  return bundle.props;
}

/**
 * Redraws the shadow map every `every` frames instead of every frame. Drawing it renders the whole scene
 * a second time from the light; in the campus and library scenes, where only a few small things move
 * (cars, people, a book), that held scrolling near 36 fps on an integrated GPU. A moving shadow updated
 * 20 times a second looks the same as one updated 60 times.
 */
export function ThrottledShadows({ every = 3 }) {
  const gl = useThree((s) => s.gl);
  const frame = useRef(0);
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl]);
  useFrame(() => {
    frame.current += 1;
    if (frame.current % every === 0) gl.shadowMap.needsUpdate = true;
  });
  return null;
}

/** Cinematic grade shared by every 3D scene */
export function Grade({ bloom = 0.6, threshold = 0.85, vignette = 0.55, noise = 0.035, bloomRef, children }) {
  const multisampling = useMemo(() => (isConstrainedGPU() ? 0 : 2), []);
  return (
    <EffectComposer multisampling={multisampling} enableNormalPass={false}>
      {children}
      <Bloom ref={bloomRef} mipmapBlur levels={isConstrainedGPU() ? 5 : 8} intensity={bloom} luminanceThreshold={threshold} luminanceSmoothing={0.2} radius={0.75} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={noise} />
      <Vignette eskil={false} offset={0.22} darkness={vignette} />
    </EffectComposer>
  );
}

/** Context-scoped radial sprite used for dust, glints and bokeh with automatic disposal */
export function useDotTexture() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.65)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);

  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/** Canvas texture helper (sRGB) */
export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = isConstrainedGPU() ? 4 : 8;
  return t;
}

/** DYPU crest drawn to a canvas (same artwork as the SVG crest) */
export function drawCrest(x, cx, cy, s) {
  x.save();
  x.translate(cx, cy);
  x.scale(s, s);
  x.beginPath();
  x.moveTo(-30, -34);
  x.lineTo(0, -38);
  x.lineTo(30, -34);
  x.lineTo(30, 4);
  x.quadraticCurveTo(30, 22, 0, 36);
  x.quadraticCurveTo(-30, 22, -30, 4);
  x.closePath();
  x.fillStyle = '#A22D35';
  x.fill();
  x.lineWidth = 3;
  x.strokeStyle = '#2b2f3a';
  x.stroke();
  x.strokeStyle = '#fff';
  x.lineCap = 'round';
  x.lineWidth = 2.2;
  for (let i = -5; i <= 5; i++) {
    const a = -Math.PI / 2 + i * 0.26;
    x.beginPath();
    x.moveTo(Math.cos(a) * 9, -2 + Math.sin(a) * 9);
    x.lineTo(Math.cos(a) * 21, -2 + Math.sin(a) * 21);
    x.stroke();
  }
  x.fillStyle = '#fff';
  x.fillRect(-11, -4, 10, 6);
  x.fillRect(1, -4, 10, 6);
  x.lineWidth = 1.6;
  x.beginPath();
  x.moveTo(0, 2);
  x.lineTo(0, 32);
  x.stroke();
  x.restore();
}
