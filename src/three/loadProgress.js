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
 *
 * Return visits: once this browser has prepared every scene, its files are in the HTTP cache, and
 * rebuilding the later chapters takes a second or two each with nothing to download. Making the
 * visitor watch that on every refresh (9 s measured) buys nothing, so on later visits only the gate,
 * the screen they actually see first, is waited for; the warm-up builds the rest in the background.
 */
export const STAGES = [
  { id: 'top', label: 'Entrance gate', weight: 40 },
  { id: 'campus', label: 'Campus', weight: 15 },
  { id: 'library', label: 'Library', weight: 15 },
  { id: 'sports', label: 'Stadium', weight: 15 },
  { id: 'convocation', label: 'Convocation hall', weight: 15 }
];

const PREPARED_KEY = 'dypu:3d-prepared';

function storage() {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null; // storage blocked (private modes, strict cookie settings): every visit is a first visit
  }
}

/** Has this browser prepared every scene before? */
// The version of the site this page belongs to (vite.config.js, buildId). The browser remembers which
// version it last prepared fully; a new version is prepared again, under the loading screen.
const BUILD = (typeof document !== 'undefined' && document.querySelector('meta[name="dypu-build"]')?.content) || 'dev';

export const preparedBefore = () => storage()?.getItem(PREPARED_KEY) === BUILD;

const stages = Object.fromEntries(STAGES.map((s) => [s.id, { download: 0, built: false, skipped: false }]));
// what the loading screen waits for: every scene the first time, only the gate after that
const required = preparedBefore() ? STAGES.filter(({ id }) => id === 'top') : STAGES;
const requiredWeight = required.reduce((sum, { weight }) => sum + weight, 0);
let state = { progress: 0, done: false, label: STAGES[0].label };
const listeners = new Set();
const complete = (id) => stages[id].built || stages[id].skipped;

function recompute() {
  let total = 0;
  for (const { id, weight } of required) {
    const s = stages[id];
    const fraction = complete(id) ? 1 : Math.min(1, s.download) * 0.8;
    total += weight * fraction;
  }
  total = (total / requiredWeight) * 100;
  const done = required.every(({ id }) => complete(id));
  const current = required.find(({ id }) => !complete(id));
  const progress = done ? 100 : Math.min(99, Math.max(state.progress, Math.floor(total)));
  // remember once every scene, not only the required ones, has been prepared in this browser
  if (STAGES.every(({ id }) => stages[id].built)) storage()?.setItem(PREPARED_KEY, BUILD);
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
