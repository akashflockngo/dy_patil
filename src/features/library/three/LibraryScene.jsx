import { useEffect, useMemo, useRef, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Detailed, Environment, useGLTF, useTexture } from '@react-three/drei';
import {
  Grade,
  HDRI,
  MODEL,
  usePBR,
  canvasTexture,
  drawCrest,
  useDotTexture,
  isConstrainedGPU,
  preloadAssets,
  ThrottledShadows
} from '../../../three/shared/common.jsx';

export const PRELOAD_URLS = preloadAssets({
  hdri: [HDRI.hall],
  pbr: ['wood_floor', 'white_rough_plaster', 'wood_table'],
  textures: ['/3d/textures/leather_red_02/nor_gl.jpg'],
  models: ['wooden_bookshelf_worn', 'desk_lamp_arm_01', 'modern_ceiling_lamp_01']
});
import { sectionProgress } from '../../../hooks/useScrollProgress.js';
import { rng, smooth, clamp } from '../../../utils/math.js';

const HALL = { x: 6.2, z0: 7, z1: -25, h: 7.4, gallery: 2.45 };
const SHELF_W = 1.374;
const TABLES = [0.5, -5, -10.5, -16].flatMap((z) => [
  [-2.45, z],
  [2.45, z]
]);
const HERO_TABLE = [2.45, -10.5];

function Room() {
  const floor = usePBR('wood_floor', [6, 16]);
  const plaster = usePBR('white_rough_plaster', [6, 3]);
  const plaster2 = usePBR('white_rough_plaster', [8, 20]);
  const L = HALL.z0 - HALL.z1;
  const zc = (HALL.z0 + HALL.z1) / 2;

  const win = useMemo(
    () =>
      canvasTexture(256, 512, (x, w, h) => {
        const g = x.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#fff8ea');
        g.addColorStop(1, '#ffe2b5');
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#3a2d22';
        for (let i = 1; i < 3; i++) x.fillRect((i * w) / 3 - 3, 0, 6, h);
        for (let j = 1; j < 5; j++) x.fillRect(0, (j * h) / 5 - 3, w, 6);
      }),
    []
  );
  useEffect(() => () => win.dispose(), [win]);

  const windows = [];
  for (let z = 4.5; z > HALL.z1 + 2; z -= 3.6) windows.push(z);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, zc]} receiveShadow>
        <planeGeometry args={[HALL.x * 2, L]} />
        <meshStandardMaterial {...floor} roughness={0.55} envMapIntensity={0.6} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.006, zc]} receiveShadow>
        <planeGeometry args={[1.5, L - 2]} />
        <meshStandardMaterial color="#6e1f27" roughness={0.95} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, zc]}>
        <planeGeometry args={[1.66, L - 1.8]} />
        <meshStandardMaterial color="#b99456" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, HALL.h, zc]}>
        <planeGeometry args={[HALL.x * 2, L]} />
        <meshStandardMaterial {...plaster2} color="#efe7da" />
      </mesh>
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} position={[0, HALL.h - 0.25, HALL.z0 - 1 - i * 3]} castShadow>
          <boxGeometry args={[HALL.x * 2, 0.5, 0.36]} />
          <meshStandardMaterial color="#5b3f2b" roughness={0.6} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * HALL.x, HALL.h / 2, zc]} rotation-y={(-s * Math.PI) / 2} receiveShadow>
          <planeGeometry args={[L, HALL.h]} />
          <meshStandardMaterial {...plaster} color="#e9dfcf" />
        </mesh>
      ))}
      {windows.map((z) => (
        <group key={z} position={[-HALL.x + 0.02, 5.75, z]} rotation-y={Math.PI / 2}>
          <mesh>
            <planeGeometry args={[1.5, 2.6]} />
            <meshBasicMaterial map={win} toneMapped={false} color="#fff3df" />
          </mesh>
          <mesh position-z={0.04}>
            <boxGeometry args={[1.7, 0.12, 0.1]} />
            <meshStandardMaterial color="#4a3426" />
          </mesh>
        </group>
      ))}
      {windows.map((z) => (
        <group key={`r${z}`} position={[HALL.x - 0.02, 5.75, z]} rotation-y={-Math.PI / 2}>
          <mesh>
            <planeGeometry args={[1.5, 2.6]} />
            <meshBasicMaterial map={win} toneMapped={false} color="#c9b59a" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, HALL.h / 2, HALL.z1]} receiveShadow>
        <planeGeometry args={[HALL.x * 2, HALL.h]} />
        <meshStandardMaterial {...plaster} color="#e6dccb" />
      </mesh>
      <group position={[0, 3.9, HALL.z1 + 0.03]}>
        <mesh>
          <planeGeometry args={[3, 5]} />
          <meshBasicMaterial map={win} toneMapped={false} color="#fff6e6" />
        </mesh>
        <mesh position-y={2.5}>
          <circleGeometry args={[1.5, 48, 0, Math.PI]} />
          <meshBasicMaterial color="#fff4e0" toneMapped={false} />
        </mesh>
        <mesh position-z={0.02}>
          <boxGeometry args={[3.3, 0.16, 0.08]} />
          <meshStandardMaterial color="#3e2c20" />
        </mesh>
      </group>
      {[-1, 1].map((s) => (
        <group key={`g${s}`}>
          <mesh position={[s * (HALL.x - 1.05), HALL.gallery - 0.08, zc]} castShadow receiveShadow>
            <boxGeometry args={[1.5, 0.16, L]} />
            <meshStandardMaterial color="#5a3d29" roughness={0.6} />
          </mesh>
          <mesh position={[s * (HALL.x - 1.78), HALL.gallery + 0.95, zc]}>
            <boxGeometry args={[0.06, 0.06, L]} />
            <meshStandardMaterial color="#b08d4f" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[s * (HALL.x - 1.78), HALL.gallery + 0.5, zc]}>
            <boxGeometry args={[0.025, 0.025, L]} />
            <meshStandardMaterial color="#2b2520" metalness={0.6} roughness={0.4} />
          </mesh>
          <Balusters x={s * (HALL.x - 1.78)} />
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} position={[s * (HALL.x - 1.75), HALL.gallery / 2, HALL.z0 - 1 - i * 3.75]} castShadow>
              <cylinderGeometry args={[0.09, 0.11, HALL.gallery, 12]} />
              <meshStandardMaterial color="#3b2a1f" roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Balusters({ x }) {
  const ref = useRef();
  const n = 140;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      m.makeTranslation(x, HALL.gallery + 0.47, HALL.z0 - 0.5 - i * 0.22);
      ref.current.setMatrixAt(i, m);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, [x]);
  return (
    <instancedMesh ref={ref} args={[null, null, n]}>
      <cylinderGeometry args={[0.012, 0.012, 0.94, 6]} />
      <meshStandardMaterial color="#2b2520" metalness={0.6} roughness={0.4} />
    </instancedMesh>
  );
}

function useShelfLayout() {
  return useMemo(() => {
    const out = [];
    const count = Math.floor((HALL.z0 - 0.6 - (HALL.z1 + 0.6)) / SHELF_W);
    for (let tier = 0; tier < 2; tier++) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < count; i++) {
          const z = HALL.z0 - 0.6 - SHELF_W / 2 - i * SHELF_W;
          out.push({ x: s * (HALL.x - 0.31), y: tier ? HALL.gallery : 0, z, ry: s < 0 ? Math.PI / 2 : -Math.PI / 2 });
        }
      }
    }
    return out;
  }, []);
}

function Shelves() {
  const { scene } = useGLTF(MODEL('wooden_bookshelf_worn'));
  const layout = useShelfLayout();
  const shelfMesh = useMemo(() => {
    let m;
    scene.traverse((o) => {
      if (o.isMesh && !m) m = o;
    });
    return m;
  }, [scene]);

  const boards = useMemo(() => {
    const rc = new THREE.Raycaster(new THREE.Vector3(0.15, 3, 0.05), new THREE.Vector3(0, -1, 0));
    const tmp = new THREE.Mesh(shelfMesh.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const hits = rc
      .intersectObject(tmp)
      .filter((h) => h.face && h.face.normal.y > 0.5)
      .map((h) => h.point.y)
      .sort((a, b) => a - b);
    const ys = [];
    hits.forEach((y) => {
      if (y < 1.95 && (!ys.length || y - ys[ys.length - 1] > 0.2)) ys.push(y);
    });
    return ys.length >= 3 ? ys : [0.08, 0.47, 0.86, 1.25, 1.64];
  }, [shelfMesh]);

  // Shelf books are low-poly boxes with procedural spines (≈12 tris each, ~10k books).
  // The scanned book set is ~3.4k tris per book, far too heavy at this count.
  const placement = useMemo(() => {
    const r = rng(42);
    const per = SPINE_STYLES.map(() => []);
    const cover = ['#7a1f27', '#2b3a55', '#1f4a3a', '#5a3b22', '#6b5a2e', '#8b2e2e', '#2c2c2c', '#41506b', '#7b6a4f', '#3c2a44'];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const pos = new THREE.Vector3();
    const size = new THREE.Vector3();
    const local = new THREE.Matrix4();
    const shelfM = new THREE.Matrix4();
    const one = new THREE.Vector3(1, 1, 1);

    layout.forEach((sh) => {
      shelfM.compose(new THREE.Vector3(sh.x, sh.y, sh.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, sh.ry, 0)), one);
      boards.forEach((by, bi) => {
        const next = boards[bi + 1] ?? 2.0;
        const maxH = Math.min(0.32, next - by - 0.04);
        let x = -0.62 + r() * 0.04;
        const set = Math.floor(r() * cover.length);
        const setH = maxH * (0.72 + r() * 0.22);
        while (x < 0.6) {
          if (r() < 0.05) {
            x += 0.06 + r() * 0.12;
            continue;
          }
          const inSet = r() < 0.6;
          const w = inSet ? 0.03 + r() * 0.012 : 0.018 + r() * 0.04;
          const h = Math.min(maxH, inSet ? setH : maxH * (0.62 + r() * 0.36));
          const d = 0.15 + r() * 0.06;
          const lean = r() < 0.03 ? 0.16 : 0;
          e.set(0, (r() - 0.5) * 0.04, lean);
          q.setFromEuler(e);
          pos.set(x, by + 0.004, 0.27 - r() * 0.025);
          local.compose(pos, q, size.set(w, h, d));
          m.multiplyMatrices(shelfM, local);
          const c = new THREE.Color(inSet ? cover[set] : cover[Math.floor(r() * cover.length)]).offsetHSL(0, (r() - 0.5) * 0.1, (r() - 0.5) * 0.08);
          per[Math.floor(r() * SPINE_STYLES.length)].push({ m: m.clone(), c });
          x += w + 0.002 + lean * 0.1;
        }
      });
    });
    return per;
  }, [layout, boards]);

  const shelfRef = useRef();
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    layout.forEach((sh, i) => {
      q.setFromEuler(new THREE.Euler(0, sh.ry, 0));
      m.compose(new THREE.Vector3(sh.x, sh.y, sh.z), q, new THREE.Vector3(1, 1, 1));
      shelfRef.current.setMatrixAt(i, m);
    });
    shelfRef.current.instanceMatrix.needsUpdate = true;
  }, [layout]);

  return (
    <group>
      <instancedMesh ref={shelfRef} args={[shelfMesh.geometry, shelfMesh.material, layout.length]} castShadow receiveShadow />
      {SPINE_STYLES.map((style, i) => (
        <BookInstances key={style} style={style} items={placement[i]} />
      ))}
    </group>
  );
}

const SPINE_STYLES = ['bands', 'title', 'plain'];
const BOOK_GEO = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, -0.5); // origin: bottom-left of the spine

/** greyscale spine artwork, tinted per instance by instanceColor */
function spineTexture(style) {
  return canvasTexture(64, 256, (x, w, h) => {
    x.fillStyle = '#d8d8d8';
    x.fillRect(0, 0, w, h);
    const id = x.getImageData(0, 0, w, h);
    for (let i = 0; i < id.data.length; i += 4) {
      const n = (Math.random() - 0.5) * 26;
      id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n;
    }
    x.putImageData(id, 0, 0);
    const shade = x.createLinearGradient(0, 0, w, 0);
    shade.addColorStop(0, 'rgba(0,0,0,.35)'); shade.addColorStop(0.3, 'rgba(0,0,0,0)'); shade.addColorStop(0.7, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,.4)');
    x.fillStyle = shade; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff3cf';
    if (style === 'bands') {
      [0.08, 0.14, 0.82, 0.88].forEach((t) => x.fillRect(0, t * h, w, 5));
      x.fillRect(w * 0.25, h * 0.3, w * 0.5, 4); x.fillRect(w * 0.3, h * 0.36, w * 0.4, 3);
    } else if (style === 'title') {
      x.fillStyle = 'rgba(20,20,20,.55)'; x.fillRect(0, h * 0.18, w, h * 0.2);
      x.fillStyle = '#fff3cf'; x.fillRect(w * 0.22, h * 0.24, w * 0.56, 4); x.fillRect(w * 0.3, h * 0.3, w * 0.4, 3);
      x.fillRect(0, h * 0.9, w, 3);
    } else {
      x.fillStyle = 'rgba(255,243,207,.8)'; x.fillRect(w * 0.3, h * 0.12, w * 0.4, 3); x.fillRect(w * 0.35, h * 0.8, w * 0.3, 3);
    }
  });
}

function BookInstances({ style, items }) {
  const ref = useRef();
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: spineTexture(style), roughness: 0.72 }), [style]);
  useEffect(() => () => { mat.map?.dispose(); mat.dispose(); }, [mat]);

  useLayoutEffect(() => {
    if (!items.length) return;
    items.forEach((it, i) => {
      ref.current.setMatrixAt(i, it.m);
      ref.current.setColorAt(i, it.c);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [items]);

  if (!items.length) return null;
  return <instancedMesh ref={ref} args={[BOOK_GEO, mat, items.length]} castShadow={false} receiveShadow />;
}

function Chair({ x, z, ry }) {
  return (
    <group position={[x, 0, z]} rotation-y={ry}>
      <mesh position-y={0.46} castShadow>
        <boxGeometry args={[0.44, 0.05, 0.44]} />
        <meshStandardMaterial color="#4a3020" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.78, -0.2]} castShadow>
        <boxGeometry args={[0.44, 0.6, 0.04]} />
        <meshStandardMaterial color="#4a3020" roughness={0.6} />
      </mesh>
      {[
        [-0.19, -0.19],
        [0.19, -0.19],
        [-0.19, 0.19],
        [0.19, 0.19]
      ].map(([a, b], k) => (
        <mesh key={k} position={[a, 0.23, b]}>
          <boxGeometry args={[0.04, 0.46, 0.04]} />
          <meshStandardMaterial color="#3a2618" />
        </mesh>
      ))}
    </group>
  );
}

/**
 * The desk lamp is a scanned model of about 22,600 triangles: eight of them were a third of the
 * library's triangles while each is a few centimetres on screen, and the scene scrolled at 36 fps.
 * Up close the model is drawn; from LAMP_DETAIL metres away, a lamp of a few primitives in the model's
 * own finish, which looks the same at that size.
 */
const LAMP_DETAIL = 7;
function SimpleLamp({ material }) {
  return (
    <group>
      <mesh material={material} position-y={0.012}>
        <cylinderGeometry args={[0.085, 0.095, 0.024, 16]} />
      </mesh>
      <mesh material={material} position={[0, 0.2, 0.04]} rotation-x={-0.2}>
        <cylinderGeometry args={[0.009, 0.009, 0.38, 6]} />
      </mesh>
      <mesh material={material} position={[0, 0.38, 0.14]} rotation-x={1.1}>
        <cylinderGeometry args={[0.008, 0.008, 0.24, 6]} />
      </mesh>
      <mesh material={material} position={[0, 0.4, 0.26]} rotation-x={0.5}>
        <coneGeometry args={[0.075, 0.13, 16, 1, true]} />
      </mesh>
    </group>
  );
}

function Tables() {
  const wood = usePBR('wood_table', [2, 1]);
  const lamp = useGLTF(MODEL('desk_lamp_arm_01'));
  const clonedLamps = useMemo(() => TABLES.map(() => lamp.scene.clone(true)), [lamp.scene]);
  const lampFinish = useMemo(() => {
    let m = null;
    lamp.scene.traverse((o) => {
      if (!m && o.isMesh) m = Array.isArray(o.material) ? o.material[0] : o.material;
    });
    return m;
  }, [lamp.scene]);

  return TABLES.map(([x, z], i) => (
    <group key={i} position={[x, 0, z]}>
      <mesh position-y={0.76} castShadow receiveShadow>
        <boxGeometry args={[1.15, 0.05, 3.4]} />
        <meshStandardMaterial {...wood} roughness={0.45} />
      </mesh>
      <mesh position-y={0.68} castShadow>
        <boxGeometry args={[1.0, 0.12, 3.2]} />
        <meshStandardMaterial color="#3d2a1d" roughness={0.6} />
      </mesh>
      {[
        [-0.48, -1.55],
        [0.48, -1.55],
        [-0.48, 1.55],
        [0.48, 1.55]
      ].map(([a, b], k) => (
        <mesh key={k} position={[a, 0.34, b]} castShadow>
          <boxGeometry args={[0.07, 0.68, 0.07]} />
          <meshStandardMaterial color="#3d2a1d" />
        </mesh>
      ))}
      {[-1.05, 0, 1.05].flatMap((cz) =>
        [-1, 1].map((s) => <Chair key={`${cz}${s}`} x={s * 0.82} z={cz} ry={s < 0 ? Math.PI / 2 : -Math.PI / 2} />)
      )}
      <Detailed distances={[0, LAMP_DETAIL]} position={[0.25, 0.785, -0.6]} rotation-y={Math.PI} scale={0.85}>
        <primitive object={clonedLamps[i]} />
        <SimpleLamp material={lampFinish} />
      </Detailed>
      {i === 5 && <pointLight position={[0.15, 1.45, -0.75]} intensity={1.8} distance={5} decay={2} color="#ffd59a" />}
    </group>
  ));
}

function CeilingLamps() {
  const { scene } = useGLTF(MODEL('modern_ceiling_lamp_01'));
  const spots = useMemo(() => {
    const arr = [];
    for (let z = 3; z > HALL.z1 + 2; z -= 6) arr.push(z);
    return arr;
  }, []);
  const cloned = useMemo(() => spots.map(() => scene.clone(true)), [scene, spots]);

  return (
    <>
      {spots.map((z, i) => (
        <group key={z} position={[0, 0, z]}>
          <mesh position={[0, HALL.h - 0.9, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 1.6, 4]} />
            <meshStandardMaterial color="#222" />
          </mesh>
          <primitive object={cloned[i]} position={[0, HALL.h - 2.25, 0]} scale={2.4} rotation-x={Math.PI} />
        </group>
      ))}
      <LampLights spots={spots} />
    </>
  );
}

/**
 * The warm pool of light under each ceiling lamp. Every light is paid for on every pixel of every
 * frame, and a lamp's light reaches 9 m while the fog closes in from 14 m, so the far lamps cost as much
 * as the near ones but are never seen. Three lights instead, always at the three lamps nearest the
 * camera: the same pools wherever the visitor looks, at a fraction of the cost (the scroll ran at
 * 28-35 ms a frame here). The number of lights never changes, so no shader is rebuilt mid-scroll.
 */
const LAMP_POOL = 3;
function LampLights({ spots }) {
  const lights = useRef([]);
  const camera = useThree((s) => s.camera);
  useFrame(() => {
    const nearest = spots
      .map((z) => [z, Math.abs(z - camera.position.z)])
      .sort((a, b) => a[1] - b[1])
      .slice(0, LAMP_POOL);
    nearest.forEach(([z], i) => lights.current[i]?.position.set(0, HALL.h - 2.0, z));
  });
  return Array.from({ length: LAMP_POOL }, (_, i) => (
    <pointLight
      key={i}
      ref={(l) => (lights.current[i] = l)}
      position={[0, HALL.h - 2.0, spots[i] ?? 0]}
      intensity={4}
      distance={9}
      decay={2}
      color="#ffcf8f"
    />
  ));
}

function pageTexture(side) {
  return canvasTexture(512, 720, (x, w, h) => {
    const g = x.createLinearGradient(side === 'L' ? w : 0, 0, side === 'L' ? 0 : w, 0);
    g.addColorStop(0, '#d9cdb5');
    g.addColorStop(0.08, '#f4ecdc');
    g.addColorStop(1, '#efe5d1');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#3b2f25';
    x.textAlign = 'center';
    if (side === 'R') {
      drawCrest(x, w / 2, 170, 2.1);
      x.font = 'italic 600 46px "Source Serif 4", Georgia';
      x.fillText('Knowledge', w / 2, 330);
      x.fillText('is Supreme', w / 2, 384);
      x.fillStyle = '#a22d35';
      x.fillRect(w / 2 - 40, 418, 80, 2);
      x.fillStyle = '#5b4c3e';
      x.font = '500 21px "Public Sans", sans-serif';
      [
        'Books, journals, magazines, reports,',
        'CDs, DVDs and audio-visual media —',
        'searchable on smart e-terminals,',
        'issued and returned automatically.'
      ].forEach((l, i) => x.fillText(l, w / 2, 470 + i * 34));
      x.font = '600 16px "Public Sans", sans-serif';
      x.fillStyle = '#a22d35';
      x.fillText('D Y PATIL UNIVERSITY, CENTRAL LIBRARY', w / 2, 660);
    } else {
      x.textAlign = 'left';
      x.font = '600 15px "Public Sans", sans-serif';
      x.fillStyle = '#a22d35';
      x.fillText('CHAPTER III', 60, 90);
      x.fillStyle = '#2c241d';
      x.font = '600 40px "Source Serif 4", Georgia';
      x.fillText('The Library', 60, 140);
      x.fillStyle = '#6a5a4a';
      x.font = '400 19px Georgia, serif';
      const words =
        'Every student arrives with questions. Here, between the stacks and the reading tables, they learn to ask better ones. Quiet rooms for focus, e-resources available on and off campus, and librarians who know where every answer hides.'.split(
          ' '
        );
      let line = '';
      let y = 200;
      words.forEach((wd) => {
        const t = `${line + wd} `;
        if (x.measureText(t).width > w - 120) {
          x.fillText(line, 60, y);
          line = `${wd} `;
          y += 32;
        } else line = t;
      });
      x.fillText(line, 60, y);
      x.globalAlpha = 0.25;
      for (let i = 0; i < 9; i++) {
        x.fillRect(60, 470 + i * 24, (w - 120) * (0.6 + ((i * 37) % 40) / 100), 8);
      }
      x.globalAlpha = 1;
    }
  });
}

function HeroBook({ prog }) {
  const g = useRef();
  const inner = useRef();
  const cover = useRef();
  const pages = useRef([]);
  const { camera } = useThree();
  const leatherN = useTexture('/3d/textures/leather_red_02/nor_gl.jpg');
  const tex = useMemo(
    () => ({
      cover: canvasTexture(512, 720, (x, w, h) => {
        x.fillStyle = '#7d1c25';
        x.fillRect(0, 0, w, h);
        x.strokeStyle = '#c9a45c';
        x.lineWidth = 6;
        x.strokeRect(34, 34, w - 68, h - 68);
        x.lineWidth = 2;
        x.strokeRect(50, 50, w - 100, h - 100);
        drawCrest(x, w / 2, 260, 2.4);
        x.fillStyle = '#d9b46a';
        x.textAlign = 'center';
        x.font = '600 34px Cinzel, Georgia';
        x.fillText('D Y PATIL', w / 2, 440);
        x.font = '600 22px Cinzel, Georgia';
        x.fillText('UNIVERSITY, PUNE', w / 2, 480);
        x.font = 'italic 24px "Source Serif 4", Georgia';
        x.fillText('Knowledge is Supreme', w / 2, 590);
      }),
      L: pageTexture('L'),
      R: pageTexture('R')
    }),
    []
  );
  useEffect(() => () => {
    tex.cover.dispose();
    tex.L.dispose();
    tex.R.dispose();
  }, [tex]);

  const W = 0.19;
  const H = 0.26;
  const T = 0.04;
  const start = useMemo(
    () => ({
      pos: new THREE.Vector3(HERO_TABLE[0] - 0.1, 0.785 + T / 2 + 0.001, HERO_TABLE[1] + 0.35),
      q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.5))
    }),
    []
  );
  const tmp = useMemo(
    () => ({
      q: new THREE.Quaternion(),
      m: new THREE.Matrix4(),
      p: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0)
    }),
    []
  );

  useFrame(() => {
    const p = prog.current;
    const lift = smooth(0.6, 0.8, p);
    const open = smooth(0.76, 0.88, p);
    camera.getWorldDirection(tmp.dir);
    tmp.p.copy(camera.position).addScaledVector(tmp.dir, 0.62).add(new THREE.Vector3(0, -0.02, 0));
    g.current.position.lerpVectors(start.pos, tmp.p, lift);
    g.current.position.y += Math.sin(lift * Math.PI) * 0.18;
    tmp.m.lookAt(camera.position, tmp.p, tmp.up);
    tmp.q.setFromRotationMatrix(tmp.m);
    g.current.quaternion.slerpQuaternions(start.q, tmp.q, lift);
    inner.current.position.x = (-W / 2) * (1 - open);
    cover.current.rotation.y = -open * Math.PI * 0.985;
    pages.current.forEach((pg, i) => {
      if (pg) pg.rotation.y = -smooth(0.86 + i * 0.03, 0.95 + i * 0.03, p) * Math.PI * (0.97 - i * 0.01);
    });
  });

  const paper = '#efe6d3';
  return (
    <group ref={g}>
      <group ref={inner}>
        <mesh position={[W / 2, 0, -T / 2 + 0.002]} castShadow>
          <boxGeometry args={[W, H, 0.004]} />
          <meshStandardMaterial color="#7d1c25" normalMap={leatherN} roughness={0.55} />
        </mesh>
        <mesh position={[W / 2 - 0.002, 0, -T / 4]}>
          <boxGeometry args={[W - 0.008, H - 0.008, T / 2 - 0.004]} />
          <meshStandardMaterial color={paper} roughness={0.9} />
        </mesh>
        <mesh position={[W / 2 - 0.002, 0, -0.0005]}>
          <planeGeometry args={[W - 0.01, H - 0.01]} />
          <meshStandardMaterial map={tex.R} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0, 0]} rotation-y={Math.PI / 2}>
          <cylinderGeometry args={[T / 2, T / 2, H, 16, 1, true, 0, Math.PI]} />
          <meshStandardMaterial color="#6e1820" normalMap={leatherN} roughness={0.55} side={THREE.DoubleSide} />
        </mesh>
        <group ref={cover}>
          <mesh position={[W / 2 - 0.002, 0, T / 4]}>
            <boxGeometry args={[W - 0.008, H - 0.008, T / 2 - 0.004]} />
            <meshStandardMaterial color={paper} roughness={0.9} />
          </mesh>
          <mesh position={[W / 2 - 0.002, 0, 0.0005]} rotation-y={Math.PI}>
            <planeGeometry args={[W - 0.01, H - 0.01]} />
            <meshStandardMaterial map={tex.L} roughness={0.85} />
          </mesh>
          <mesh position={[W / 2, 0, T / 2 - 0.002]} castShadow>
            <boxGeometry args={[W, H, 0.004]} />
            <meshStandardMaterial color="#7d1c25" normalMap={leatherN} roughness={0.55} />
          </mesh>
          <mesh position={[W / 2, 0, T / 2 + 0.0001]}>
            <planeGeometry args={[W, H]} />
            <meshStandardMaterial map={tex.cover} normalMap={leatherN} roughness={0.5} metalness={0.05} />
          </mesh>
        </group>
        {[0, 1, 2].map((i) => (
          <group key={i} ref={(el) => (pages.current[i] = el)} position-z={0.001 + i * 0.0004}>
            <mesh position={[W / 2 - 0.004, 0, 0]}>
              <planeGeometry args={[W - 0.012, H - 0.012]} />
              <meshStandardMaterial color={paper} roughness={0.9} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function Shafts() {
  const tex = useMemo(
    () =>
      canvasTexture(64, 256, (x, w, h) => {
        const g = x.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(255,236,200,0.9)');
        g.addColorStop(1, 'rgba(255,236,200,0)');
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
        const g2 = x.createLinearGradient(0, 0, w, 0);
        g2.addColorStop(0, 'rgba(0,0,0,1)');
        g2.addColorStop(0.5, 'rgba(0,0,0,0)');
        g2.addColorStop(1, 'rgba(0,0,0,1)');
        x.globalCompositeOperation = 'destination-out';
        x.fillStyle = g2;
        x.fillRect(0, 0, w, h);
      }),
    []
  );
  useEffect(() => () => tex.dispose(), [tex]);
  const zs = [];
  for (let z = 4.5; z > HALL.z1 + 2; z -= 3.6) zs.push(z);
  return zs.map((z, i) => (
    <mesh key={z} position={[-HALL.x + 2.9, 3.6, z - 0.3]} rotation={[0, 0, 0.62]}>
      <planeGeometry args={[1.5, 7.2]} />
      <meshBasicMaterial
        map={tex}
        transparent
        opacity={0.11 + (i % 2) * 0.04}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  ));
}

function Dust() {
  const ref = useRef();
  const dot = useDotTexture();
  const geo = useMemo(() => {
    const n = 900;
    const a = new Float32Array(n * 3);
    const r = rng(3);
    for (let i = 0; i < n; i++) {
      a[i * 3] = (r() - 0.5) * 10;
      a[i * 3 + 1] = r() * 6;
      a[i * 3 + 2] = HALL.z0 - r() * (HALL.z0 - HALL.z1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(({ clock }) => {
    ref.current.position.y = Math.sin(clock.elapsedTime * 0.1) * 0.2;
    ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.05) * 0.02;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial
        map={dot}
        size={0.03}
        sizeAttenuation
        transparent
        opacity={0.55}
        color="#ffe7c2"
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

const KEYS = [
  { t: 0.0, pos: [0, 1.7, 6.4], look: [0, 2.2, -20] },
  { t: 0.22, pos: [0, 1.66, 1.5], look: [-1.5, 2.6, -14] },
  { t: 0.42, pos: [0.15, 1.64, -4.5], look: [1.6, 1.8, -14] },
  { t: 0.62, pos: [0.9, 1.5, -8.6], look: [2.3, 0.9, -10.6] },
  { t: 1.0, pos: [1.05, 1.42, -9.0], look: [2.0, 1.05, -10.4] }
];

function Director({ sectionRef, prog }) {
  const { camera } = useThree();
  const v = useMemo(
    () => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), l: new THREE.Vector3(), l2: new THREE.Vector3() }),
    []
  );
  useFrame(({ clock }, dt) => {
    const target = sectionProgress(sectionRef.current);
    prog.current += (target - prog.current) * Math.min(1, dt * 3);
    const p = prog.current;
    let i = 0;
    while (i < KEYS.length - 2 && p > KEYS[i + 1].t) i++;
    const A = KEYS[i];
    const B = KEYS[i + 1];
    const k = smooth(0, 1, clamp((p - A.t) / (B.t - A.t)));
    camera.position.lerpVectors(v.a.fromArray(A.pos), v.b.fromArray(B.pos), k);
    const walking = 1 - smooth(0.55, 0.65, p);
    camera.position.y += Math.sin(p * 90) * 0.012 * walking;
    v.l.fromArray(A.look).lerp(v.l2.fromArray(B.look), k);
    v.l.x += Math.sin(clock.elapsedTime * 0.3) * 0.04;
    camera.lookAt(v.l);
  });
  return null;
}

export default function LibraryScene({ sectionRef }) {
  const prog = useRef(0);
  const shadowSize = useMemo(() => (isConstrainedGPU() ? [1024, 1024] : [2048, 2048]), []);
  return (
    <>
      <color attach="background" args={['#1a130e']} />
      <fog attach="fog" args={['#3a2a1d', 14, 40]} />
      <Environment files={HDRI.hall} environmentIntensity={0.35} />
      <ambientLight intensity={0.12} color="#ffe2b8" />
      <directionalLight
        position={[-14, 15, -4]}
        target-position={[2, 0, -8]}
        intensity={4.2}
        color="#ffdcab"
        castShadow
        shadow-mapSize={shadowSize}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-camera-far={60}
      />
      <pointLight position={[0, 4, HALL.z1 + 2]} intensity={12} distance={16} color="#ffe6c4" />
      <Room />
      <Shelves />
      <Tables />
      <CeilingLamps />
      <HeroBook prog={prog} />
      <Shafts />
      <Dust />
      <Director sectionRef={sectionRef} prog={prog} />
      <ThrottledShadows every={3} />
      <Grade bloom={0.75} threshold={0.82} vignette={0.62} noise={0.04} />
    </>
  );
}
