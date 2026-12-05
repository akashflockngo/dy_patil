// Build step: render every page to HTML.
//   dist/index.html                       the home page
//   dist/schools/<slug>/index.html        one per school
//   dist/programmes/<slug>/index.html     one per programme
//   dist/404.html                         served for unknown paths
// Each page gets its own <title>, description, canonical URL, social tags and structured data.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const htmlPath = path.join(dist, 'index.html');
const ssrEntry = path.join(root, 'dist-ssr', 'entry-server.js');

const { render, paths } = await import(pathToFileURL(ssrEntry).href);
const template = fs.readFileSync(htmlPath, 'utf8');
if (!template.includes('<div id="root"></div>')) throw new Error('Root placeholder not found in dist/index.html');
const site = /<link rel="canonical" href="(https:\/\/[^"/]+)\/"/.exec(template)?.[1];
if (!site) throw new Error('Canonical site URL not found in dist/index.html');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// JSON inside <script>: "<" is escaped so no value can close the element
const jsonScript = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

// meta tags are collapsed onto one line first (see pageHtml), so one pattern finds each of them
function setMeta(html, attr, key, value) {
  const re = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`);
  if (!re.test(html)) throw new Error(`meta ${key} not found`);
  return html.replace(re, (m, open, close) => `${open}${esc(value)}${close}`);
}

function pageHtml(urlPath, { html, meta }) {
  let out = template.replace('<div id="root"></div>', `<div id="root">${html}</div>`);
  if (!meta) return out;
  const url = `${site}${urlPath}`;
  const image = meta.image ? `${site}${meta.image}` : null;
  out = out.replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`);
  // collapse the multi-line meta tags of the template so they can be matched
  out = out.replace(/<meta\s+(name|property)="([^"]+)"\s+content="([^"]*)"\s*\/>/g, (m, a, k, v) => `<meta ${a}="${k}" content="${v}" />`);
  out = setMeta(out, 'name', 'description', meta.description);
  out = setMeta(out, 'property', 'og:title', meta.title);
  out = setMeta(out, 'property', 'og:description', meta.description);
  out = setMeta(out, 'name', 'twitter:title', meta.title);
  out = setMeta(out, 'name', 'twitter:description', meta.description);
  if (image) {
    out = setMeta(out, 'property', 'og:image', image);
    out = setMeta(out, 'name', 'twitter:image', image);
  }
  if (meta.robots) out = setMeta(out, 'name', 'robots', meta.robots);
  out = setMeta(out, 'property', 'og:url', url);
  out = out.replace(`<link rel="canonical" href="${site}/" />`, meta.robots ? '' : `<link rel="canonical" href="${url}" />`);
  // the photograph behind the title is this page's largest paint: fetch it with the HTML
  if (meta.image) out = out.replace('</title>', `</title>\n    <link rel="preload" as="image" href="${meta.image}" fetchpriority="high" />`);
  out = out.replace('</head>', `    ${meta.jsonLd.map(jsonScript).join('\n    ')}\n  </head>`);
  return out;
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

let total = 0;
for (const p of paths) {
  const page = pageHtml(p, render(p, site));
  write(p === '/' ? htmlPath : path.join(dist, p, 'index.html'), page);
  total += 1;
}
write(path.join(dist, '404.html'), pageHtml('/404', render('/404', site)));
fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true });
console.log(`prerender: wrote ${total} pages and 404.html`);
