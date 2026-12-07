import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { useGLTF, useTexture, Text } from '@react-three/drei';
import { MODEL } from '../../../three/shared/common.jsx';
import { HALL, ROOM, ROOMS, VIEW, roomSide, roomWidth, roomZ } from '../interiorWalk.js';

/** Where the building sits in the gate scene: far behind the gate's backdrop, so neither ever sees the other. */
export const INTERIOR_ORIGIN = [0, 0, -400];

const CRIMSON = '#a22d35';
const WALL = '#d8cebf';
const FRAME = '#5a4e44';

/**
 * Indoor surfaces are painted, not lit: the gate's dawn sky and its blue fill light tinted every wall
 * and floor lilac, and lit walls bloomed into a haze over the photographs. Flat, warm, mid-toned
 * colours instead, a shade apart per surface so the corridor still reads in depth (ceiling lightest,
 * floor darkest), and nothing near white except the light panels, so the rooms' photographs are the
 * brightest, clearest things in view.
 */
function useMaterials() {
  const mats = useMemo(() => {
    const paint = (color, extra) => new THREE.MeshBasicMaterial({ color, fog: false, ...extra });
    return {
      wall: paint(WALL),
      roomWall: paint('#cbc1b2'),
      ceiling: paint('#e6e0d6'),
      back: paint('#bfb4a4'),
      // warm stone, a step darker than the walls (the granite texture painted flat came out near black)
      floor: paint('#ab9f8c'),
      rail: paint(CRIMSON),
      skirting: paint('#5b5550'),
      frame: paint(FRAME),
      plaque: paint('#252c3e'),
      panel: new THREE.MeshBasicMaterial({ color: '#fff6e8', toneMapped: false, fog: false })
    };
  }, []);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return mats;
}

/** A photo shown as it was taken: not lit or tone-mapped, so faces and colours stay true. */
function Photo({ src, w, h, ...props }) {
  const tex = useTexture(src);
  const map = useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }, [tex]);
  return (
    <mesh {...props}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={map} toneMapped={false} fog={false} />
    </mesh>
  );
}

/**
 * One side wall of the corridor, with a doorway cut for every room on that side: wall pieces between
 * the doorways, a lintel over each, and the crimson rail and skirting along every piece.
 */
function SideWall({ side, m }) {
  const x = side * HALL.halfWidth;
  const doors = ROOMS.map((_, i) => i).filter((i) => roomSide(i) === side);
  const pieces = [];
  let from = HALL.start;
  doors.forEach((i) => {
    pieces.push([from, roomZ(i) + ROOM.opening / 2]);
    from = roomZ(i) - ROOM.opening / 2;
  });
  pieces.push([from, HALL.end]);
  const rot = [0, -side * (Math.PI / 2), 0];
  const lintel = HALL.height - ROOM.openingHeight;
  return (
    <group>
      {pieces.map(([a, b]) => (
        <group key={a}>
          <mesh material={m.wall} position={[x, HALL.height / 2, (a + b) / 2]} rotation={rot}>
            <planeGeometry args={[a - b, HALL.height]} />
          </mesh>
          <mesh material={m.rail} position={[x - side * 0.02, 1.0, (a + b) / 2]}>
            <boxGeometry args={[0.04, 0.09, a - b]} />
          </mesh>
          <mesh material={m.skirting} position={[x - side * 0.02, 0.06, (a + b) / 2]}>
            <boxGeometry args={[0.04, 0.12, a - b]} />
          </mesh>
        </group>
      ))}
      {doors.map((i) => (
        <mesh key={i} material={m.wall} position={[x, ROOM.openingHeight + lintel / 2, roomZ(i)]} rotation={rot}>
          <planeGeometry args={[ROOM.opening, lintel]} />
        </mesh>
      ))}
    </group>
  );
}

/** A room seen through its doorway: the photograph fills the back wall, with floor, ceiling and side walls around it. */
function Room({ i, m }) {
  const side = roomSide(i);
  const z = roomZ(i);
  const w = roomWidth(i);
  const { depth, height, photoHeight } = ROOM;
  const x0 = side * HALL.halfWidth; // doorway
  const xm = side * (HALL.halfWidth + depth / 2);
  const xb = side * (HALL.halfWidth + depth); // back wall
  const face = [0, -side * (Math.PI / 2), 0];
  return (
    <group>
      <mesh material={m.floor} rotation-x={-Math.PI / 2} position={[xm, 0.001, z]}>
        <planeGeometry args={[depth, w]} />
      </mesh>
      <mesh material={m.ceiling} rotation-x={Math.PI / 2} position={[xm, height, z]}>
        <planeGeometry args={[depth, w]} />
      </mesh>
      {[-1, 1].map((e) => (
        <mesh key={e} material={m.roomWall} position={[xm, height / 2, z + e * (w / 2)]} rotation={[0, e > 0 ? Math.PI : 0, 0]}>
          <planeGeometry args={[depth, height]} />
        </mesh>
      ))}
      <mesh material={m.back} position={[xb, height / 2, z]} rotation={face}>
        <planeGeometry args={[w, height]} />
      </mesh>
      <Photo
        src={ROOMS[i].src}
        w={photoHeight * ROOMS[i].aspect}
        h={photoHeight}
        position={[xb - side * 0.01, photoHeight / 2 + 0.05, z]}
        rotation={face}
      />

      {/* a slim steel frame around the doorway */}
      {[-1, 1].map((e) => (
        <mesh key={`j${e}`} material={m.frame} position={[x0, ROOM.openingHeight / 2, z + e * (ROOM.opening / 2)]}>
          <boxGeometry args={[0.16, ROOM.openingHeight, 0.07]} />
        </mesh>
      ))}
      <mesh material={m.frame} position={[x0, ROOM.openingHeight, z]}>
        <boxGeometry args={[0.16, 0.07, ROOM.opening + 0.07]} />
      </mesh>

      {/* the room's name over the doorway */}
      <group position={[x0 - side * 0.03, ROOM.openingHeight + 0.36, z]} rotation={face}>
        <mesh material={m.plaque}>
          <planeGeometry args={[2.3, 0.36]} />
        </mesh>
        <Text font="/fonts/cinzel-600.ttf" fontSize={0.15} letterSpacing={0.12} position={[0, 0, 0.01]} anchorX="center" anchorY="middle" color="#f3e8d6">
          {ROOMS[i].title.toUpperCase()}
        </Text>
      </group>
    </group>
  );
}

/** Ceiling light panels down the corridor: bright enough to glow under the bloom. */
function Lights({ m }) {
  const zs = [];
  for (let z = HALL.start - 2; z > HALL.end + 1; z -= 3.2) zs.push(z);
  return zs.map((z) => (
    <mesh key={z} material={m.panel} position={[0, HALL.height - 0.015, z]} rotation-x={Math.PI / 2}>
      <planeGeometry args={[1.3, 0.34]} />
    </mesh>
  ));
}

function Plants() {
  const { scene } = useGLTF(MODEL('potted_plant_02'));
  const pots = useMemo(
    () =>
      ROOMS.map((_, i) => {
        const o = scene.clone(true);
        // on the wall opposite each doorway: behind the camera while it looks into that room
        o.position.set(-roomSide(i) * (HALL.halfWidth - 0.35), 0, roomZ(i));
        o.scale.setScalar(1.8);
        o.rotation.y = i * 1.7;
        return o;
      }),
    [scene]
  );
  return pots.map((o, i) => <primitive key={i} object={o} />);
}

/**
 * The far end: a full-height window onto the campus, with the view a little way beyond it for depth.
 * Only upright mullions: a crossbar sat right behind the closing title.
 */
function EndWindow({ m }) {
  const viewH = 13;
  const z = HALL.end;
  return (
    <group>
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.wall} position={[s * (HALL.halfWidth + 0.06), HALL.height / 2, z]}>
          <boxGeometry args={[0.24, HALL.height, 0.2]} />
        </mesh>
      ))}
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} material={m.frame} position={[x, HALL.height / 2, z]}>
          <boxGeometry args={[0.06, HALL.height, 0.08]} />
        </mesh>
      ))}
      <Photo src={VIEW.src} w={viewH * VIEW.aspect} h={viewH} position={[0, 1.2, z - 9]} />
    </group>
  );
}

export default function InteriorWalk() {
  const m = useMaterials();
  const { gl, scene, camera } = useThree();

  // the photos arrive after the gate is ready: build their shaders now, not on the first frame inside
  useEffect(() => {
    gl.compile(scene, camera);
  }, [gl, scene, camera]);

  const length = HALL.start - HALL.end;
  const mid = (HALL.start + HALL.end) / 2;
  return (
    <group position={INTERIOR_ORIGIN}>
      <mesh material={m.floor} rotation-x={-Math.PI / 2} position={[0, 0, mid]}>
        <planeGeometry args={[HALL.halfWidth * 2, length]} />
      </mesh>
      <mesh material={m.ceiling} rotation-x={Math.PI / 2} position={[0, HALL.height, mid]}>
        <planeGeometry args={[HALL.halfWidth * 2, length]} />
      </mesh>
      <mesh material={m.wall} position={[0, HALL.height / 2, HALL.start]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[HALL.halfWidth * 2, HALL.height]} />
      </mesh>
      <SideWall side={-1} m={m} />
      <SideWall side={1} m={m} />
      {ROOMS.map((_, i) => (
        <Room key={i} i={i} m={m} />
      ))}
      <Lights m={m} />
      <Plants />
      <EndWindow m={m} />
    </group>
  );
}
