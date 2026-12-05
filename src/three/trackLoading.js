import { DefaultLoadingManager } from 'three';
import { reportLoading } from './loadProgress.js';

// Imported for its side effect by every module that starts 3D downloads, before they start.
// Chains to any handler already installed (drei installs its own when it loads).
if (!DefaultLoadingManager.__dypuTracked) {
  DefaultLoadingManager.__dypuTracked = true;
  const prev = {
    onStart: DefaultLoadingManager.onStart,
    onProgress: DefaultLoadingManager.onProgress,
    onLoad: DefaultLoadingManager.onLoad,
    onError: DefaultLoadingManager.onError
  };
  const pct = (loaded, total) => (total > 0 ? Math.min(100, (loaded / total) * 100) : 0);
  DefaultLoadingManager.onStart = (url, loaded, total) => {
    reportLoading({ active: true, progress: pct(loaded, total) });
    prev.onStart?.(url, loaded, total);
  };
  DefaultLoadingManager.onProgress = (url, loaded, total) => {
    reportLoading({ active: loaded < total, progress: pct(loaded, total) });
    prev.onProgress?.(url, loaded, total);
  };
  DefaultLoadingManager.onLoad = () => {
    reportLoading({ active: false, progress: 100 });
    prev.onLoad?.();
  };
  DefaultLoadingManager.onError = (url) => {
    prev.onError?.(url);
  };
}
