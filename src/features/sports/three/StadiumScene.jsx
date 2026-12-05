import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Trail, useTexture } from '@react-three/drei';
import { Grade, HDRI, canvasTexture, drawCrest, preloadAssets } from '../../../three/shared/common.jsx';

export const PRELOAD_URLS = preloadAssets({
  hdri: [HDRI.night],
  textures: ['/assets/textures/leafy_grass/nor_gl.jpg']
});
import { sectionProgress } from '../../../hooks/useScrollProgress.js';
import { clamp, lerp, rng, smooth } from '../../../utils/math.js';

/*
 * Chapter 04 — the floodlit ground. 1 unit = 1 m.
 * Pitch runs along z with the stumps at z = ±10.06 (22 yards apart).
 * The scroll flies in over the stands, drops behind the bowler's end and follows one delivery
 * into the stumps; the bails fly as the camera settles low beside the wicket.
 */
const FIELD_R = 68;
const STAND_R0 = 74;
const STUMP_Z = -10.06;

// ---------- turf ----------
function Field() {
  const grassN = useTexture('/assets/textures/leafy_grass/nor_gl.jpg');
  const tex = useMemo(() => {
    const t = canvasTexture(2048, 2048, (x, w, h) => {
      for (let i = 0; i < 28; i++) {
        x.fillStyle = i % 2 ? '#2f6b2a' : '#3a7a31';
        x.fillRect((i * w) / 28, 0, w / 28 + 1, h);
      }
      // soft circular mowing on the outfield
      x.globalAlpha = 0.12;
      for (let r = 40; r < w / 2; r += 36) { x.strokeStyle = r % 72 ? '#4f8f3c' : '#24561f'; x.lineWidth = 18; x.beginPath(); x.arc(w / 2, h / 2, r, 0, 7); x.stroke(); }
      x.globalAlpha = 1;
      const id = x.getImageData(0, 0, w, h);
      for (let i = 0; i < id.data.length; i += 4) { const n = (Math.random() - 0.5) * 14; id.data[i] += n * 0.6; id.data[i + 1] += n; id.data[i + 2] += n * 0.4; }
      x.putImageData(id, 0, 0);
      // 30-yard circle
      x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 3; x.setLineDash([10, 10]);
      x.beginPath(); x.ellipse(w / 2, h / 2, (27.4 / (FIELD_R * 2)) * w, (37 / (FIELD_R * 2)) * h, 0, 0, 7); x.stroke(); x.setLineDash([]);
    });
    return t;
  }, []);
  const n = useMemo(() => { const c = grassN.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(70, 70); c.needsUpdate = true; return c; }, [grassN]);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[FIELD_R + 4, 128]} /><meshStandardMaterial map={tex} normalMap={n} normalScale={[0.5, 0.5]} roughness={0.9} /></mesh>
      {/* boundary rope */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.04}><torusGeometry args={[FIELD_R, 0.05, 6, 160]} /><meshStandardMaterial color="#f4f1ea" roughness={0.6} /></mesh>
      {/* surround track */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.01} receiveShadow><ringGeometry args={[FIELD_R + 4, STAND_R0, 128]} /><meshStandardMaterial color="#6d4a3b" roughness={0.95} /></mesh>
    </group>
  );
}

function Pitch() {
  const tex = useMemo(() => canvasTexture(256, 1792, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#b59b6c'); g.addColorStop(0.5, '#cdb68a'); g.addColorStop(1, '#b59b6c');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const id = x.getImageData(0, 0, w, h);
    for (let i = 0; i < id.data.length; i += 4) { const n = (Math.random() - 0.5) * 22; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n * 0.8; }
    x.putImageData(id, 0, 0);
    // worn footmarks near each end
    x.fillStyle = 'rgba(120,95,60,.35)'; [[0.3, 0.1], [0.7, 0.1], [0.3, 0.9], [0.7, 0.9]].forEach(([a, b]) => { x.beginPath(); x.ellipse(a * w, b * h, 22, 60, 0, 0, 7); x.fill(); });
    x.fillStyle = '#ffffff';
    const pz = (z) => ((11 - z) / 22) * h; // world z -> canvas y (pitch spans z ±11)
    [STUMP_Z, -STUMP_Z].forEach((sz) => {
      const s = Math.sign(sz);
      x.fillRect(0, pz(sz) - 2, w, 4);                       // bowling crease
      x.fillRect(0, pz(sz - s * -1.22) - 2, w, 4);            // popping crease (1.22 m in front)
    });
    x.fillRect(w * 0.1, 0, 3, h); x.fillRect(w * 0.9 - 3, 0, 3, h);
  }), []);
  return <mesh rotation-x={-Math.PI / 2} position-y={0.012} receiveShadow><planeGeometry args={[3.05, 22]} /><meshStandardMaterial map={tex} roughness={0.85} /></mesh>;
}

// ---------- stands, crowd, roof ----------
function Stands() {
  const crowd = useMemo(() => {
    const r = rng(9);
    const t = canvasTexture(2048, 256, (x, w, h) => {
      x.fillStyle = '#1b1e26'; x.fillRect(0, 0, w, h);
      const tones = ['#e9e4da', '#a22d35', '#1f2a44', '#d9c3a1', '#3b4f75', '#f2f2f2', '#7a2a31', '#c9a45c', '#2a2a2a'];
      for (let row = 0; row < 32; row++) {
        const y = (row / 32) * h;
        x.fillStyle = '#2a2d35'; x.fillRect(0, y + h / 32 - 2, w, 2);
        for (let i = 0; i < 520; i++) { if (r() < 0.32) continue; x.fillStyle = tones[Math.floor(r() * tones.length)]; x.fillRect((i / 520) * w + r() * 1.2, y + 1.5, 2.4, h / 32 - 4); }
      }
    });
    t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1);
    return t;
  }, []);
  const geo = useMemo(() => {
    const pts = [new THREE.Vector2(STAND_R0, 0), new THREE.Vector2(STAND_R0, 1.6)];
    for (let i = 0; i < 16; i++) { const r0 = STAND_R0 + 0.6 + i * 1.25, y = 1.6 + i * 0.75; pts.push(new THREE.Vector2(r0, y), new THREE.Vector2(r0 + 1.25, y)); }
    pts.push(new THREE.Vector2(STAND_R0 + 21, 13.6), new THREE.Vector2(STAND_R0 + 21, 0));
    return new THREE.LatheGeometry(pts, 160);
  }, []);
  const roof = useMemo(() => new THREE.LatheGeometry([new THREE.Vector2(STAND_R0 + 5, 19.5), new THREE.Vector2(STAND_R0 + 22, 17)], 160, Math.PI * 0.62, Math.PI * 0.9), []);
  return (
    <group>
      <mesh geometry={geo} receiveShadow><meshStandardMaterial map={crowd} roughness={0.9} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={roof}><meshStandardMaterial color="#cfd2d6" emissive="#2a2f3a" emissiveIntensity={0.6} metalness={0.4} roughness={0.4} side={THREE.DoubleSide} /></mesh>
      {/* canopy lighting strip along the leading edge */}
      <mesh position-y={19.35} rotation-x={-Math.PI / 2} rotation-z={Math.PI * 0.62 - Math.PI / 2}>
        <ringGeometry args={[STAND_R0 + 5.1, STAND_R0 + 5.6, 160, 1, 0, Math.PI * 0.9]} />
        <meshBasicMaterial color="#fff1d6" toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => { const a = Math.PI * 0.62 + (i / 13) * Math.PI * 0.9; return <mesh key={i} position={[Math.sin(a) * (STAND_R0 + 21.5), 9, Math.cos(a) * (STAND_R0 + 21.5)]}><cylinderGeometry args={[0.25, 0.25, 18, 8]} /><meshStandardMaterial color="#8d939a" metalness={0.6} roughness={0.4} /></mesh>; })}
    </group>
  );
}

/** LED perimeter boards just outside the rope */
function Boards() {
  const tex = useMemo(() => {
    const t = canvasTexture(2048, 64, (x, w, h) => {
      const items = ['D Y PATIL SPORTS ACADEMY', 'RAJVEER TROPHY', 'D Y PATIL UNIVERSITY, PUNE | AMBI', 'KNOWLEDGE IS SUPREME'];
      let cx = 0, i = 0;
      while (cx < w) {
        const label = items[i % items.length]; const crimson = i % 2 === 0;
        x.font = '700 34px "Public Sans", Arial'; const tw = x.measureText(label).width + 80;
        x.fillStyle = crimson ? '#a22d35' : '#14213d'; x.fillRect(cx, 0, tw, h);
        x.fillStyle = crimson ? '#ffffff' : '#f1d2a6'; x.textBaseline = 'middle'; x.fillText(label, cx + 40, h / 2 + 2);
        cx += tw; i++;
      }
    });
    t.wrapS = THREE.RepeatWrapping; t.repeat.set(-6, 1);
    return t;
  }, []);
  useFrame((_, dt) => { tex.offset.x = (tex.offset.x + dt * 0.02) % 1; });
  return (
    <mesh position-y={0.55}>
      <cylinderGeometry args={[FIELD_R + 2.2, FIELD_R + 2.2, 0.9, 160, 1, true]} />
      <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={1.3} side={THREE.BackSide} toneMapped={false} />
    </mesh>
  );
}

function Scoreboard() {
  const tex = useMemo(() => canvasTexture(1024, 400, (x, w, h) => {
    x.fillStyle = '#05070c'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#a22d35'; x.lineWidth = 8; x.strokeRect(8, 8, w - 16, h - 16);
    drawCrest(x, 110, 140, 1.5);
    x.fillStyle = '#f1d2a6'; x.font = '700 40px "Public Sans", Arial'; x.fillText('RAJVEER TROPHY', 200, 110);
    x.fillStyle = '#ffffff'; x.font = '700 64px "Public Sans", Arial'; x.fillText('D Y PATIL', 200, 220);
    x.fillStyle = '#ffffff'; x.font = '700 64px "Public Sans", Arial'; x.fillText('SPORTS ACADEMY', 200, 300);
    x.fillStyle = '#9fb3c8'; x.font = '600 30px "Public Sans", Arial'; x.fillText('AMBI, PUNE', 200, 360);
  }), []);
  return (
    <group position={[0, 0, STAND_R0 + 10]} rotation-y={Math.PI}>
      <mesh position-y={26}><planeGeometry args={[22, 8.6]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <mesh position={[0, 26, -0.3]}><boxGeometry args={[23, 9.4, 0.5]} /><meshStandardMaterial color="#1a1d24" /></mesh>
      {[-8, 8].map((x) => <mesh key={x} position={[x, 11, -0.4]}><boxGeometry args={[0.8, 22, 0.8]} /><meshStandardMaterial color="#2a2e36" /></mesh>)}
    </group>
  );
}

/** pavilion: the crimson DYPU block with warm windows behind the bowler's end */
function Pavilion() {
  const tex = useMemo(() => {
    const r = rng(5);
    const t = canvasTexture(512, 256, (x, w, h) => {
      x.fillStyle = '#7e2329'; x.fillRect(0, 0, w, h);
      for (let j = 0; j < 7; j++) {
        x.fillStyle = '#9a2f36'; x.fillRect(0, j * 36 + 30, w, 6); // floor slabs
        for (let i = 0; i < 40; i++) {
          const lit = r() < 0.55;
          x.fillStyle = lit ? (r() < 0.5 ? 'rgba(255,214,150,.85)' : 'rgba(255,236,205,.7)') : '#1d1b22';
          x.fillRect(i * 12.8 + 3, j * 36 + 8, 7, 18);
        }
      }
    });
    return t;
  }, []);
  return (
    <group position={[0, 0, -(STAND_R0 + 30)]}>
      <mesh position-y={12}><boxGeometry args={[60, 24, 14]} /><meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.8} /></mesh>
    </group>
  );
}

// ---------- floodlights ----------
const TOWER_ANGLES = [30, 90, 150, 210, 270, 330].map((d) => (d * Math.PI) / 180);
function Floodlights() {
  const panel = useMemo(() => canvasTexture(256, 160, (x, w, h) => {
    x.fillStyle = '#20242c'; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) {
      const g = x.createRadialGradient(i * 32 + 16, j * 32 + 16, 0, i * 32 + 16, j * 32 + 16, 14);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#fff4dc'); g.addColorStop(1, '#4b4b4b');
      x.fillStyle = g; x.fillRect(i * 32 + 2, j * 32 + 2, 28, 28);
    }
  }), []);
  return TOWER_ANGLES.map((a, i) => {
    const R = STAND_R0 + 26, x = Math.sin(a) * R, z = Math.cos(a) * R;
    return (
      <group key={i} position={[x, 0, z]} rotation-y={a + Math.PI}>
        <mesh position-y={24}><cylinderGeometry args={[0.45, 0.9, 48, 10]} /><meshStandardMaterial color="#757b84" metalness={0.6} roughness={0.45} /></mesh>
        <mesh position={[0, 49.5, 0.6]} rotation-x={0.45}><planeGeometry args={[9, 5.6]} /><meshBasicMaterial map={panel} toneMapped={false} color="#ffffff" /></mesh>
        <mesh position={[0, 49.5, 0.2]} rotation-x={0.45}><boxGeometry args={[9.4, 6, 0.6]} /><meshStandardMaterial color="#2a2e36" metalness={0.5} roughness={0.5} /></mesh>
      </group>
    );
  });
}
function FloodLighting() {
  const key = useRef();
  const keyTarget = useMemo(() => { const o = new THREE.Object3D(); o.position.set(0, 0, -6); return o; }, []);
  const lights = TOWER_ANGLES.map((a) => { const R = STAND_R0 + 26; return [Math.sin(a) * R, 50, Math.cos(a) * R]; });
  return (
    <>
      <primitive object={keyTarget} />
      {/* one shadow-casting key from the tower behind the batter, the rest fill */}
      <spotLight ref={key} position={lights[3]} target={keyTarget} angle={0.32} penumbra={0.6} intensity={30000} distance={260} decay={2} color="#fff5e6" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} />
      {lights.filter((_, i) => i !== 3).map((p, i) => <spotLight key={i} position={p} angle={0.55} penumbra={0.7} intensity={16000} distance={260} decay={2} color="#fff1dc" />)}
    </>
  );
}

// ---------- the wicket + the delivery ----------
const RELEASE = new THREE.Vector3(0.35, 2.15, 8.6);
const BOUNCE = new THREE.Vector3(0.12, 0.036, -4.2);
const HIT = new THREE.Vector3(0.0, 0.42, STUMP_Z + 0.02);
function ballAt(u, out) {
  if (u < 0.72) {
    const k = u / 0.72;
    out.lerpVectors(RELEASE, BOUNCE, k);
    out.y = lerp(RELEASE.y, BOUNCE.y, k) + Math.sin(k * Math.PI) * 0.35 * (1 - k);
  } else {
    const k = (u - 0.72) / 0.28;
    out.lerpVectors(BOUNCE, HIT, k);
    out.y = BOUNCE.y + (HIT.y - BOUNCE.y) * Math.sin((k * Math.PI) / 2) + Math.sin(k * Math.PI) * 0.12;
  }
  return out;
}
function Wicket({ prog }) {
  const stumps = useRef([]), bails = useRef([]), ball = useRef();
  const ballTex = useMemo(() => canvasTexture(256, 128, (x, w, h) => {
    x.fillStyle = '#9b1b22'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#f3e6d0'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, h / 2 - 4); x.lineTo(w, h / 2 - 4); x.moveTo(0, h / 2 + 4); x.lineTo(w, h / 2 + 4); x.stroke();
  }), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const p = prog.current;
    const u = smooth(0.56, 0.8, p) ;
    const hit = smooth(0.8, 0.95, p);
    ball.current.visible = p > 0.5;
    if (hit <= 0) { ballAt(u, tmp); ball.current.position.copy(tmp); }
    else { ball.current.position.set(HIT.x - hit * 0.6, Math.max(0.036, HIT.y + Math.sin(hit * Math.PI) * 0.3 - hit * 0.4), HIT.z - hit * 3.2); }
    ball.current.rotation.x -= 0.4;
    // stumps: middle and off cartwheel back, leg stays
    const tilt = [0.08, 1.0, 0.55];
    stumps.current.forEach((s, i) => { if (!s) return; s.rotation.x = -tilt[i] * hit * 0.9; s.rotation.z = (i - 1) * 0.15 * hit; });
    bails.current.forEach((b, i) => {
      if (!b) return;
      const dir = i ? 1 : -1;
      b.position.set(dir * 0.055 + dir * hit * 0.9, 0.725 + Math.sin(hit * Math.PI) * 1.4 - hit * 0.7, STUMP_Z - hit * (2.4 + i));
      b.rotation.set(hit * 9 * dir, hit * 4, hit * 7);
      if (hit >= 1) b.position.y = 0.012;
    });
  });
  return (
    <group>
      {[-1, 1].map((end) => (
        <group key={end} position-z={end * -STUMP_Z}>
          {end < 0 ? null : [-0.115, 0, 0.115].map((x) => <mesh key={x} position={[x, 0.355, 0]} castShadow><cylinderGeometry args={[0.018, 0.018, 0.71, 12]} /><meshStandardMaterial color="#efe2c6" roughness={0.5} /></mesh>)}
        </group>
      ))}
      {[-0.115, 0, 0.115].map((x, i) => (
        <group key={x} ref={(el) => (stumps.current[i] = el)} position={[x, 0, STUMP_Z]}>
          <mesh position-y={0.355} castShadow><cylinderGeometry args={[0.018, 0.018, 0.71, 12]} /><meshStandardMaterial color="#efe2c6" roughness={0.5} /></mesh>
          <mesh position-y={0.55}><cylinderGeometry args={[0.0185, 0.0185, 0.12, 12]} /><meshStandardMaterial color="#a22d35" roughness={0.5} /></mesh>
        </group>
      ))}
      {[0, 1].map((i) => (
        <mesh key={i} ref={(el) => (bails.current[i] = el)} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.009, 0.009, 0.11, 8]} /><meshStandardMaterial color="#efe2c6" /></mesh>
      ))}
      <Trail width={0.22} length={3} color="#ffe2b8" attenuation={(t) => t * t * t} decay={2}>
        <mesh ref={ball} castShadow><sphereGeometry args={[0.036, 24, 16]} /><meshStandardMaterial map={ballTex} roughness={0.35} /></mesh>
      </Trail>
    </group>
  );
}

// ---------- atmosphere: haze in the floodlight beams, insects/dust glints ----------
function Beams() {
  const tex = useMemo(() => canvasTexture(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,245,225,0.8)'); g.addColorStop(1, 'rgba(255,245,225,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-out'; const g2 = x.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, '#000'); g2.addColorStop(0.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, '#000'); x.fillStyle = g2; x.fillRect(0, 0, w, h); }), []);
  return TOWER_ANGLES.map((a, i) => {
    const R = STAND_R0 + 26, top = new THREE.Vector3(Math.sin(a) * R, 49, Math.cos(a) * R), end = new THREE.Vector3(Math.sin(a) * 20, 0, Math.cos(a) * 20);
    const mid = top.clone().add(end).multiplyScalar(0.5), len = top.distanceTo(end);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(end).normalize());
    return (
      <mesh key={i} position={mid} quaternion={q}>
        <coneGeometry args={[16, len, 24, 1, true]} />
        <meshBasicMaterial map={tex} transparent opacity={0.05} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    );
  });
}

// ---------- camera ----------
const KEYS = [
  { t: 0.0, pos: [70, 70, 150], look: [0, 0, 0] },
  { t: 0.28, pos: [52, 14, 48], look: [0, 1, -4] },
  { t: 0.5, pos: [1.4, 1.9, 16.5], look: [0, 0.7, -10] },
  { t: 0.8, pos: [1.1, 1.3, 4], look: [0, 0.4, -10] },
  { t: 1.0, pos: [2.4, 0.55, -6.6], look: [-0.2, 0.45, -10.4] }
];
function Director({ sectionRef, prog }) {
  const { camera } = useThree();
  const v = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), l: new THREE.Vector3(), l2: new THREE.Vector3() }), []);
  useFrame(({ clock }, dt) => {
    const target = sectionProgress(sectionRef.current);
    prog.current += (target - prog.current) * Math.min(1, dt * 3);
    const p = prog.current;
    let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1].t) i++;
    const A = KEYS[i], B = KEYS[i + 1], k = smooth(0, 1, clamp((p - A.t) / (B.t - A.t)));
    camera.position.lerpVectors(v.a.fromArray(A.pos), v.b.fromArray(B.pos), k);
    if (i === 0) { const orbit = (1 - k) * 0.25 + clock.elapsedTime * 0.01 * (1 - k); camera.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), orbit); }
    v.l.fromArray(A.look).lerp(v.l2.fromArray(B.look), k);
    camera.lookAt(v.l);
  });
  return null;
}

export default function StadiumScene({ sectionRef }) {
  const prog = useRef(0);
  return (
    <>
      <Environment files={HDRI.night} background backgroundIntensity={0.35} environmentIntensity={0.25} />
      <fog attach="fog" args={['#0b1020', 120, 420]} />
      <ambientLight intensity={0.06} color="#9fb3d9" />
      <hemisphereLight args={['#1c2a4a', '#0a0c10', 0.25]} />
      <Field />
      <Pitch />
      <Stands />
      <Boards />
      <Scoreboard />
      <Pavilion />
      <Floodlights />
      <FloodLighting />
      <Beams />
      <Wicket prog={prog} />
      <Director sectionRef={sectionRef} prog={prog} />
      <Grade bloom={1.1} threshold={0.75} vignette={0.6} noise={0.05} />
    </>
  );
}

