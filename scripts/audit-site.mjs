// Automated SEO / security / quality audit of the production build.
//
//   npm run build && npm run audit:site
//
// Serves dist/ locally with the headers from public/_headers (so the CSP is enforced the way the
// host will enforce it), then checks the static HTML and drives headless Chrome over CDP.
// Runs only against this local copy. Set CHROME_PATH if Chrome is not in a standard location.
// Exit code is 1 when any check FAILs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { headersFor as headersForPath, parseHeadersFile, startDistServer } from './serve-dist.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const results = [];
const record = (status, area, check, detail = '') => results.push({ status, area, check, detail });
const pass = (a, c, d) => record('PASS', a, c, d);
const warn = (a, c, d) => record('WARN', a, c, d);
const fail = (a, c, d) => record('FAIL', a, c, d);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html not found. Run `npm run build` first.');
  process.exit(1);
}

// ---------- header config (what the host will send) ----------
const headerRules = parseHeadersFile(path.join(root, 'public', '_headers'));
const headersFor = (urlPath) => headersForPath(urlPath, headerRules);

const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
const vercelAll = Object.fromEntries(
  (vercel.headers.find((h) => h.source === '/(.*)')?.headers || []).map((h) => [h.key, h.value])
);
const netlifyAll = headersFor('/');
for (const [name, conf] of [['vercel.json', vercelAll], ['public/_headers', netlifyAll]]) {
  const csp = conf['Content-Security-Policy'] || '';
  if (!csp) fail('security', `${name}: Content-Security-Policy`, 'missing');
  else {
    const scriptSrc = (csp.match(/script-src ([^;]+)/) || [])[1] || '';
    if (/'unsafe-inline'|'unsafe-eval'/.test(scriptSrc)) fail('security', `${name}: CSP script-src`, scriptSrc);
    else pass('security', `${name}: CSP script-src`, scriptSrc);
    for (const d of ["object-src 'none'", "base-uri 'self'", 'frame-ancestors']) {
      csp.includes(d) ? pass('security', `${name}: CSP ${d.split(' ')[0]}`) : fail('security', `${name}: CSP ${d}`, 'missing');
    }
  }
  for (const h of ['Strict-Transport-Security', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) {
    conf[h] ? pass('security', `${name}: ${h}`) : fail('security', `${name}: ${h}`, 'missing');
  }
}
if (JSON.stringify(vercelAll['Content-Security-Policy']) !== JSON.stringify(netlifyAll['Content-Security-Policy'])) {
  warn('security', 'CSP identical in vercel.json and _headers', 'they differ');
} else pass('security', 'CSP identical in vercel.json and _headers');
if (vercel.rewrites?.some((r) => r.source === '/(.*)')) warn('seo', 'Unknown URLs return 404', 'catch-all rewrite serves index.html with 200');
else pass('seo', 'No catch-all rewrite (unknown URLs can 404)');

// ---------- build output ----------
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const distFiles = walk(dist);
const maps = distFiles.filter((f) => f.endsWith('.map'));
maps.length ? fail('security', 'No source maps in dist', `${maps.length} .map files`) : pass('security', 'No source maps in dist');
const secretPattern = /(sk_live_[0-9a-z]{10,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|ghp_[0-9A-Za-z]{30,}|AIza[0-9A-Za-z_-]{35})/;
const leaky = distFiles.filter((f) => /\.(js|html|css|json|txt)$/.test(f) && secretPattern.test(fs.readFileSync(f, 'utf8')));
leaky.length
  ? fail('security', 'No secret-like strings in dist', leaky.map((f) => path.relative(dist, f)).join(', ')) // names only, never values
  : pass('security', 'No secret-like strings in dist');

// ---------- local server ----------
const { server, origin } = await startDistServer();

// ---------- static HTML (what a crawler without JS receives) ----------
const get = async (p) => {
  const r = await fetch(origin + p);
  return { status: r.status, text: await r.text() };
};
const home = await get('/');
home.status === 200 ? pass('seo', 'GET / returns 200') : fail('seo', 'GET / returns 200', String(home.status));
const html = home.text;
const attr = (re) => (html.match(re) || [])[1];
const title = attr(/<title>([^<]*)<\/title>/);
title && title.length <= 70 ? pass('seo', 'Title present, <= 70 chars', `${title.length}: ${title}`) : warn('seo', 'Title length', String(title));
const desc = attr(/<meta\s+name="description"\s+content="([^"]*)"/);
desc && desc.length >= 70 && desc.length <= 230 ? pass('seo', 'Meta description length', String(desc.length)) : warn('seo', 'Meta description length', String(desc?.length));
const canonical = attr(/<link rel="canonical" href="([^"]*)"/);
canonical && /^https:\/\//.test(canonical) && !canonical.includes('__') ? pass('seo', 'Canonical is absolute https', canonical) : fail('seo', 'Canonical', String(canonical));
const ogUrl = attr(/property="og:url" content="([^"]*)"/);
ogUrl === canonical ? pass('seo', 'og:url matches canonical') : fail('seo', 'og:url matches canonical', `${ogUrl} vs ${canonical}`);
html.includes('__SITE_URL__') || html.includes('__ROBOTS__') ? fail('seo', 'Build placeholders replaced') : pass('seo', 'Build placeholders replaced');
const robotsMeta = attr(/<meta name="robots" content="([^"]*)"/);
const indexable = robotsMeta && !robotsMeta.includes('noindex');
record(indexable ? 'PASS' : 'WARN', 'seo', 'Robots meta', `${robotsMeta}${indexable ? '' : ' (build with VITE_INDEXABLE=true for production)'}`);
const rootHtml = (html.match(/<div id="root">([\s\S]*)<\/div>\s*<\/body>/) || [])[1] || '';
rootHtml.length > 5000 ? pass('seo', 'Content prerendered into HTML', `${(rootHtml.length / 1024).toFixed(1)} KiB`) : fail('seo', 'Content prerendered into HTML', 'root is empty: crawlers without JS see nothing');
const h1s = (rootHtml.match(/<h1[\s>]/g) || []).length;
h1s === 1 ? pass('seo', 'Exactly one <h1> in static HTML') : fail('seo', 'Exactly one <h1> in static HTML', String(h1s));
const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
for (const [, json] of ld) {
  try {
    const data = JSON.parse(json);
    pass('seo', `JSON-LD parses (${data['@type']})`);
    if (data.aggregateRating || data.review) warn('seo', 'JSON-LD has ratings/reviews', 'verify these are real and visible');
    if (JSON.stringify(data).includes('__')) fail('seo', 'JSON-LD placeholders replaced');
  } catch (e) {
    fail('seo', 'JSON-LD parses', e.message);
  }
}
if (!ld.length) fail('seo', 'JSON-LD present');
const imgs = [...rootHtml.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
const noAlt = imgs.filter((t) => !/\balt="/.test(t));
noAlt.length ? fail('a11y', 'Every <img> has alt (static HTML)', `${noAlt.length}/${imgs.length} missing`) : pass('a11y', 'Every <img> has alt (static HTML)', `${imgs.length} images`);
const noDims = imgs.filter((t) => !/\bwidth=/.test(t) || !/\bheight=/.test(t));
noDims.length ? warn('perf', '<img> width/height set (CLS)', `${noDims.length}/${imgs.length} without both`) : pass('perf', '<img> width/height set (CLS)');
const ids = new Set([...rootHtml.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const anchors = [...new Set([...rootHtml.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]))];
const broken = anchors.filter((a) => !ids.has(a));
broken.length ? fail('seo', 'In-page links resolve', broken.map((b) => '#' + b).join(', ')) : pass('seo', 'In-page links resolve', `${anchors.length} anchors`);
const blankNoRel = [...rootHtml.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)].filter((m) => !/rel="[^"]*noopener/.test(m[0]));
blankNoRel.length ? fail('security', 'target=_blank links use rel=noopener', String(blankNoRel.length)) : pass('security', 'target=_blank links use rel=noopener');

const robots = await get('/robots.txt');
robots.status === 200 ? pass('seo', 'robots.txt served', robots.text.split('\n').filter((l) => l.startsWith('User-agent')).length + ' agent groups') : fail('seo', 'robots.txt served', String(robots.status));
for (const bot of ['OAI-SearchBot', 'GPTBot']) {
  if (indexable && !robots.text.includes(`User-agent: ${bot}`)) warn('seo', `robots.txt has an explicit ${bot} rule`);
}
if (indexable) {
  const sm = await get('/sitemap.xml');
  const locs = [...sm.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  sm.status === 200 && sm.text.startsWith('<?xml') && locs.length && locs.every((l) => l.startsWith(canonical))
    ? pass('seo', 'sitemap.xml valid, URLs on canonical origin', locs.join(' '))
    : fail('seo', 'sitemap.xml', `status ${sm.status}, ${locs.length} urls`);
  robots.text.includes(`Sitemap: ${canonical}sitemap.xml`) ? pass('seo', 'robots.txt points to sitemap') : fail('seo', 'robots.txt points to sitemap');
} else {
  robots.text.includes('Disallow: /\n') && !robots.text.includes('User-agent: GPTBot') ? warn('seo', 'robots.txt') : pass('seo', 'robots.txt (preview build: crawling allowed so noindex is seen)');
}
const missing = await get('/this-page-does-not-exist');
missing.status === 404 ? pass('seo', 'Unknown URL returns 404 (local server)') : warn('seo', 'Unknown URL returns 404', String(missing.status));

// ---------- headless Chrome ----------
const chromePath =
  process.env.CHROME_PATH ||
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ].find((p) => fs.existsSync(p));

async function browserChecks() {
  const port = 9400 + Math.floor(Math.random() * 400);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-chrome-'));
  const chrome = spawn(chromePath, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    let ws;
    for (let i = 0; i < 60 && !ws; i++) {
      try {
        const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
        if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
      } catch { /* chrome still starting */ }
      if (!ws) await sleep(250);
    }
    if (!ws) throw new Error('could not connect to Chrome');
    await new Promise((r) => (ws.onopen = r));
    let id = 0;
    const pending = {};
    const problems = [];
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data);
      if (d.id && pending[d.id]) {
        pending[d.id](d.result || d.error);
        delete pending[d.id];
      } else if (d.method === 'Runtime.exceptionThrown') problems.push('exception: ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).split('\n')[0]);
      else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') problems.push('console.error: ' + d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 200));
      else if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') problems.push(`${d.params.entry.source}: ${d.params.entry.text.slice(0, 200)}`);
    };
    const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
    const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Page.enable');
    await send('Page.addScriptToEvaluateOnNewDocument', {
      source: "window.__csp=[];document.addEventListener('securitypolicyviolation',e=>window.__csp.push(e.violatedDirective+' '+e.blockedURI));"
    });

    for (const [w, h, mobile] of [[1440, 900, false], [390, 844, true]]) {
      problems.length = 0;
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
      await send('Page.navigate', { url: origin + '/' });
      for (let i = 0; i < 80; i++) {
        if (await evaluate('!!document.querySelector(".preloader.done")')) break;
        await sleep(500);
      }
      // walk the page so lazy sections, canvases and images load
      const height = await evaluate('document.documentElement.scrollHeight');
      for (let y = 0; y < height; y += h * 1.5) {
        await evaluate(`window.__lenis ? window.__lenis.scrollTo(${y}, { immediate: true, force: true }) : scrollTo(0, ${y})`);
        await sleep(350);
      }
      await sleep(1500);
      const dom = await evaluate(`(() => ({
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        h1: document.querySelectorAll('h1').length,
        imgNoAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length,
        brokenImg: [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.currentSrc).map(i => i.currentSrc).slice(0, 5),
        unlabeled: [...document.querySelectorAll('input,select,textarea')].filter(el => el.type !== 'hidden' && !el.labels?.length && !el.getAttribute('aria-label')).length,
        csp: window.__csp
      }))()`);
      const tag = `@${w}px`;
      dom.overflow <= 1 ? pass('responsive', `No horizontal overflow ${tag}`) : fail('responsive', `No horizontal overflow ${tag}`, `${dom.overflow}px`);
      dom.h1 === 1 ? pass('seo', `One <h1> after hydration ${tag}`) : fail('seo', `One <h1> after hydration ${tag}`, String(dom.h1));
      dom.imgNoAlt ? fail('a11y', `Rendered images have alt ${tag}`, String(dom.imgNoAlt)) : pass('a11y', `Rendered images have alt ${tag}`);
      dom.unlabeled ? fail('a11y', `Form fields labelled ${tag}`, String(dom.unlabeled)) : pass('a11y', `Form fields labelled ${tag}`);
      dom.brokenImg.length ? fail('quality', `No broken images ${tag}`, dom.brokenImg.join(', ')) : pass('quality', `No broken images ${tag}`);
      dom.csp.length ? fail('security', `No CSP violations ${tag}`, [...new Set(dom.csp)].join(' | ')) : pass('security', `No CSP violations ${tag}`);
      const uniq = [...new Set(problems)];
      uniq.length ? fail('quality', `No console errors ${tag}`, uniq.slice(0, 5).join(' | ')) : pass('quality', `No console errors ${tag}`);
    }
    ws.close();
  } finally {
    chrome.kill();
    await sleep(300);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* profile still locked */ }
  }
}

if (!chromePath) warn('browser', 'Headless Chrome checks', 'Chrome not found; set CHROME_PATH');
else {
  try {
    await browserChecks();
  } catch (e) {
    fail('browser', 'Headless Chrome checks', e.message);
  }
}
server.close();

// ---------- report ----------
const width = Math.max(...results.map((r) => r.check.length));
for (const area of [...new Set(results.map((r) => r.area))]) {
  console.log(`\n${area.toUpperCase()}`);
  for (const r of results.filter((x) => x.area === area)) {
    console.log(`  ${r.status.padEnd(4)}  ${r.check.padEnd(width)}  ${r.detail}`);
  }
}
const counts = Object.fromEntries(['PASS', 'WARN', 'FAIL'].map((s) => [s, results.filter((r) => r.status === s).length]));
console.log(`\n${counts.PASS} passed, ${counts.WARN} warnings, ${counts.FAIL} failed`);
process.exit(counts.FAIL ? 1 : 0);
