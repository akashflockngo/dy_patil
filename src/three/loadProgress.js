import { useSyncExternalStore } from 'react';

/**
 * Download progress of the 3D assets, for the preloader. Free of three.js so the preloader can show
 * before the 3D libraries arrive; three/trackLoading.js feeds it from three's loading manager.
 */
let state = { progress: 0, active: false };
const listeners = new Set();

export function reportLoading(next) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => state;

export function useLoadProgress() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
