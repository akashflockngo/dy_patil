import { band, clamp, lerp } from '../../utils/math.js';

/**
 * The walk through the academic building that follows the gate. Each room off the corridor shows a
 * real photograph taken on the campus, so every person in it is a D Y Patil student, not a model.
 * The photographs are from the university's own school pages and library; none is shown anywhere else
 * on the site (the Labs section keeps its own).
 *
 * Shared by the 3D scene (geometry and camera) and the hero section (the caption for the room in view),
 * and a pure function of scroll, so the walk reverses exactly when the visitor scrolls back up.
 */
export const ROOMS = [
  { src: '/media/walk/architecture-studio.jpg', aspect: 1280 / 720, title: 'Architecture Studio', text: 'Architecture students with their building models in the design studio.' },
  { src: '/media/walk/pharmacy-lab.jpg', aspect: 1280 / 720, title: 'Pharmacy Lab', text: 'Pharmacy students at work in the laboratory.' },
  { src: '/media/walk/computing-class.jpg', aspect: 1280 / 814, title: 'Computing Classroom', text: 'A computer applications class in one of the academic blocks.' },
  { src: '/media/walk/law-study.jpg', aspect: 1400 / 1050, title: 'School of Law', text: 'Law students studying together with a member of faculty.' },
  { src: '/media/library/lib3.jpg', aspect: 800 / 725, title: 'Central Library', text: 'Books, research journals, magazines and reports on open shelves.' },
  { src: '/media/library/lib2.jpg', aspect: 800 / 725, title: 'Newspapers', text: 'The day’s newspapers on reading stands, with clippings kept for reference.' }
];

/** the view at the end of the corridor */
export const VIEW = { src: '/media/campus/c6.jpg', aspect: 1600 / 1050 };

// corridor, in metres, in the walk's own space (the scene places it far from the gate)
export const HALL = { halfWidth: 2.4, height: 3.4, start: 6, end: -50 };
export const ROOM = { depth: 3.4, height: 3.2, photoHeight: 3.0, opening: 3.2, openingHeight: 2.7 };
const FIRST_ROOM_Z = -4;
const ROOM_GAP = 7.5;

/** -1: room on the left, 1: on the right */
export const roomSide = (i) => (i % 2 === 0 ? -1 : 1);
export const roomZ = (i) => FIRST_ROOM_Z - i * ROOM_GAP;
/** room width follows its photograph, which fills the back wall */
export const roomWidth = (i) => Math.max(ROOM.opening + 0.4, ROOM.photoHeight * ROOMS[i].aspect);

// When the camera arrives at and leaves each room (share of the walk); it lingers in between.
const ARRIVE_FROM = 0.06;
const ROOM_STEP = 0.135;
const LINGER = 0.06;
export const roomTimes = (i) => {
  const arrive = ARRIVE_FROM + i * ROOM_STEP;
  return { arrive, leave: arrive + LINGER };
};

/**
 * The walk phase of the hero (0..1) as progress along the walk. It starts once the dissolve from the
 * gate has cleared (veilAt in heroTimeline.js), so the camera stands still on the frame the dissolve
 * shows; the end holds under the closing title.
 */
export const WALK_FROM = 0.115;
export const walkAt = (film) => clamp((film - WALK_FROM) / (0.84 - WALK_FROM));

/** Which room the caption should name, and how strongly (0..1) at this point of the walk. */
export function roomInView(w) {
  let index = -1;
  let strength = 0;
  ROOMS.forEach((_, i) => {
    const { arrive, leave } = roomTimes(i);
    const s = band(w, arrive - 0.045, arrive, leave, leave + 0.045);
    if (s > strength) {
      strength = s;
      index = i;
    }
  });
  return { index, strength };
}

function buildKeys() {
  const keys = [{ t: 0, kind: 'ahead', p: [0, 1.66, HALL.start - 2], l: [0, 1.6, -18] }];
  ROOMS.forEach((_, i) => {
    const s = roomSide(i);
    const z = roomZ(i);
    const back = s * (HALL.halfWidth + ROOM.depth);
    const { arrive, leave } = roomTimes(i);
    // step towards the doorway and look in; drift a little closer while lingering
    keys.push({ t: arrive, kind: 'room', p: [s * 0.75, 1.62, z + 1.25], l: [back, 1.55, z - 0.1] });
    keys.push({ t: leave, kind: 'room', p: [s * 1.05, 1.6, z + 0.75], l: [back, 1.55, z - 0.25] });
    // back to the middle of the corridor, looking ahead to the next doorways, before the next room
    const next = i + 1 < ROOMS.length ? roomTimes(i + 1).arrive : 1;
    keys.push({ t: (leave + next) / 2, kind: 'ahead', p: [0, 1.66, z - ROOM_GAP * 0.42], l: [0, 1.62, z - ROOM_GAP * 0.42 - 16] });
  });
  keys.push({ t: 1, kind: 'ahead', p: [0, 1.7, HALL.end + 4], l: [0, 2.1, HALL.end - 30] });
  return keys;
}
const KEYS = buildKeys();

const angles = (k) => {
  const dx = k.l[0] - k.p[0];
  const dy = k.l[1] - k.p[1];
  const dz = k.l[2] - k.p[2];
  return { yaw: Math.atan2(dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
};
const KEY_ANGLES = KEYS.map(angles);
const smoothstep = (u) => u * u * (3 - 2 * u);

/**
 * Camera position and look-at point (walk space) at walk progress w. The heading turns between keys
 * as an angle, not by sliding the look-at point, so turning from a room back to the corridor sweeps
 * round smoothly instead of staring at the wall in between.
 */
export function walkCamera(w) {
  let i = 0;
  while (i < KEYS.length - 2 && w > KEYS[i + 1].t) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const u = clamp((w - a.t) / (b.t - a.t));
  const e = smoothstep(u);
  const p = a.p.map((v, k) => lerp(v, b.p[k], e));
  // leaving a room, face back down the corridor early; heading for one, keep looking ahead and turn in late
  let turn = e;
  if (a.kind === 'room' && b.kind === 'ahead') turn = smoothstep(Math.min(1, u * 1.9));
  else if (a.kind === 'ahead' && b.kind === 'room') turn = smoothstep(Math.max(0, (u - 0.45) / 0.55));
  const yaw = lerp(KEY_ANGLES[i].yaw, KEY_ANGLES[i + 1].yaw, turn);
  const pitch = lerp(KEY_ANGLES[i].pitch, KEY_ANGLES[i + 1].pitch, turn);
  const c = Math.cos(pitch);
  return { p, l: [p[0] + Math.sin(yaw) * c * 10, p[1] + Math.sin(pitch) * 10, p[2] - Math.cos(yaw) * c * 10] };
}
