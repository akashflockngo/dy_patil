import '../../../three/trackLoading.js'; // before this module's downloads start
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, useGLTF, useTexture, Text } from '@react-three/drei';
import {
  HDRI,
  MODEL,
  usePBR,
  Grade,
  useDotTexture,
  canvasTexture,
  drawCrest,
  isConstrainedGPU,
  preloadAssets
} from '../../../three/shared/common.jsx';
import { ENTER_AT, heroPhases } from '../heroTimeline.js';
import { walkAt, walkCamera } from '../interiorWalk.js';
import InteriorWalk, { INTERIOR_ORIGIN } from './InteriorWalk.jsx';
import { smooth, lerp, clamp } from '../../../utils/math.js';

const GATE_H = 6.0;
const PILLAR_X = 3.92;
const PILLAR_W = 1.7;
const BACK_Z = -46;
const BACK_H = 48;
const BACK_Y = 1.9 - 0.3 * 48 + 48 / 2;

function IronGate({ doors }) {
  const { scene } = useGLTF(MODEL('large_iron_gate'));
  const rig = useMemo(() => {
    const root = scene.clone(true);
    const holder = new THREE.Group();
    holder.add(root);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const c = box.getCenter(new THREE.Vector3());
    root.position.set(-c.x, -box.min.y, -c.z);
    holder.updateMatrixWorld(true);

    const leaves = ['large_iron_gate_left_door', 'large_iron_gate_right_door']
      .map((n) => root.getObjectByName(n))
      .filter(Boolean)
      .map((o) => ({ o, b: new THREE.Box3().setFromObject(o) }))
      .sort((a, b) => a.b.getCenter(new THREE.Vector3()).x - b.b.getCenter(new THREE.Vector3()).x);

    const pivots = leaves.map(({ o, b }, i) => {
      const p = new THREE.Group();
      p.position.set(i === 0 ? b.min.x : b.max.x, 0, (b.min.z + b.max.z) / 2);
      holder.add(p);
      p.updateMatrixWorld(true);
      p.attach(o);
      return p;
    });

    const bolt = root.getObjectByName('large_iron_gate_bolt');
    if (bolt && pivots.length === 2) {
      const bx = new THREE.Box3().setFromObject(bolt).getCenter(new THREE.Vector3()).x;
      pivots[bx < 0 ? 0 : 1].attach(bolt);
    }

    holder.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        m.material = m.material.clone();
        m.material.envMapIntensity = 1.2;
        m.material.color = new THREE.Color('#3a3a3d');
      }
    });

    const s = GATE_H / box.getSize(new THREE.Vector3()).y;
    holder.scale.setScalar(s);
    return { holder, pivots, width: box.getSize(new THREE.Vector3()).x * s };
  }, [scene]);

  doors.current = rig.pivots;
  return <primitive object={rig.holder} />;
}

function Architecture() {
  const stone = usePBR('large_sandstone_blocks_01', [1, 4]);
  const stoneWide = usePBR('large_sandstone_blocks_01', [6, 1.4]);
  const plaster = usePBR('white_rough_plaster', [8, 1]);
  const granite = usePBR('granite_tile', [1, 1]);
  const crest = useMemo(() => canvasTexture(256, 256, (x, w, h) => drawCrest(x, w / 2, h / 2 + 4, 3.1)), []);
  const lanternGlass = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb45a', emissiveIntensity: 3.2, roughness: 0.3 }),
    []
  );
  useEffect(() => () => {
    crest.dispose();
    lanternGlass.dispose();
  }, [crest, lanternGlass]);
  const sides = [-1, 1];

  return (
    <group>
      {sides.map((s) => (
        <group key={s} position={[s * PILLAR_X, 0, 0]}>
          <mesh castShadow receiveShadow position={[0, 4.3, 0]}>
            <boxGeometry args={[PILLAR_W, 8.6, PILLAR_W]} />
            <meshStandardMaterial normalMap={stone.normalMap} roughnessMap={stone.roughnessMap} aoMap={stone.aoMap} color="#d9c19b" />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0.35, 0]}>
            <boxGeometry args={[PILLAR_W + 0.3, 0.7, PILLAR_W + 0.3]} />
            <meshStandardMaterial {...granite} color="#9b8f85" />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 8.75, 0]}>
            <boxGeometry args={[PILLAR_W + 0.35, 0.3, PILLAR_W + 0.35]} />
            <meshStandardMaterial {...granite} color="#b4aaa0" />
          </mesh>
          <group position={[0, 9.25, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.7, 0.08, 0.7]} />
              <meshStandardMaterial color="#1b1b1e" metalness={0.8} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.42, 0]} material={lanternGlass}>
              <boxGeometry args={[0.46, 0.7, 0.46]} />
            </mesh>
            <mesh position={[0, 0.86, 0]} castShadow>
              <coneGeometry args={[0.45, 0.35, 4]} />
              <meshStandardMaterial color="#1b1b1e" metalness={0.8} roughness={0.35} />
            </mesh>
            <pointLight position={[0, 0.45, 0.6]} color="#ffb45a" intensity={6} distance={9} decay={2} />
          </group>
          <mesh castShadow receiveShadow position={[s * (PILLAR_W / 2 + 13), 1.5, -0.1]}>
            <boxGeometry args={[26, 3, 0.45]} />
            <meshStandardMaterial normalMap={plaster.normalMap} roughness={0.92} color="#cdb894" />
          </mesh>
          <mesh castShadow receiveShadow position={[s * (PILLAR_W / 2 + 13), 3.08, -0.1]}>
            <boxGeometry args={[26, 0.18, 0.62]} />
            <meshStandardMaterial {...granite} color="#a39687" />
          </mesh>
          {[4, 9, 14, 19, 24].map((d) => (
            <mesh key={d} castShadow receiveShadow position={[s * (PILLAR_W / 2 + d), 1.75, -0.1]}>
              <boxGeometry args={[0.7, 3.5, 0.7]} />
              <meshStandardMaterial normalMap={stone.normalMap} roughnessMap={stone.roughnessMap} color="#d3bb95" />
            </mesh>
          ))}
        </group>
      ))}
      <group position={[0, 7.55, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[PILLAR_X * 2, 1.7, 1.1]} />
          <meshStandardMaterial normalMap={stoneWide.normalMap} roughnessMap={stoneWide.roughnessMap} aoMap={stoneWide.aoMap} color="#d9c19b" />
        </mesh>
        <mesh position={[0, 0, 0.555]}>
          <boxGeometry args={[6.3, 1.4, 0.02]} />
          <meshStandardMaterial color="#c9a45c" metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh castShadow position={[0, 0, 0.585]}>
          <boxGeometry args={[6.1, 1.22, 0.05]} />
          <meshStandardMaterial color="#8f1f2b" roughness={0.42} metalness={0.1} />
        </mesh>
        <Text font="/fonts/cinzel-600.ttf" fontSize={0.46} letterSpacing={0.06} position={[0, 0.17, 0.615]} anchorX="center" anchorY="middle" castShadow>
          D Y PATIL UNIVERSITY
          <meshStandardMaterial color="#f3e3c0" metalness={0.75} roughness={0.25} emissive="#5a3a10" emissiveIntensity={0.25} />
        </Text>
        <Text font="/fonts/cinzel-600.ttf" fontSize={0.2} letterSpacing={0.5} position={[0, -0.33, 0.615]} anchorX="center" anchorY="middle">
          {'PUNE  ·  AMBI'}
          <meshStandardMaterial color="#f3e3c0" metalness={0.75} roughness={0.25} />
        </Text>
        <mesh castShadow receiveShadow position={[0, 1.02, 0]}>
          <boxGeometry args={[PILLAR_X * 2 + 0.4, 0.3, 1.3]} />
          <meshStandardMaterial {...granite} color="#b4aaa0" />
        </mesh>
        <mesh position={[0, 1.95, 0.05]} castShadow>
          <planeGeometry args={[1.55, 1.55]} />
          <meshStandardMaterial map={crest} transparent alphaTest={0.4} roughness={0.5} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

function Ground() {
  const asphalt = usePBR('asphalt_02', [3, 14]);
  const paving = usePBR('red_sandstone_pavement', [3, 6]);
  const grass = usePBR('leafy_grass', [30, 30]);
  const kerb = usePBR('granite_tile', [12, 0.2]);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 12]} receiveShadow>
        <planeGeometry args={[150, 116]} />
        <meshStandardMaterial {...grass} color="#9db27a" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 30]} receiveShadow>
        <planeGeometry args={[8.2, 60]} />
        <meshStandardMaterial {...asphalt} color="#8d8a86" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.025, -23]} receiveShadow>
        <planeGeometry args={[7, 46]} />
        <meshStandardMaterial {...paving} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 4.25, 0.08, 30]} castShadow receiveShadow>
            <boxGeometry args={[0.3, 0.16, 60]} />
            <meshStandardMaterial {...kerb} color="#d9d4cc" />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[s * 5.6, 0.03, 30]} receiveShadow>
            <planeGeometry args={[2.4, 60]} />
            <meshStandardMaterial {...paving} color="#c9b6a5" />
          </mesh>
        </group>
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[0, 0.03, 5 + i * 5]}>
          <planeGeometry args={[0.14, 2.2]} />
          <meshStandardMaterial color="#e9e5d8" roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function StreetLamps() {
  const { scene } = useGLTF(MODEL('street_lamp_01'));
  const lamps = useMemo(
    () =>
      [6, 16, 26, 36].flatMap((z) =>
        [-1, 1].map((s) => {
          const o = scene.clone(true);
          o.traverse((m) => {
            if (m.isMesh) {
              m.castShadow = true;
              m.material = m.material.clone();
              if (/bulb|glass/i.test(m.material.name)) {
                m.material.emissive = new THREE.Color('#ffbe73');
                m.material.emissiveIntensity = 2.4;
              }
            }
          });
          o.position.set(s * 5.4, 0, z);
          o.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
          o.scale.setScalar(1.25);
          return o;
        })
      ),
    [scene]
  );
  return lamps.map((o, i) => <primitive key={i} object={o} />);
}

function Plants() {
  const { scene } = useGLTF(MODEL('potted_plant_02'));
  const pots = useMemo(
    () =>
      [-1, 1].flatMap((s) =>
        [-3, -7, -11, -15, -19, -23, -27, -31, -35].map((z) => {
          const o = scene.clone(true);
          o.traverse((m) => {
            if (m.isMesh) m.castShadow = m.receiveShadow = true;
          });
          o.position.set(s * 4.2, 0, z);
          o.scale.setScalar(2.6);
          o.rotation.y = z;
          return o;
        })
      ),
    [scene]
  );
  return pots.map((o, i) => <primitive key={i} object={o} />);
}

function Backdrop() {
  const tex = useTexture('/media/campus/c8.jpg');
  tex.colorSpace = THREE.SRGBColorSpace;
  return (
    <mesh position={[0, BACK_Y, BACK_Z]}>
      <planeGeometry args={[BACK_H * 1.75, BACK_H]} />
      <meshBasicMaterial map={tex} toneMapped={false} fog={false} color="#f2e9de" />
    </mesh>
  );
}

function Atmosphere() {
  const shafts = useRef();
  const dust = useRef();
  const dot = useDotTexture();
  const shaftTex = useMemo(
    () =>
      canvasTexture(64, 256, (x, w, h) => {
        const g = x.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, 'rgba(255,220,170,0)');
        g.addColorStop(0.5, 'rgba(255,220,170,1)');
        g.addColorStop(1, 'rgba(255,220,170,0)');
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
        const v = x.createLinearGradient(0, 0, 0, h);
        v.addColorStop(0, 'rgba(0,0,0,0)');
        v.addColorStop(0.3, 'rgba(0,0,0,1)');
        v.addColorStop(1, 'rgba(0,0,0,0)');
        x.globalCompositeOperation = 'destination-in';
        x.fillStyle = v;
        x.fillRect(0, 0, w, h);
      }),
    []
  );
  const pts = useMemo(() => {
    const n = 500;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a[i * 3] = (Math.random() - 0.5) * 16;
      a[i * 3 + 1] = Math.random() * 7;
      a[i * 3 + 2] = (Math.random() - 0.5) * 24;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    return g;
  }, []);

  useEffect(() => () => {
    shaftTex.dispose();
    pts.dispose();
  }, [shaftTex, pts]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (shafts.current) {
      shafts.current.children.forEach((m, i) => {
        m.material.opacity = 0.05 + Math.sin(t * 0.4 + i) * 0.02;
      });
    }
    if (dust.current) {
      dust.current.rotation.y = t * 0.01;
      dust.current.position.y = Math.sin(t * 0.2) * 0.2;
    }
  });

  return (
    <group>
      <group ref={shafts}>
        {[-2.2, -0.6, 1.1, 2.6].map((x, i) => (
          <mesh key={i} position={[x - 1.5, 3.2, -1.5 + i * 0.5]} rotation={[0.35, 0.5, 0.55]}>
            <planeGeometry args={[0.9 + i * 0.2, 14]} />
            <meshBasicMaterial
              map={shaftTex}
              transparent
              opacity={0.06}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
              fog={false}
            />
          </mesh>
        ))}
      </group>
      <points ref={dust} geometry={pts}>
        <pointsMaterial
          size={0.035}
          map={dot}
          transparent
          opacity={0.8}
          color="#ffe1b0"
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}

const KEYS = [
  { t: 0.0, p: [0, 1.75, 25], l: [0, 3.4, 0] },
  { t: 0.3, p: [0.8, 1.7, 13], l: [0, 3.1, 0] },
  { t: 0.55, p: [0.2, 1.7, 5.5], l: [0, 2.4, -10] },
  { t: 0.78, p: [0, 1.75, -8], l: [0, 2.4, -40] },
  { t: 1.0, p: [0, 2.6, -16], l: [0, 7, -46] }
];

function keyAt(t) {
  let i = 0;
  while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const u = clamp((t - a.t) / (b.t - a.t));
  const e = u * u * (3 - 2 * u);
  return { p: a.p.map((v, k) => lerp(v, b.p[k], e)), l: a.l.map((v, k) => lerp(v, b.l[k], e)) };
}

const GATE_FOV = 38;
/** inside, a wider lens so a doorway and the room behind it fit a phone held upright */
const interiorFov = (aspect) => (aspect < 0.8 ? 64 : aspect < 1.2 ? 52 : 46);

/** the gate's dawn glow; inside, light walls would bloom into a haze over the photographs */
const GATE_BLOOM = 0.7;
const INSIDE_BLOOM = 0.12;

function Director({ sectionRef, doors, bloom }) {
  const { camera, pointer, size } = useThree();
  const state = useRef({ p: 0, w: 0, inside: false, look: new THREE.Vector3(0, 3.4, 0) });

  useFrame((_, dt) => {
    const phases = heroPhases(sectionRef.current);
    const s = state.current;
    const ease = 1 - Math.exp(-dt * 3.2);
    // the change of scene happens under the full light (veilAt), on the raw scroll position, so it
    // always lines up with the light whatever the camera's easing is doing
    const inside = phases.gate >= ENTER_AT;
    if (inside !== s.inside) {
      s.inside = inside;
      if (bloom.current) bloom.current.intensity = inside ? INSIDE_BLOOM : GATE_BLOOM;
      s.w = walkAt(phases.walk); // arrive in place rather than easing in from the gate
      s.p = phases.gate;
    }
    const fov = inside ? interiorFov(size.width / size.height) : GATE_FOV;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    if (inside) {
      s.w = lerp(s.w, walkAt(phases.walk), ease);
      const k = walkCamera(s.w);
      const [ox, oy, oz] = INTERIOR_ORIGIN;
      camera.position.set(k.p[0] + ox + pointer.x * 0.12, k.p[1] + oy + pointer.y * 0.06, k.p[2] + oz);
      s.look.set(k.l[0] + ox, k.l[1] + oy, k.l[2] + oz);
      camera.lookAt(s.look);
      return;
    }

    s.p = lerp(s.p, phases.gate, ease);
    const k = keyAt(s.p);
    camera.position.set(k.p[0] + pointer.x * 0.35, k.p[1] + pointer.y * 0.15, k.p[2]);
    s.look.set(k.l[0], k.l[1], k.l[2]);
    camera.lookAt(s.look);
    const open = smooth(0.12, 0.5, s.p) * 1.62;
    if (doors.current?.length === 2) {
      doors.current[0].rotation.y = open;
      doors.current[1].rotation.y = -open;
    }
  });
  return null;
}

/**
 * The building is built once the page has finished loading and the browser is idle, so its photos
 * never compete with the gate for the first screen. If the visitor scrolls towards it first, it is
 * built straight away.
 */
function LateInterior({ sectionRef }) {
  const [go, setGo] = useState(false);
  useEffect(() => {
    if (go) return undefined;
    let idle = 0;
    let timer = 0;
    const start = () => {
      if ('requestIdleCallback' in window) idle = window.requestIdleCallback(() => setGo(true), { timeout: 3000 });
      else timer = setTimeout(() => setGo(true), 800);
    };
    const html = document.documentElement;
    if ('loaded' in html.dataset) start();
    const watch = new MutationObserver(() => 'loaded' in html.dataset && start());
    watch.observe(html, { attributes: true, attributeFilter: ['data-loaded'] });
    return () => {
      watch.disconnect();
      if (idle) window.cancelIdleCallback?.(idle);
      clearTimeout(timer);
    };
  }, [go]);
  useFrame(() => {
    if (!go && heroPhases(sectionRef.current).gate > 0.3) setGo(true);
  });
  return go ? (
    <Suspense fallback={null}>
      <InteriorWalk />
    </Suspense>
  ) : null;
}

export default function GateScene({ sectionRef }) {
  const doors = useRef([]);
  const bloom = useRef(null);
  const shadowSize = useMemo(() => (isConstrainedGPU() ? [1024, 1024] : [2048, 2048]), []);
  return (
    <>
      <color attach="background" args={['#e9d6bf']} />
      <fog attach="fog" args={['#ddd3c4', 30, 80]} />
      <Environment files={HDRI.dawn} environmentIntensity={0.8} />
      <hemisphereLight args={['#cfe0ff', '#5a4a36', 0.35]} />
      <directionalLight
        position={[-14, 10, -26]}
        intensity={3.4}
        color="#ffcf98"
        castShadow
        shadow-mapSize={shadowSize}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-far={80}
      />
      <directionalLight position={[6, 7, 22]} intensity={1.25} color="#ffe7cc" />
      <Backdrop />
      <Ground />
      <Architecture />
      <IronGate doors={doors} />
      <StreetLamps />
      <Plants />
      <Atmosphere />
      <LateInterior sectionRef={sectionRef} />
      <Director sectionRef={sectionRef} doors={doors} bloom={bloom} />
      <Grade bloom={GATE_BLOOM} threshold={0.82} vignette={0.6} bloomRef={bloom} />
    </>
  );
}

// The gate is the first screen: start every download as soon as this module is evaluated.
preloadAssets({
  hdri: [HDRI.dawn],
  pbr: ['large_sandstone_blocks_01', 'white_rough_plaster', 'granite_tile', 'asphalt_02', 'red_sandstone_pavement', 'leafy_grass'],
  textures: ['/media/campus/c8.jpg'],
  models: ['large_iron_gate', 'street_lamp_01', 'potted_plant_02']
});
