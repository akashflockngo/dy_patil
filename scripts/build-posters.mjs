// Captures the first frame of each 3D chapter as the still shown while that chapter loads (or when
// WebGL is unavailable), so the switch from still to live scene is invisible and no campus photo has
// to stand in for a scene (each photo on the site is used in one place only).
//
//   npm run build && node scripts/build-posters.mjs
//
// Writes public/media/posters/<section>.webp. Run it again after changing a scene's look or camera,
// then rebuild. Local only: it serves dist/ itself and drives Chromium with the GPU on.
/* global window, document, Image -- page.evaluate callbacks run in the browser */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { ENTER_AT, GATE_SCREENS } from '../src/features/hero/heroTimeline.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public', 'media', 'posters');
const PORT = 4188;
const SECTIONS = ['top', 'campus', 'library', 'sports'];

const server = spawn(process.execPath, [path.join(root, 'scripts', 'serve-dist.mjs'), String(PORT)], { stdio: 'ignore' });
const stop = () => server.kill();
process.on('exit', stop);

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`http://localhost:${PORT}/`)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('dist server did not start: run npm run build first');
}

// WebP is about 40% lighter than JPEG for these frames; the browser encodes it, so no image tool is needed
async function toWebp(png) {
  const data = await encoder.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    c.getContext('2d').drawImage(img, 0, 0);
    const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.72));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (const x of bytes) s += String.fromCharCode(x);
    return btoa(s);
  }, png.toString('base64'));
  return Buffer.from(data, 'base64');
}

/** Scrolls to y, waits for the scene there, and saves only its canvas as posters/<name>.webp. */
async function capture(page, id, name, y, settleMs = 1500) {
  await page.evaluate((to) => (window.__lenis ? window.__lenis.scrollTo(to, { immediate: true, force: true }) : window.scrollTo(0, to)), y);
  const wrap = page.locator(`#${id} .canvas-wrap`).first();
  await wrap.waitFor();
  await page.waitForFunction((s) => document.querySelector(`#${s} .canvas-wrap`)?.dataset.ready === 'true', id, { timeout: 60000 });
  await page.waitForTimeout(settleMs); // let textures settle and the fallback fade out
  // only the scene: hide the copy, shades and the old still painted over it
  const style = await page.addStyleTag({
    content: `* { visibility: hidden !important; transition: none !important; } #${id} .canvas-wrap canvas { visibility: visible !important; } .canvas-fallback { display: none !important; }`
  });
  await page.waitForTimeout(300);
  // a clip of the page, not an element shot: a scene that keeps animating never counts as "stable"
  const box = await wrap.locator('canvas').first().boundingBox();
  const vp = page.viewportSize();
  const clip = { x: box.x, y: box.y, width: Math.min(box.width, vp.width), height: Math.min(box.height, vp.height) };
  let png;
  for (let attempt = 1; ; attempt++) {
    try {
      png = await page.screenshot({ type: 'png', clip, timeout: 60000 });
      break;
    } catch (err) {
      if (attempt === 3) throw err; // a busy GPU can stall one capture; try again
    }
  }
  await style.evaluate((el) => el.remove());
  const file = path.join(out, `${name}.webp`);
  fs.writeFileSync(file, await toWebp(png));
  console.log(`posters/${name}.webp  ${Math.round(fs.statSync(file).size / 1024)} KB`);
}

async function openHome(viewport) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  // stills at full resolution: the scenes' resolution governor would lower it on a busy GPU
  await page.addInitScript(() => (window.__fullResolution = true));
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForSelector('html[data-loaded]', { timeout: 120000 });
  return page;
}

// the first frame inside the building, just after the gate: the hero crossfades into it (.hero-veil),
// one for wide screens and one for screens held upright (the walk uses a wider lens there)
const walkStart = (page) => page.evaluate(([screens, at]) => screens * window.innerHeight * at, [GATE_SCREENS, ENTER_AT + 0.002]);

await waitForServer();
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const encoder = await browser.newPage();

const page = await openHome({ width: 1600, height: 900 });
for (const id of SECTIONS) {
  const top = await page.evaluate((s) => document.getElementById(s).getBoundingClientRect().top + window.scrollY, id);
  await capture(page, id, id, top);
}
await capture(page, 'top', 'walk', await walkStart(page), 4000);

const tall = await openHome({ width: 720, height: 1280 });
await capture(tall, 'top', 'walk-tall', await walkStart(tall), 4000);

await browser.close();
stop();
