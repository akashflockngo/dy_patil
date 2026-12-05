// Checks the built site (dist/) and the media folder against quality/budgets.json.
// Run after `npm run build`:  npm run check:budgets      (exits 1 if any budget is broken)
// Runtime budgets (CLS, LCP, responsiveness, accessibility, 3D, hero film) are checked by the
// Playwright suite in tests/e2e, against the same file.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, relative } from 'node:path';

const budgets = JSON.parse(readFileSync('quality/budgets.json', 'utf8')).build;
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const kb = (n) => Math.round(n / 1024);
const gz = (file) => gzipSync(readFileSync(file)).length;
const rel = (f) => relative('.', f).replace(/\\/g, '/');

const results = [];
const check = (name, actual, limit, unit = 'KB', detail = '') =>
  results.push({ name, actual, limit, unit, ok: actual <= limit, detail });

// 1. JavaScript and CSS the first screen needs (everything index.html references directly)
const html = readFileSync('dist/index.html', 'utf8');
const entry = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)].map((m) => join('dist', m[1]));
const entryJs = entry.filter((f) => f.endsWith('.js'));
const entryCss = entry.filter((f) => f.endsWith('.css'));
check('Initial JavaScript (gzip)', kb(entryJs.reduce((s, f) => s + gz(f), 0)), budgets.initialJsGzipKB, 'KB', entryJs.map(rel).join(', '));
check('Initial CSS (gzip)', kb(entryCss.reduce((s, f) => s + gz(f), 0)), budgets.initialCssGzipKB);

// 2. Each lazily loaded chunk (3D chapters)
const chunks = walk('dist/assets').filter((f) => f.endsWith('.js') && !entry.includes(f));
const biggest = chunks.map((f) => ({ f, size: gz(f) })).sort((a, b) => b.size - a.size)[0];
if (biggest) check('Largest lazy chunk (gzip)', kb(biggest.size), budgets.lazyChunkGzipKB, 'KB', rel(biggest.f));

// 3. Prerendered HTML (content visible before JavaScript runs)
check('index.html (gzip)', kb(gz('dist/index.html')), budgets.htmlGzipKB);

// 4. Media
const media = walk('public/media');
const images = media.filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f));
const bigImages = images.filter((f) => statSync(f).size > budgets.imageMaxKB * 1024);
check('Images over the per-image limit', bigImages.length, 0, 'files', bigImages.map((f) => `${rel(f)} ${kb(statSync(f).size)}KB`).join(', '));
const videos = media.filter((f) => /\.(mp4|webm|bin)$/i.test(f));
const bigVideos = videos.filter((f) => statSync(f).size > budgets.videoMaxKB * 1024);
check('Videos / film packs over the per-file limit', bigVideos.length, 0, 'files', bigVideos.map((f) => `${rel(f)} ${kb(statSync(f).size)}KB`).join(', '));
const textures = walk('public').filter((f) => /textures|hdri|models/.test(f.replace(/\\/g, '/')));
check('3D assets total (textures, HDRI, models)', kb(textures.reduce((s, f) => s + statSync(f).size, 0)), budgets.threeAssetsTotalKB);

let failed = 0;
for (const r of results) {
  if (!r.ok) failed += 1;
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name.padEnd(44)} ${String(r.actual).padStart(6)} / ${r.limit} ${r.unit}${r.detail && !r.ok ? `\n      ${r.detail}` : ''}`);
}
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
