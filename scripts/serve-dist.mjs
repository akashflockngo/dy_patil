// Serves the production build (dist/) the way the host will: headers from public/_headers
// (so the CSP is enforced), 404 for unknown paths, and POST /api/enquiry handled by api/enquiry.js.
//
//   node scripts/serve-dist.mjs [port]      (default 4173)
//
// Used by scripts/audit-site.mjs and the Playwright tests. Local testing only.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4',
  '.json': 'application/json', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream',
  '.hdr': 'application/octet-stream', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml'
};

export function parseHeadersFile(file = path.join(root, 'public', '_headers')) {
  const rules = [];
  let current = null;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    if (!/^\s/.test(raw)) {
      current = { pattern: raw.trim(), headers: {} };
      rules.push(current);
    } else if (current) {
      const i = raw.indexOf(':');
      current.headers[raw.slice(0, i).trim()] = raw.slice(i + 1).trim();
    }
  }
  return rules;
}

export function headersFor(urlPath, rules = parseHeadersFile()) {
  const out = {};
  for (const rule of rules) {
    const re = new RegExp('^' + rule.pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
    if (re.test(urlPath)) Object.assign(out, rule.headers);
  }
  return out;
}

/** Serves a byte range when asked (Safari requires range support to play video). */
function sendFile(req, res, file, headers) {
  const size = fs.statSync(file).size;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range) {
    const start = range[1] ? Number(range[1]) : size - Number(range[2]);
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` });
      return res.end();
    }
    res.writeHead(206, { ...headers, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { ...headers, 'Accept-Ranges': 'bytes', 'Content-Length': size });
  fs.createReadStream(file).pipe(res);
}

export async function startDistServer({ port = 0, host = '127.0.0.1' } = {}) {
  if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('dist/index.html not found. Run `npm run build` first.');
  const rules = parseHeadersFile();
  const { default: enquiryHandler } = await import(pathToFileURL(path.join(root, 'api', 'enquiry.js')).href);

  const server = http.createServer(async (req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);

    if (urlPath === '/api/enquiry') {
      res.status = (code) => ((res.statusCode = code), res);
      res.json = (obj) => {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(obj));
      };
      return enquiryHandler(req, res);
    }

    // like the host: /programmes/mba serves programmes/mba/index.html, unknown paths get 404.html
    let file = path.join(dist, urlPath);
    if (file.startsWith(dist) && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    let status = 200;
    if (!file.startsWith(dist) || !fs.existsSync(file)) {
      const page404 = path.join(dist, '404.html');
      if (!fs.existsSync(page404) || path.extname(urlPath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        return res.end('Not found');
      }
      file = page404;
      status = 404;
    }
    const h = headersFor(urlPath, rules);
    delete h['Strict-Transport-Security']; // meaningless over local http
    // local server is plain http, so this directive would break it; everything else is enforced as deployed
    if (h['Content-Security-Policy']) h['Content-Security-Policy'] = h['Content-Security-Policy'].replace(/;\s*upgrade-insecure-requests/, '');
    const type = TYPES[path.extname(file)] || 'application/octet-stream';
    if (status === 404) {
      res.writeHead(404, { ...h, 'Content-Type': type });
      return fs.createReadStream(file).pipe(res);
    }
    sendFile(req, res, file, { ...h, 'Content-Type': type });
  });

  await new Promise((r) => server.listen(port, host, r));
  return { server, origin: `http://${host}:${server.address().port}` };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { origin } = await startDistServer({ port: Number(process.argv[2] || 4173) });
  console.log(`Serving dist/ at ${origin}`);
}
