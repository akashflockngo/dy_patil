import { useEffect, useMemo, useRef, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Environment, Html, useTexture } from '@react-three/drei';
import { TiltShift2 } from '@react-three/postprocessing';
import { Grade, HDRI, ThrottledShadows, canvasTexture, isConstrainedGPU, preloadAssets } from '../../../three/shared/common.jsx';

export const PRELOAD_URLS = preloadAssets({
  hdri: [HDRI.sky],
  textures: ['/3d/textures/leafy_grass/nor_gl.jpg']
});
import { sectionProgress } from '../../../hooks/useScrollProgress.js';
import { rng, smooth, lerp, clamp } from '../../../utils/math.js';

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function vnoise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const fbm = (x, y) => {
  let f = 0;
  let amp = 0.5;
  for (let i = 0; i < 5; i++) {
    f += amp * vnoise(x, y);
    x *= 2.03;
    y *= 2.03;
    amp *= 0.5;
  }
  return f;
};

export const STOP_VIEWS = [
  { pos: [84, 62, 132], look: [-6, 6, -26] },
  { pos: [4, 28, 52], look: [-34, 2, -2] },
  { pos: [-2, 14, 48], look: [30, 6, 2] },
  { pos: [8, 30, 6], look: [48, 8, -40] },
  { pos: [64, 24, 14], look: [106, 6, -30] },
  { pos: [-2, 44, -6], look: [-46, 0, -62] }
];

const PINS = [
  { label: 'Main gate', pos: [0, 5, 70], stop: 0 },
  { label: 'Academic blocks', pos: [-32, 8, 2], stop: 1 },
  { label: 'Crimson building', pos: [30, 11.5, 4], stop: 2 },
  { label: 'Hostels', pos: [46, 15, -36], stop: 3 },
  { label: 'Hospital', pos: [90, 15, -30], stop: 4 },
  { label: 'Stadium', pos: [-44, 22, -60], stop: 5 }
];

const BUILDINGS = [
  { x: -32, z: 10, w: 26, d: 11, f: 5, t: 'sand' },
  { x: -32, z: -12, w: 26, d: 11, f: 4, t: 'sand' },
  { x: -48, z: -1, w: 9, d: 33, f: 4, t: 'sand' },
  { x: -16, z: -1, w: 6, d: 10, f: 3, t: 'glass' },
  { x: 2, z: -26, w: 32, d: 12, f: 4, t: 'admin' },
  { x: 2, z: -36, w: 14, d: 8, f: 2, t: 'sand' },
  { x: 30, z: 4, w: 15, d: 12, f: 8, t: 'crimson' },
  { x: 30, z: 20, w: 12, d: 9, f: 4, t: 'sand' },
  { x: 38, z: -34, w: 9, d: 9, f: 11, t: 'hostel' },
  { x: 52, z: -30, w: 9, d: 9, f: 12, t: 'hostel' },
  { x: 48, z: -46, w: 9, d: 9, f: 10, t: 'hostel' },
  { x: 60, z: -44, w: 8, d: 16, f: 6, t: 'crimson' },
  { x: 22, z: -54, w: 16, d: 9, f: 2, t: 'sand' },
  { x: -44, z: -34, w: 14, d: 5, f: 3, t: 'crimson' },
  { x: 90, z: -30, w: 24, d: 14, f: 10, t: 'hospital' },
  { x: 90, z: -43, w: 30, d: 12, f: 3, t: 'hospital' }
];

// the stadium (stands and floodlight towers reach 30.5 from its centre): nothing is planted or driven inside it
const STADIUM = { x: -44, z: -60, r: 32 };
const inStadium = (x, z) => Math.hypot(x - STADIUM.x, z - STADIUM.z) < STADIUM.r;

const TILE_SPECS = {
  sand: { wall: '#d6bf99', band: '#c2a67c', frame: '#ece2d0', g1: '#25313b', g2: '#7d93a3', w: 0.58, h: 0.52, m: 2 },
  admin: { wall: '#e3d6bf', band: '#a22d35', frame: '#f4eee4', g1: '#202a33', g2: '#8aa0b0', w: 0.7, h: 0.6, m: 3 },
  crimson: { wall: '#a3323a', band: '#86252d', frame: '#f2ece2', g1: '#1d242c', g2: '#71889a', w: 0.5, h: 0.55, m: 1 },
  hostel: { wall: '#e6dac6', band: '#b23a42', frame: '#f6f1e8', g1: '#26303a', g2: '#8396a4', w: 0.62, h: 0.5, m: 1 },
  hospital: { wall: '#a39e95', band: '#d0702c', frame: '#eeece7', g1: '#1f2a33', g2: '#8ea6b5', w: 0.66, h: 0.5, m: 2 },
  glass: { wall: '#3d4b57', band: '#2b353e', frame: '#5f6e7a', g1: '#1b2329', g2: '#9fb4c3', w: 0.94, h: 0.86, m: 3 }
};

function createTile(type) {
  const s = TILE_SPECS[type];
  const t = canvasTexture(128, 128, (x, w, h) => {
    x.fillStyle = s.wall;
    x.fillRect(0, 0, w, h);
    const id = x.getImageData(0, 0, w, h);
    for (let i = 0; i < id.data.length; i += 4) {
      const n = (Math.random() - 0.5) * 12;
      id.data[i] += n;
      id.data[i + 1] += n;
      id.data[i + 2] += n;
    }
    x.putImageData(id, 0, 0);
    x.fillStyle = s.band;
    x.fillRect(0, h - 9, w, 9);
    const ww = w * s.w;
    const wh = h * s.h;
    const wx = (w - ww) / 2;
    const wy = h * 0.18;
    x.fillStyle = s.frame;
    x.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
    const g = x.createLinearGradient(0, wy, 0, wy + wh);
    g.addColorStop(0, s.g2);
    g.addColorStop(1, s.g1);
    x.fillStyle = g;
    x.fillRect(wx, wy, ww, wh);
    x.fillStyle = s.frame;
    for (let i = 1; i <= s.m; i++) x.fillRect(wx + (ww * i) / (s.m + 1) - 1.5, wy, 3, wh);
    x.fillStyle = 'rgba(0,0,0,.22)';
    x.fillRect(wx - 3, wy + wh + 3, ww + 6, 3);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function Building({ x, z, w, d, f, t, baseTile }) {
  const bay = t === 'glass' ? 2 : 1.25;
  const { mats, units, disposable } = useMemo(() => {
    const face = (len) => {
      const c = baseTile.clone();
      c.repeat.set(Math.max(1, Math.round(len / bay)), f);
      c.needsUpdate = true;
      const mat = new THREE.MeshStandardMaterial({ map: c, roughness: 0.82, metalness: t === 'glass' ? 0.25 : 0 });
      return { mat, tex: c };
    };
    const roof = new THREE.MeshStandardMaterial({ color: '#948d80', roughness: 0.95 });
    const sx = face(d);
    const sz = face(w);
    const r = rng(Math.abs(x * 31 + z * 17) + 3);
    const roofUnits = Array.from({ length: Math.round((w * d) / 60) + 1 }, () => [
      (r() - 0.5) * (w - 3),
      (r() - 0.5) * (d - 3),
      0.8 + r() * 1.6,
      0.8 + r() * 1.2
    ]);
    return {
      mats: [sx.mat, sx.mat, roof, roof, sz.mat, sz.mat],
      units: roofUnits,
      disposable: [sx.mat, sx.tex, sz.mat, sz.tex, roof]
    };
  }, [baseTile, t, w, d, f, x, z, bay]);

  useEffect(() => () => disposable.forEach((dObj) => dObj.dispose()), [disposable]);

  const cap = TILE_SPECS[t].band;
  return (
    <group position={[x, 0, z]}>
      <mesh castShadow receiveShadow position-y={f / 2} material={mats}>
        <boxGeometry args={[w, f, d]} />
      </mesh>
      <mesh castShadow receiveShadow position-y={f + 0.12}>
        <boxGeometry args={[w + 0.25, 0.24, d + 0.25]} />
        <meshStandardMaterial color={t === 'admin' || t === 'hostel' ? cap : '#a99a7e'} roughness={0.9} />
      </mesh>
      {units.map(([ux, uz, uw, ud], i) => (
        <mesh key={i} castShadow position={[ux, f + 0.5, uz]}>
          <boxGeometry args={[uw, 0.7, ud]} />
          <meshStandardMaterial color={i % 3 ? '#b8b4ab' : '#7f868d'} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

const PLAN = 420;
const PX = 1024;
const NOISE_PX = 256;
const toPx = (v) => ((v + PLAN / 2) / PLAN) * PX;

function useSitePlan() {
  const tex = useMemo(() => {
    const noiseCanvas = document.createElement('canvas');
    noiseCanvas.width = NOISE_PX;
    noiseCanvas.height = NOISE_PX;
    const nx = noiseCanvas.getContext('2d');
    const img = nx.createImageData(NOISE_PX, NOISE_PX);
    for (let j = 0; j < NOISE_PX; j++) {
      for (let i = 0; i < NOISE_PX; i++) {
        const n = fbm(i / 11, j / 11);
        const n2 = fbm(i / 2.2 + 40, j / 2.2);
        const k = (j * NOISE_PX + i) * 4;
        img.data[k] = 128 + n * 46 - n2 * 22;
        img.data[k + 1] = 126 + n * 34 - n2 * 16;
        img.data[k + 2] = 82 + n * 18 - n2 * 14;
        img.data[k + 3] = 255;
      }
    }
    nx.putImageData(img, 0, 0);

    const t = canvasTexture(PX, PX, (x) => {
      x.drawImage(noiseCanvas, 0, 0, PX, PX);

      const rect = (x0, z0, x1, z1, c, r = 0) => {
        x.fillStyle = c;
        x.beginPath();
        x.roundRect(toPx(x0), toPx(z0), toPx(x1) - toPx(x0), toPx(z1) - toPx(z0), r);
        x.fill();
      };
      const lawn = (x0, z0, x1, z1) => {
        rect(x0, z0, x1, z1, '#5d7a34', 6);
        x.globalAlpha = 0.25;
        for (let i = 0; i < 60; i++) {
          x.fillStyle = i % 2 ? '#6e8a3c' : '#4f6b2c';
          const cx = toPx(x0 + Math.random() * (x1 - x0));
          const cy = toPx(z0 + Math.random() * (z1 - z0));
          x.beginPath();
          x.arc(cx, cy, 3 + Math.random() * 9, 0, 7);
          x.fill();
        }
        x.globalAlpha = 1;
      };

      x.globalAlpha = 0.55;
      rect(-80, -100, 90, 80, '#6d7f3c', 20);
      x.globalAlpha = 1;
      rect(-22, -16, 22, 26, '#b36e57', 4);
      rect(-58, -22, -8, 22, '#b9a387', 4);
      rect(16, -10, 44, 30, '#b36e57', 4);
      rect(26, -58, 70, -18, '#b9a387', 4);
      rect(76, -50, 106, -11, '#b9a387', 4);

      lawn(-17, -11, 17, 21);
      lawn(-30, 30, -6, 62);
      lawn(6, 30, 30, 62);
      lawn(-76, -90, -12, -30);
      lawn(-6, -62, 18, -44);

      x.fillStyle = '#9b8d70';
      x.beginPath();
      x.arc(toPx(-44), toPx(-60), (31 / PLAN) * PX, 0, 7);
      x.fill();

      x.strokeStyle = '#55575b';
      x.lineCap = 'round';
      x.lineJoin = 'round';
      const road = (pts, wdt) => {
        x.lineWidth = (wdt / PLAN) * PX;
        x.beginPath();
        pts.forEach(([a, b], i) => (i ? x.lineTo(toPx(a), toPx(b)) : x.moveTo(toPx(a), toPx(b))));
        x.stroke();
      };
      road([[0, 140], [0, 26]], 5);
      road(LOOP, 3.6);
      road([[90, -8], [90, -22]], 3);
      road([[0, -16], [0, -72]], 3);
      road([[66, -8], [130, -8]], 3.2);

      x.strokeStyle = 'rgba(240,235,225,.7)';
      x.setLineDash([6, 8]);
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(toPx(0), toPx(140));
      x.lineTo(toPx(0), toPx(28));
      x.stroke();
      x.setLineDash([]);

      x.strokeStyle = '#c8a88c';
      x.lineWidth = (1.2 / PLAN) * PX;
      x.beginPath();
      x.moveTo(toPx(-17), toPx(-11));
      x.lineTo(toPx(17), toPx(21));
      x.moveTo(toPx(17), toPx(-11));
      x.lineTo(toPx(-17), toPx(21));
      x.stroke();
      x.beginPath();
      x.arc(toPx(0), toPx(5), (5 / PLAN) * PX, 0, 7);
      x.stroke();
    });
    t.anisotropy = isConstrainedGPU() ? 4 : 16;
    return t;
  }, []);

  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function Ground() {
  const plan = useSitePlan();
  const grassN = useTexture('/3d/textures/leafy_grass/nor_gl.jpg');
  const n = useMemo(() => {
    const c = grassN.clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(160, 160);
    c.needsUpdate = true;
    return c;
  }, [grassN]);
  useEffect(() => () => n.dispose(), [n]);

  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[PLAN, PLAN]} />
      <meshStandardMaterial map={plan} normalMap={n} normalScale={[0.6, 0.6]} roughness={0.96} />
    </mesh>
  );
}

function Hills() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1400, 1400, 160, 160);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const col = [];
    const c = new THREE.Color();
    const dry = new THREE.Color('#8f8a5e');
    const green = new THREE.Color('#5d7039');
    const rock = new THREE.Color('#7a6d58');
    const haze = new THREE.Color('#a3a58a');

    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const d = Math.hypot(x * 0.9, (z + 60) * 1.1);
      const ridge = fbm(x * 0.006 + 3, z * 0.006);
      const mask = smooth(190, 420, d);
      let y = mask * (18 + ridge * 120 + Math.pow(fbm(x * 0.02, z * 0.02), 2) * 40) - 0.6;
      y = Math.min(y, 70 + fbm(x * 0.01, z * 0.01) * 25);
      p.setY(i, y);
      const k = clamp(y / 90);
      c.copy(dry)
        .lerp(green, clamp(fbm(x * 0.03, z * 0.03) * 1.4 - 0.2))
        .lerp(rock, smooth(0.55, 0.95, k))
        .lerp(haze, smooth(300, 650, d) * 0.6);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <mesh geometry={geo} receiveShadow position-y={-0.05}>
      <meshStandardMaterial vertexColors roughness={1} />
    </mesh>
  );
}

function crownGeo(seed) {
  const r = rng(seed * 1000);
  const lobes = [[0, 0.15, 0, 0.78]];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + r();
    lobes.push([Math.cos(a) * 0.5, -0.05 + r() * 0.35, Math.sin(a) * 0.5, 0.42 + r() * 0.2]);
  }
  lobes.push([0, 0.62, 0, 0.45]);
  const parts = lobes.map(([x, y, z, rad]) => {
    const g = new THREE.SphereGeometry(rad, 10, 7);
    g.translate(x, y, z);
    return g;
  });
  const g = mergeGeometries(parts);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const col = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = 0.9 + fbm(v.x * 4 + seed, v.y * 4 + v.z * 3) * 0.22;
    v.x *= n;
    v.z *= n;
    v.y *= 0.92 + (n - 0.9);
    p.setXYZ(i, v.x, v.y, v.z);
    const ao = 0.42 + 0.58 * smooth(-0.5, 0.9, v.y);
    col.push(ao, ao, ao);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function Trees() {
  const crowns = useRef();
  const trunks = useRef();
  const items = useMemo(() => {
    const r = rng(7);
    const out = [];
    const add = (x, z, s, palm = false) => {
      const c = r();
      if (inStadium(x, z) || (x > 74 && x < 108 && z > -52 && z < -10)) return;
      out.push({ x, z, s, palm, c });
    };
    for (let z = 32; z < 138; z += 6) {
      add(-4.5, z, 0.85, true);
      add(4.5, z + 3, 0.85, true);
    }
    for (let x = -60; x <= 64; x += 5.5) {
      add(x, 29.5, 0.9 + r() * 0.5);
      add(x + 2, -76, 1 + r() * 0.6);
    }
    for (let z = -70; z <= 24; z += 6) {
      add(70, z, 1 + r() * 0.5);
      add(-66, z, 1 + r() * 0.5);
    }
    for (let i = 0; i < 220; i++) {
      const a = r() * Math.PI * 2;
      const d = 95 + r() * 90;
      add(Math.cos(a) * d * 1.1, Math.sin(a) * d - 20, 1.1 + r() * 1.3);
    }
    for (let i = 0; i < 70; i++) {
      const x = -18 + r() * 36;
      const z = 31 + r() * 30;
      if (Math.abs(x) > 7) add(x, z, 0.8 + r() * 0.8);
    }
    [
      [-17, -11],
      [17, -11],
      [-17, 21],
      [17, 21],
      [-20, 4],
      [20, 4],
      [-10, -14],
      [10, -14],
      [10, 24],
      [-10, 24],
      [80, -6],
      [100, -6]
    ].forEach(([x, z]) => add(x, z, 1.3));
    return out;
  }, []);

  const geos = useMemo(
    () => ({ crown: crownGeo(1.3), trunk: new THREE.CylinderGeometry(0.08, 0.14, 1, 6) }),
    []
  );
  const leafN = useTexture('/3d/textures/leafy_grass/nor_gl.jpg');
  const leaf = useMemo(() => {
    const c = leafN.clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(3, 2);
    c.needsUpdate = true;
    return c;
  }, [leafN]);

  useEffect(() => () => {
    geos.crown.dispose();
    geos.trunk.dispose();
    leaf.dispose();
  }, [geos, leaf]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const c = new THREE.Color();
    const shades = ['#3c5426', '#4a6330', '#566e35', '#425a2b', '#5f6f33', '#344a22'];
    items.forEach((t, i) => {
      const s = t.s;
      e.set(0, t.c * 6.28, 0);
      q.setFromEuler(e);
      if (t.palm) m.compose(new THREE.Vector3(t.x, 3.6 * s, t.z), q, new THREE.Vector3(1.3 * s, 0.5 * s, 1.3 * s));
      else m.compose(new THREE.Vector3(t.x, 1.9 * s, t.z), q, new THREE.Vector3(1.35 * s, 1.15 * s, 1.35 * s));
      crowns.current.setMatrixAt(i, m);
      c.set(shades[Math.floor(t.c * shades.length)]).offsetHSL(0, 0, (t.c - 0.5) * 0.06);
      crowns.current.setColorAt(i, c);
      m.compose(
        new THREE.Vector3(t.x, (t.palm ? 1.8 : 0.6) * s, t.z),
        q,
        new THREE.Vector3(s, (t.palm ? 3.6 : 1.2) * s, s)
      );
      trunks.current.setMatrixAt(i, m);
    });
    crowns.current.instanceMatrix.needsUpdate = true;
    crowns.current.instanceColor.needsUpdate = true;
    trunks.current.instanceMatrix.needsUpdate = true;
  }, [items]);

  return (
    <>
      <instancedMesh ref={crowns} args={[geos.crown, null, items.length]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors normalMap={leaf} normalScale={[2.2, 2.2]} roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={trunks} args={[geos.trunk, null, items.length]} castShadow>
        <meshStandardMaterial color="#5a4a3a" roughness={1} />
      </instancedMesh>
    </>
  );
}

function Stadium({ night = false }) {
  const field = useMemo(
    () =>
      canvasTexture(1024, 1024, (x, w, h) => {
        for (let i = 0; i < 16; i++) {
          x.fillStyle = i % 2 ? '#41652a' : '#4b712f';
          x.fillRect((i * w) / 16, 0, w / 16 + 1, h);
        }
        const id = x.getImageData(0, 0, w, h);
        for (let i = 0; i < id.data.length; i += 4) {
          const n = (Math.random() - 0.5) * 16;
          id.data[i] += n;
          id.data[i + 1] += n;
          id.data[i + 2] += n * 0.5;
        }
        x.putImageData(id, 0, 0);
        x.strokeStyle = 'rgba(255,255,255,.85)';
        x.lineWidth = 3;
        x.beginPath();
        x.arc(w / 2, h / 2, w * 0.47, 0, 7);
        x.stroke();
        x.beginPath();
        x.ellipse(w / 2, h / 2, w * 0.14, w * 0.2, 0, 0, 7);
        x.stroke();
        x.fillStyle = '#c9b58e';
        x.fillRect(w / 2 - 14, h / 2 - 66, 28, 132);
      }),
    []
  );
  const stands = useMemo(() => {
    const pts = [new THREE.Vector2(23, 0), new THREE.Vector2(23, 0.8)];
    for (let i = 0; i < 8; i++) {
      pts.push(new THREE.Vector2(23.4 + i * 0.7, 0.8 + i * 0.45));
      pts.push(new THREE.Vector2(23.4 + i * 0.7 + 0.7, 0.8 + i * 0.45));
    }
    pts.push(new THREE.Vector2(29.6, 4.4), new THREE.Vector2(29.6, 0));
    return new THREE.LatheGeometry(pts, 96, Math.PI * 0.15, Math.PI * 1.25);
  }, []);
  const seats = useMemo(() => {
    const t = canvasTexture(64, 256, (x, w, h) => {
      for (let i = 0; i < 32; i++) {
        x.fillStyle = i % 2 ? '#9a958b' : i % 8 === 0 ? '#7a2a31' : '#55575c';
        x.fillRect(0, (i * h) / 32, w, h / 32 + 1);
      }
    });
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(60, 1);
    return t;
  }, []);
  const roof = useMemo(
    () => new THREE.LatheGeometry([new THREE.Vector2(25.5, 6.4), new THREE.Vector2(30.2, 7.2)], 96, Math.PI * 0.15, Math.PI * 1.25),
    []
  );
  useEffect(() => () => {
    field.dispose();
    stands.dispose();
    seats.dispose();
    roof.dispose();
  }, [field, stands, seats, roof]);
  const towers = [0, 0.5, 1, 1.5].map((a) => [Math.cos(a * Math.PI) * 30.5, Math.sin(a * Math.PI) * 30.5]);

  return (
    <group position={[-44, 0, -60]}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.03} receiveShadow>
        <circleGeometry args={[22, 96]} />
        <meshStandardMaterial map={field} roughness={0.95} />
      </mesh>
      <mesh geometry={stands} castShadow receiveShadow>
        <meshStandardMaterial map={seats} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={roof} castShadow>
        <meshStandardMaterial color="#d4d4cf" roughness={0.5} metalness={0.3} side={THREE.DoubleSide} />
      </mesh>
      {towers.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]} rotation-y={Math.atan2(-x, -z)}>
          <mesh castShadow position-y={9}>
            <cylinderGeometry args={[0.18, 0.32, 18, 8]} />
            <meshStandardMaterial color="#8d939a" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, 18.3, 0.3]} rotation-x={-0.35}>
            <boxGeometry args={[3.4, 1.8, 0.3]} />
            <meshStandardMaterial color="#d5d8dc" emissive="#fff6e0" emissiveIntensity={night ? 6 : 0.35} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Tents() {
  return (
    <group position={[-6, 0, -50]}>
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i} position={[(i % 3) * 5.2, 0, Math.floor(i / 3) * 5.2]}>
          <mesh castShadow receiveShadow position-y={0.7}>
            <boxGeometry args={[4.6, 1.4, 4.6]} />
            <meshStandardMaterial color="#f4f2ec" roughness={0.7} />
          </mesh>
          <mesh castShadow position-y={2.1} rotation-y={Math.PI / 4}>
            <coneGeometry args={[3.3, 1.4, 4]} />
            <meshStandardMaterial color="#fbfaf6" roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function MiniGate() {
  const sign = useMemo(
    () =>
      canvasTexture(512, 96, (x, w, h) => {
        x.fillStyle = '#9b2530';
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#f3e3c3';
        x.font = '600 44px Cinzel, Georgia';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText('D Y PATIL UNIVERSITY', w / 2, h / 2 + 2);
      }),
    []
  );
  return (
    <group position={[0, 0, 70]}>
      {[-3.2, 3.2].map((x) => (
        <mesh key={x} castShadow position={[x, 1.6, 0]}>
          <boxGeometry args={[1.3, 3.2, 1.3]} />
          <meshStandardMaterial color="#d3bb93" roughness={0.9} />
        </mesh>
      ))}
      <mesh castShadow position={[0, 3.05, 0]}>
        <boxGeometry args={[7.8, 0.75, 0.7]} />
        <meshStandardMaterial color="#8f1f2b" roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.05, 0.36]}>
        <planeGeometry args={[6, 0.6]} />
        <meshBasicMaterial map={sign} toneMapped={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 6.5, 0.55, 0]} castShadow>
          <boxGeometry args={[8, 1.1, 0.4]} />
          <meshStandardMaterial color="#cdb894" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

// The ring road the cars follow (and the site plan draws). It passes east of the stadium and the small
// block at (2, -36), then runs west along z = -24, north of the stands and clear of the floodlight towers.
const LOOP = [
  [-62, 26],
  [66, 26],
  [66, -72],
  [-8, -72],
  [-8, -40],
  [-18, -40],
  [-18, -24],
  [-62, -24],
  [-62, 26]
];

function along(path, t) {
  const segs = [];
  let L = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const l = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
    segs.push(l);
    L += l;
  }
  let d = (((t % 1) + 1) % 1) * L;
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i]) {
      const k = d / segs[i];
      const a = path[i];
      const b = path[i + 1];
      return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), Math.atan2(b[0] - a[0], b[1] - a[1])];
    }
    d -= segs[i];
  }
  return [path[0][0], path[0][1], 0];
}

function Life() {
  const cars = useRef();
  const people = useRef();
  const N = 14;
  const P = 160;
  const data = useMemo(() => {
    const r = rng(11);
    const ped = Array.from({ length: P }, () => {
      const zone = r();
      if (zone < 0.35) {
        return {
          kind: 'blvd',
          x: (r() < 0.5 ? -3 : 3) + (r() - 0.5) * 0.8,
          z0: 28 + r() * 100,
          sp: (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.5)
        };
      }
      if (zone < 0.75) {
        const a = r() < 0.5;
        return { kind: 'diag', a, t0: r(), sp: (0.004 + r() * 0.004) * (r() < 0.5 ? -1 : 1) };
      }
      return { kind: 'plaza', cx: -50 + r() * 110, cz: -60 + r() * 90, ph: r() * 6, rad: 0.5 + r() * 2.5 };
    });
    const tones = ['#f2f2f2', '#1f2a44', '#a22d35', '#3a3a3a', '#d9c3a1', '#2f5d8a', '#ffffff', '#6b2a33'];
    return {
      ped,
      colors: ped.map(() => tones[Math.floor(r() * tones.length)]),
      carCol: Array.from(
        { length: N },
        () => ['#e8e8e8', '#202226', '#8a8d92', '#a22d35', '#f2f2f2', '#2c3e57'][Math.floor(r() * 6)]
      )
    };
  }, []);

  useLayoutEffect(() => {
    const c = new THREE.Color();
    data.colors.forEach((col, i) => people.current.setColorAt(i, c.set(col)));
    data.carCol.forEach((col, i) => cars.current.setColorAt(i, c.set(col)));
    people.current.instanceColor.needsUpdate = true;
    cars.current.instanceColor.needsUpdate = true;
  }, [data]);

  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const s = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < N; i++) {
      const [x, z, a] = along(LOOP, i / N + t * 0.006 * (i % 2 ? 1 : 1.15));
      const off = 0.8;
      v.set(x + Math.cos(a) * off, 0.28, z - Math.sin(a) * off);
      q.setFromAxisAngle(up, a);
      m.compose(v, q, s);
      cars.current.setMatrixAt(i, m);
    }
    cars.current.instanceMatrix.needsUpdate = true;
    data.ped.forEach((p, i) => {
      let x;
      let z;
      if (p.kind === 'blvd') {
        z = 28 + ((((p.z0 - 28 + t * p.sp) % 110) + 110) % 110);
        x = p.x;
      } else if (p.kind === 'diag') {
        const k = (((p.t0 + t * p.sp) % 1) + 1) % 1;
        x = lerp(p.a ? -17 : 17, p.a ? 17 : -17, k);
        z = lerp(-11, 21, k) + (p.a ? 0.4 : -0.4);
      } else {
        x = p.cx + Math.cos(t * 0.15 + p.ph) * p.rad;
        z = p.cz + Math.sin(t * 0.15 + p.ph) * p.rad;
      }
      v.set(x, 0.26, z);
      q.identity();
      m.compose(v, q, s);
      people.current.setMatrixAt(i, m);
    });
    people.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={cars} args={[null, null, N]} castShadow>
        <boxGeometry args={[0.55, 0.45, 1.25]} />
        <meshStandardMaterial metalness={0.5} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={people} args={[null, null, P]} castShadow>
        <capsuleGeometry args={[0.09, 0.32, 2, 6]} />
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
    </>
  );
}

/** A lit red cross on the hospital's roof, so the building reads as a hospital from the air. */
function HospitalSign() {
  return (
    <group position={[90, 10.25, -23.6]}>
      <mesh castShadow position-y={2.1}>
        <boxGeometry args={[4.2, 4.2, 0.3]} />
        <meshStandardMaterial color="#f4f2ee" roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.1, 0.2]}>
        <boxGeometry args={[3.2, 1, 0.12]} />
        <meshStandardMaterial color="#c8202b" emissive="#c8202b" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0, 2.1, 0.2]}>
        <boxGeometry args={[1, 3.2, 0.12]} />
        <meshStandardMaterial color="#c8202b" emissive="#c8202b" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

function Director({ sectionRef, onStop }) {
  const { camera } = useThree();
  const st = useRef({ p: 0, last: -1 });
  const P = useMemo(
    () => ({
      a: new THREE.Vector3(),
      b: new THREE.Vector3(),
      la: new THREE.Vector3(),
      lb: new THREE.Vector3(),
      look: new THREE.Vector3()
    }),
    []
  );

  useFrame(({ clock }, dt) => {
    const target = sectionProgress(sectionRef.current);
    st.current.p += (target - st.current.p) * Math.min(1, dt * 3.2);
    const n = STOP_VIEWS.length - 1;
    const s = clamp(st.current.p * 1.08 - 0.02, 0, 1) * n;
    const i = Math.min(n - 1, Math.floor(s));
    const f = s - i;
    const k = smooth(0.22, 0.78, f);
    P.a.fromArray(STOP_VIEWS[i].pos);
    P.b.fromArray(STOP_VIEWS[i + 1].pos);
    P.la.fromArray(STOP_VIEWS[i].look);
    P.lb.fromArray(STOP_VIEWS[i + 1].look);
    camera.position.lerpVectors(P.a, P.b, k);
    camera.position.y += Math.sin(k * Math.PI) * 14;
    const drift = clock.elapsedTime * 0.12;
    camera.position.x += Math.sin(drift) * 1.2;
    camera.position.z += Math.cos(drift * 0.8) * 1.2;
    P.look.lerpVectors(P.la, P.lb, k);
    camera.lookAt(P.look);
    const stop = Math.round(s);
    if (stop !== st.current.last) {
      st.current.last = stop;
      onStop?.(stop);
    }
  });
  return null;
}

export default function CampusScene({ sectionRef, active, onStop, onPick }) {
  const tileSet = useMemo(
    () => Object.fromEntries(Object.keys(TILE_SPECS).map((k) => [k, createTile(k)])),
    []
  );
  useEffect(() => () => Object.values(tileSet).forEach((t) => t.dispose()), [tileSet]);
  const shadowSize = useMemo(() => (isConstrainedGPU() ? [1024, 1024] : [2048, 2048]), []);

  return (
    <>
      <Environment files={HDRI.sky} background environmentIntensity={0.85} backgroundIntensity={1} />
      <fog attach="fog" args={['#c7d1d9', 180, 760]} />
      <hemisphereLight args={['#dfe8f2', '#6d6247', 0.35]} />
      <directionalLight
        position={[110, 120, 70]}
        intensity={3.1}
        color="#fff1dc"
        castShadow
        shadow-mapSize={shadowSize}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-140}
        shadow-camera-right={140}
        shadow-camera-top={140}
        shadow-camera-bottom={-140}
        shadow-camera-far={420}
      />
      <Ground />
      <Hills />
      <Trees />
      {BUILDINGS.map((b, i) => (
        <Building key={i} {...b} baseTile={tileSet[b.t]} />
      ))}
      <Stadium />
      <HospitalSign />
      <Tents />
      <MiniGate />
      <Life />
      {PINS.map((p, i) => (
        <Html key={p.label} position={p.pos} wrapperClass="pin3d" zIndexRange={[20, 0]}>
          <button
            type="button"
            className={active === p.stop && (i > 0 || active === 0) ? 'on' : ''}
            onClick={() => onPick?.(p.stop)}
          >
            <i>{i + 1}</i>
            {p.label}
          </button>
        </Html>
      ))}
      <Director sectionRef={sectionRef} onStop={onStop} />
      <ThrottledShadows every={3} />
      <Grade bloom={0.35} threshold={0.92} vignette={0.5}>
        <TiltShift2 blur={0.08} />
      </Grade>
    </>
  );
}
