// Measures how smoothly the home page scrolls, the way a visitor scrolls it: wheel steps all the way
// down and back up, in a real, visible Chrome (headless browsers mis-time GPU work; see QUALITY.md, rule 9).
//
//   npm run build && node scripts/measure-scroll.mjs [desktop|phone|both]
//
// For every frame it records how long it took and which section filled the middle of the screen, and
// for each slow frame (over 50 ms) the script that held it (Long Animation Frames API). Prints, per
// section: frames, median and 95th-percentile frame time, and the share of frames that missed 60 fps
// by a whole frame or more (over 25 ms), then the worst offenders. Local only.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

/* global window, document, requestAnimationFrame -- page.evaluate callbacks run in the browser */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4191;
const which = process.argv[2] || 'both';

const PROFILES = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, cpu: 1, step: 120 },
  // a mid-range phone: touch-sized screen, high-density display, CPU slowed four times
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, cpu: 4, step: 90 }
};

const server = spawn(process.execPath, [path.join(root, 'scripts', 'serve-dist.mjs'), String(PORT)], { stdio: 'ignore' });
process.on('exit', () => server.kill());
for (let i = 0; i < 50; i++) {
  try {
    if ((await fetch(`http://localhost:${PORT}/`)).ok) break;
  } catch {
    /* not up yet */
  }
  await new Promise((r) => setTimeout(r, 200));
}

const browser = await chromium.launch({
  channel: process.env.CH || 'chrome',
  headless: false,
  args: ['--enable-gpu', '--ignore-gpu-blocklist']
});

async function run(name) {
  const { cpu, step, ...opts } = PROFILES[name];
  const context = await browser.newContext(opts);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForSelector('.preloader.done', { state: 'attached', timeout: 120000 });
  // a visitor scrolls once the background preparation of the later chapters has finished
  await page.waitForFunction(() => window.localStorage.getItem('dypu:3d-prepared') === document.querySelector('meta[name="dypu-build"]')?.content, null, { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(3000);
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });

  await page.evaluate(() => {
    const frames = [];
    const slow = [];
    const sectionNow = () => {
      const mid = window.innerHeight / 2;
      for (const s of document.querySelectorAll('main section, footer')) {
        const r = s.getBoundingClientRect();
        if (r.top <= mid && r.bottom >= mid) return s.id || s.getAttribute('aria-label') || s.className.split(' ')[0] || s.tagName;
      }
      return '?';
    };
    let last = performance.now();
    const tick = (t) => {
      frames.push({ dt: t - last, at: sectionNow(), y: window.scrollY, dir: window.__dir || 0 });
      last = t;
      if (window.__measuring) requestAnimationFrame(tick);
    };
    window.__measuring = true;
    requestAnimationFrame(tick);
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          const top = [...(e.scripts || [])].sort((a, b) => b.duration - a.duration)[0];
          slow.push({
            ms: Math.round(e.duration),
            at: sectionNow(),
            blocking: Math.round(e.blockingDuration || 0),
            render: Math.round(e.renderStart ? (e.styleAndLayoutStart || e.startTime + e.duration) - e.renderStart : 0),
            layout: Math.round(e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0),
            scripts: Math.round([...(e.scripts || [])].reduce((t, x) => t + x.duration, 0)),
            canvases: document.querySelectorAll('canvas').length,
            y: Math.round(window.scrollY),
            dir: window.__dir || 0,
            script: top ? `${(top.sourceFunctionName || top.invoker || '?').slice(0, 60)} @ ${(top.sourceURL || '').split('/').pop()} ${Math.round(top.duration)}ms` : ''
          });
        }
      }).observe({ type: 'long-animation-frame', buffered: false });
    } catch {
      /* no LoAF in this browser */
    }
    window.__perf = { frames, slow };
  });

  await page.mouse.move(opts.viewport.width / 2, opts.viewport.height / 2);
  const max = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  // steady wheel steps, about one every 50 ms (a brisk but ordinary scroll), down then up
  for (const dir of [1, -1]) {
    await page.evaluate((d) => (window.__dir = d), dir);
    for (let i = 0; ; i++) {
      await page.mouse.wheel(0, dir * step);
      await page.waitForTimeout(50);
      const y = await page.evaluate(() => window.scrollY);
      if ((dir > 0 && y >= max - 2) || (dir < 0 && y <= 2) || i > 4000) break;
    }
    await page.waitForTimeout(1500);
  }

  const { frames, slow } = await page.evaluate(() => {
    window.__measuring = false;
    return window.__perf;
  });
  await context.close();

  const by = new Map();
  for (const f of frames.slice(1)) {
    if (!by.has(f.at)) by.set(f.at, []);
    by.get(f.at).push(f.dt);
  }
  const pct = (a, p) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
  const row = (label, a) =>
    `${label.padEnd(30)} ${String(a.length).padStart(6)} ${pct(a, 0.5).toFixed(1).padStart(7)} ${pct(a, 0.95).toFixed(1).padStart(7)} ${((100 * a.filter((d) => d > 25).length) / a.length).toFixed(1).padStart(7)}% ${Math.max(...a).toFixed(0).padStart(6)}`;
  console.log(`\n== ${name} (CPU x${cpu})`);
  console.log(`${'section'.padEnd(30)} ${'frames'.padStart(6)} ${'median'.padStart(7)} ${'p95'.padStart(7)} ${'>25ms'.padStart(8)} ${'worst'.padStart(6)}`);
  for (const [at, a] of by) row(at, a) && console.log(row(at, a));
  console.log(row('ALL', frames.slice(1).map((f) => f.dt)));
  const half = (d) => frames.slice(1).filter((f) => f.dir === d).map((f) => f.dt);
  if (half(1).length && half(-1).length) {
    console.log(row('  going down', half(1)));
    console.log(row('  going up', half(-1)));
  }
  const worst = slow.sort((a, b) => b.ms - a.ms).slice(0, 12);
  if (worst.length) {
    console.log(`\nslowest frames (${slow.length} over 50 ms):`);
    for (const s of worst)
      console.log(
        `  ${String(s.ms).padStart(5)} ms  ${s.at.slice(0, 22).padEnd(22)} scripts ${String(s.scripts).padStart(5)}  rAF ${String(s.render).padStart(4)}  style+layout ${String(s.layout).padStart(4)}  canvases ${s.canvases}  ${s.dir > 0 ? 'down' : 'up'} y=${s.y}  ${s.script}`
      );
  }
}

for (const name of which === 'both' ? ['desktop', 'phone'] : [which]) await run(name);
await browser.close();
process.exit(0);
