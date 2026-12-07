import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { PROGRAMS, SCHOOLS, programPath, schoolPath } from './src/constants/programsData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_SITE = 'https://dypatiluniversitypune.edu.in';
// packages only the 3D canvases use: bundled into one lazily loaded chunk
const THREE_STACK = ['@react-three/*', 'postprocessing', 'three-stdlib', 'troika-*', 'react-reconciler', 'its-fine', 'suspend-react', 'zustand', 'maath', 'camera-controls', 'meshline', 'stats-gl', '@monogrid/*', 'three-mesh-bvh', 'hls.js', 'detect-gpu', 'n8ao', '@use-gesture/*', 'tunnel-rat', 'utility-types', 'webgl-constants', 'webgl-sdf-generator', 'bidi-js', 'potpack', 'glsl-noise', '@mediapipe/*', 'require-from-string', 'promise-worker-transferable', 'lodash.clamp', 'lodash.omit', 'lodash.pick', 'debounce', 'react-use-measure', 'react-composer', 'draco3d', 'fflate', 'zstddec', 'ktx-parse'];

// Crawlers that collect text to train models. Search and AI-answer crawlers are handled separately.
const TRAINING_CRAWLERS = ['GPTBot', 'Google-Extended', 'CCBot', 'ClaudeBot', 'Applebot-Extended'];
// Crawlers that index pages so search engines and AI answer engines can link to them.
const SEARCH_CRAWLERS = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot'];

function robotsTxt({ site, indexable, allowTraining }) {
  const lines = ['# Generated at build time by vite.config.js (siteMeta plugin).', ''];
  if (!indexable) {
    // Preview or staging build: pages carry <meta name="robots" content="noindex">.
    // Crawling stays allowed so crawlers can see that noindex.
    lines.push('User-agent: *', 'Allow: /', '');
    return lines.join('\n');
  }
  lines.push('# Search engines and AI search: may crawl, index and link to pages.');
  for (const bot of SEARCH_CRAWLERS) lines.push(`User-agent: ${bot}`, 'Allow: /', '');
  lines.push(
    `# Model-training crawlers: ${allowTraining ? 'allowed' : 'not allowed'}.`,
    '# Set VITE_ALLOW_AI_TRAINING=true at build time to change this.'
  );
  for (const bot of TRAINING_CRAWLERS) lines.push(`User-agent: ${bot}`, allowTraining ? 'Allow: /' : 'Disallow: /', '');
  lines.push('User-agent: *', 'Allow: /', '', `Sitemap: ${site}/sitemap.xml`, '');
  return lines.join('\n');
}

function sitemapXml(site) {
  const today = new Date().toISOString().slice(0, 10);
  // every prerendered page: home, one per school, one per programme
  const paths = ['/', ...SCHOOLS.map(schoolPath), ...PROGRAMS.map(programPath)];
  const urls = paths.map((p) => `  <url>\n    <loc>${site}${p}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

/** Fills canonical/OG/JSON-LD URLs and the robots policy from env, and emits robots.txt and sitemap.xml. */
function siteMeta(env) {
  const site = (env.VITE_SITE_URL || DEFAULT_SITE).trim().replace(/\/+$/, '');
  const indexable = env.VITE_INDEXABLE === 'true';
  const allowTraining = env.VITE_ALLOW_AI_TRAINING === 'true';
  if (!/^https:\/\/[^/\s]+$/.test(site)) throw new Error(`VITE_SITE_URL must be an https origin, got "${site}"`);

  return {
    name: 'site-meta',
    transformIndexHtml(html) {
      return html
        .replaceAll('__SITE_URL__', site)
        .replace('__ROBOTS__', indexable ? 'index, follow, max-image-preview:large' : 'noindex, nofollow');
    },
    generateBundle(options) {
      if (options.format !== 'es' || this.meta.watchMode) return;
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt({ site, indexable, allowTraining }) });
      if (indexable) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(site) });
    }
  };
}

/** Every file under `dir`, as paths relative to it, in a stable order. */
function filesUnder(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? filesUnder(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name))]))
    .sort();
}

/**
 * Stamps the page with an id of everything it is made of: the build's own files (their names already
 * carry a hash of their content) and every file under public/ (3D models, textures, photos, boot.js).
 * The same site gives the same id. public/boot.js compares it with the id the browser last prepared:
 * equal, and a refresh just refreshes, with no loading screen; different (the site has changed), and the
 * loading screen shows while the changed files arrive.
 */
function buildId() {
  return {
    name: 'build-id',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const hash = createHash('sha256');
        for (const name of Object.keys(ctx.bundle || {}).sort()) hash.update(`${name}\n`);
        const pub = path.join(__dirname, 'public');
        for (const file of filesUnder(pub)) {
          hash.update(`${file.split(path.sep).join('/')}\n`);
          hash.update(fs.readFileSync(path.join(pub, file)));
        }
        const id = hash.digest('hex').slice(0, 16);
        const tag = '<script src="/boot.js"></script>';
        if (!html.includes(tag)) throw new Error('boot.js tag not found in index.html');
        return html.replace(tag, `<meta name="dypu-build" content="${id}" />\n    ${tag}`);
      }
    }
  };
}

/** Serves api/enquiry.js under `npm run dev`, with the same Vercel-style req/res helpers. */
function devApi(serverEnv) {
  return {
    name: 'dev-api',
    apply: 'serve',
    configureServer(server) {
      for (const key of ['SHEETS_WEBHOOK_URL', 'SHEETS_WEBHOOK_SECRET']) {
        if (serverEnv[key] && !process.env[key]) process.env[key] = serverEnv[key];
      }
      server.middlewares.use('/api/enquiry', async (req, res) => {
        res.status = (code) => ((res.statusCode = code), res);
        res.json = (obj) => {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(obj));
        };
        const { default: handler } = await server.ssrLoadModule('/api/enquiry.js');
        await handler(req, res);
      });
    }
  };
}

export default defineConfig(({ mode, isSsrBuild }) => {
  const env = loadEnv(mode, __dirname, 'VITE_');
  return {
    plugins: [react(), siteMeta(env), buildId(), devApi(loadEnv(mode, __dirname, 'SHEETS_'))],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src')
      },
      dedupe: ['three']
    },
    server: { port: 5173, host: true },
    ssr: { noExternal: isSsrBuild ? true : undefined },
    build: {
      sourcemap: false,
      chunkSizeWarningLimit: 1600,
      rollupOptions: isSsrBuild
        ? {}
        : {
            output: {
              // React gets its own chunk: left to the bundler, it was placed inside the 3D chunk, which made
              // the whole 3D stack (360 KB gzip) load before the page itself could start.
              manualChunks(id) {
                // bundler helpers every chunk shares: keep them in the chunk that always loads first, or
                // the entry ends up importing (and preloading) whichever 3D chunk they were placed in
                if (id.includes('vite/preload-helper') || id.includes('commonjsHelpers')) return 'react';
                if (!id.includes('node_modules')) return undefined;
                const pkg = id.split(/node_modules[\\/]/).pop().split(/[\\/]/);
                const name = pkg[0].startsWith('@') ? `${pkg[0]}/${pkg[1]}` : pkg[0];
                if (['react', 'react-dom', 'scheduler'].includes(name)) return 'react';
                if (name === 'three') return 'three';
                // everything only the 3D canvases use
                if (THREE_STACK.some((p) => p.endsWith('/*') || p.endsWith('-*') ? name.startsWith(p.slice(0, -1)) : name === p)) return 'r3f';
                return undefined;
              }
            }
          }
    }
  };
});
