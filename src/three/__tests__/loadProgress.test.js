import { beforeEach, describe, expect, it, vi } from 'vitest';

let mod;
beforeEach(async () => {
  localStorage.clear(); // a first visit unless a test says otherwise
  vi.resetModules(); // fresh progress state for each test
  mod = await import('../loadProgress.js');
});
describe('3D preparation progress', () => {
  it('reaches 100 only when every scene is ready, and never goes back', () => {
    const seen = [];
    const { reportStage, reportLoading, STAGES, getLoadProgress } = mod;
    const push = () => seen.push(getLoadProgress().progress);

    reportLoading({ progress: 60 });
    push();
    reportLoading({ progress: 10 }); // a new batch restarts the manager's count
    push();
    reportStage('top', { built: true });
    push();
    for (const { id } of STAGES.slice(1, -1)) {
      reportStage(id, { download: 1 });
      push();
      reportStage(id, { built: true });
      push();
    }
    reportStage('convocation', { download: 1 });
    push();
    expect(getLoadProgress()).toMatchObject({ done: false, label: 'Convocation hall' });
    expect(Math.max(...seen)).toBeLessThan(100);
    reportStage('convocation', { built: true });
    push();

    expect(getLoadProgress()).toMatchObject({ progress: 100, done: true, label: 'Ready' });
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
  });

  it('counts scenes the device does not prepare ahead (Data Saver) as complete', () => {
    const { reportStage, getLoadProgress } = mod;
    reportStage('top', { built: true });
    for (const id of ['campus', 'library', 'sports', 'convocation']) reportStage(id, { skipped: true });
    expect(getLoadProgress()).toMatchObject({ progress: 100, done: true });
  });

  it('counts scenes the device does not prepare ahead (Data Saver) as complete, without marking them prepared', () => {
    const { reportStage, preparedBefore } = mod;
    reportStage('top', { built: true });
    for (const id of ['campus', 'library', 'sports', 'convocation']) reportStage(id, { skipped: true });
    expect(preparedBefore()).toBe(false);
  });

  it('on a return visit waits only for the gate, while the rest still build in the background', async () => {
    for (const { id } of mod.STAGES) mod.reportStage(id, { built: true });
    expect(mod.preparedBefore()).toBe(true);

    vi.resetModules(); // the next page load in the same browser
    const again = await import('../loadProgress.js');
    again.reportLoading({ progress: 50 });
    expect(again.getLoadProgress()).toMatchObject({ progress: 40, done: false, label: 'Entrance gate' });
    again.reportStage('top', { built: true });
    expect(again.getLoadProgress()).toMatchObject({ progress: 100, done: true, label: 'Ready' });
  });
});
