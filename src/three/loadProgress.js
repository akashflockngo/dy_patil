import { useSyncExternalStore } from 'react';

/**
 * Preparation progress of the home page's 3D scenes, for the loading screen. Free of three.js so the
 * loading screen can show before the 3D libraries arrive.
 *
 * Each scene is a stage with a weight. A stage's files downloading counts for 80% of it, and the scene
 * having been built and drawn once for the last 20%. The total only moves forward and is held at 99
 * until every stage is complete, so 100% always means "everything is ready".
 *
 * - The entrance gate is fed by three's loading manager (three/trackLoading.js) and by its canvas
 *   reporting its first frame.
 * - The later chapters are fed by the background warm-up (three/warmup.js). A stage the device
 *   deliberately does not prepare ahead (Data Saver, 2G) is marked skipped and counts as complete.
 */
export const STAGES = [
  { id: 'top', label: 'Entrance gate', weight: 40 },
  { id: 'campus', label: 'Campus', weight: 15 },
  { id: 'library', label: 'Library', weight: 15 },
  { id: 'sports', label: 'Stadium', weight: 15 },
  { id: 'convocation', label: 'Convocation hall', weight: 15 }
];

const stages = Object.fromEntries(STAGES.map((s) => [s.id, { download: 0, built: false, skipped: false }]));
let state = { progress: 0, done: false, label: STAGES[0].label };
const listeners = new Set();

function recompute() {
  let total = 0;
  for (const { id, weight } of STAGES) {
    const s = stages[id];
    const fraction = s.built || s.skipped ? 1 : Math.min(1, s.download) * 0.8;
    total += weight * fraction;
  }
  const done = STAGES.every(({ id }) => stages[id].built || stages[id].skipped);
  const current = STAGES.find(({ id }) => !(stages[id].built || stages[id].skipped));
  const progress = done ? 100 : Math.min(99, Math.max(state.progress, Math.floor(total)));
  if (progress === state.progress && done === state.done && (current?.label ?? 'Ready') === state.label) return;
  state = { progress, done, label: current?.label ?? 'Ready' };
  listeners.forEach((l) => l());
}

/** Updates one stage: { download: 0..1 } and/or { built: true } or { skipped: true }. */
export function reportStage(id, patch) {
  const s = stages[id];
  if (!s) return;
  if (patch.download != null) s.download = Math.max(s.download, patch.download);
  if (patch.built) s.built = true;
  if (patch.skipped) s.skipped = true;
  recompute();
}

/** From three's loading manager; until the gate has drawn, the files in flight are the gate's. */
export function reportLoading({ progress }) {
  if (!stages.top.built && progress != null) reportStage('top', { download: progress / 100 });
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => state;

/** The current progress, outside React (tests, scripts). */
export const getLoadProgress = snapshot;

export function useLoadProgress() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
