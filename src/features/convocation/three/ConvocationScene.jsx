import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Grade, useDotTexture } from '../../../three/shared/common.jsx';

export const PRELOAD_URLS = []; // procedural scene: nothing to download
import { rng } from '../../../utils/math.js';

const BURST_COUNT = 5;
const PARTICLES_PER_BURST = 90;
const TOTAL = BURST_COUNT * PARTICLES_PER_BURST;
const PALETTE = ['#f1d39a', '#ffd27d', '#c4434c', '#ffffff', '#f4a261'];

/**
 * Lightweight procedural night-sky fireworks & golden bokeh scene for Convocation.
 * Uses zero external asset fetches so it renders immediately without loading stalls.
 */
export default function ConvocationScene() {
  const pointsRef = useRef();
  const dot = useDotTexture();
  const state = useMemo(() => {
    const r = rng(2026);
    const bursts = Array.from({ length: BURST_COUNT }, (_, bi) => {
      const col = new THREE.Color(PALETTE[bi % PALETTE.length]);
      const dirs = Array.from({ length: PARTICLES_PER_BURST }, () => {
        const theta = r() * Math.PI * 2;
        const phi = Math.acos(2 * r() - 1);
        const speed = 2.6 + r() * 3.4;
        return new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.sin(phi) * Math.sin(theta) * speed,
          Math.cos(phi) * speed * 0.6
        );
      });
      return {
        age: -bi * 0.55,
        life: 2.6,
        origin: new THREE.Vector3((r() - 0.5) * 14, 1.5 + r() * 5, -6 - r() * 6),
        col,
        dirs
      };
    });

    const positions = new Float32Array(TOTAL * 3);
    const colors = new Float32Array(TOTAL * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    return { bursts, geo, r };
  }, []);

  useEffect(() => () => state.geo.dispose(), [state]);

  useFrame((_, dt) => {
    const pos = state.geo.attributes.position;
    const col = state.geo.attributes.color;
    const step = Math.min(0.05, dt);

    state.bursts.forEach((b, bi) => {
      b.age += step;
      if (b.age > b.life) {
        b.age = 0;
        b.origin.set((state.r() - 0.5) * 16, 1.5 + state.r() * 5.5, -5 - state.r() * 7);
        b.col.set(PALETTE[Math.floor(state.r() * PALETTE.length)]);
      }

      const active = b.age >= 0;
      const t = Math.max(0, b.age);
      const fade = active ? Math.max(0, 1 - t / b.life) : 0;

      for (let pi = 0; pi < PARTICLES_PER_BURST; pi++) {
        const idx = bi * PARTICLES_PER_BURST + pi;
        if (!active) {
          pos.setXYZ(idx, 0, -999, 0);
          col.setXYZ(idx, 0, 0, 0);
          continue;
        }
        const dir = b.dirs[pi];
        const drag = 1 - Math.exp(-t * 1.4);
        const x = b.origin.x + dir.x * drag * 1.4;
        const y = b.origin.y + dir.y * drag * 1.4 - 0.9 * t * t;
        const z = b.origin.z + dir.z * drag * 1.4;
        pos.setXYZ(idx, x, y, z);
        col.setXYZ(idx, b.col.r * fade, b.col.g * fade, b.col.b * fade);
      }
    });

    pos.needsUpdate = true;
    col.needsUpdate = true;
  });

  return (
    <>
      <points ref={pointsRef} geometry={state.geo}>
        <pointsMaterial
          map={dot}
          size={0.32}
          vertexColors
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </points>
      <Grade bloom={0.85} threshold={0.65} vignette={0.65} noise={0.025} />
    </>
  );
}
