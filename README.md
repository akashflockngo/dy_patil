# D Y Patil University, Pune (Ambi) — website

Single-page React site with five scroll-driven 3D chapters (gate, campus, library, stadium, convocation),
a programme catalogue, and an admission enquiry form that saves to a Google Sheet and emails the
admissions office and the student.

## Run locally

Requires Node 20 or newer.

```bash
npm install
npm run dev            # http://localhost:5173
```

In dev the enquiry form runs in demo mode (kept in your browser only) unless `.env` sets
`VITE_CRM_ENDPOINT=/api/enquiry` plus the two `SHEETS_*` values; see `.env.example`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server, including `/api/enquiry` |
| `npm run build` | Production build into `dist/`, with the page's HTML prerendered for crawlers |
| `npm run serve:dist` | Serves `dist/` locally with the production security headers and the API |
| `npm test` | Unit and component tests (Vitest) |
| `npm run test:e2e` | Browser tests in Chromium, Chrome, Edge, Firefox, WebKit, Android and iPhone emulation (run `npm run build` first; first time: `npx playwright install`) |
| `npm run audit:site` | SEO, security-header, accessibility and console-error audit of `dist/` |
| `npm run check:budgets` | Size budgets of the build and media (see [QUALITY.md](QUALITY.md)) |
| `npm run verify` | Everything: lint, unit tests, build, budgets, browser tests |
| `npm run build:hero-film` | Rebuild the hero film's frame packs from `assets-source/video/hero-full.mp4` (needs ffmpeg; set `FFMPEG=` to its path) |
| `npm run lint` | ESLint |

Set `E2E_CHANNELS=` (empty) to skip the installed Chrome and Edge projects on machines without them.

Quality benchmarks and engineering rules: [QUALITY.md](QUALITY.md).

## Deploy (Vercel)

1. Import the repository in Vercel. Build settings come from `vercel.json`.
2. Environment variables (Production):
   - `VITE_SITE_URL` — the site's https origin, e.g. `https://dypatiluniversitypune.edu.in`
   - `VITE_INDEXABLE=true` — only for the real production domain; everything else builds as noindex
   - `SHEETS_WEBHOOK_URL`, `SHEETS_WEBHOOK_SECRET` — from the enquiry setup below
   - optional: `VITE_ALLOW_AI_TRAINING=true` to allow model-training crawlers in robots.txt
3. Deploy, then submit an enquiry on the live site and check that the row and both emails arrive.

`public/_headers` carries the same headers for Netlify or Cloudflare Pages, but the enquiry API
(`api/enquiry.js`) is written for Vercel's Node runtime.

## Enquiry form → Google Sheet + email

Setup takes about 10 minutes: see [integrations/google-sheets/README.md](integrations/google-sheets/README.md).
The sheet can be downloaded as an Excel file (.xlsx) at any time.

## Pages

| Address | Page |
| --- | --- |
| `/` | the home page with the scroll film and 3D chapters |
| `/schools/<slug>` | one page per school, e.g. `/schools/law` |
| `/programmes/<slug>` | one page per programme, e.g. `/programmes/b-arch` |
| anything else | not-found page, served with status 404 |

Every page is written to its own HTML file at build time (`scripts/prerender.mjs`) with its own title,
description and structured data, and listed in `sitemap.xml`. Programme and school facts live in
`src/features/programmes/data/details.js`; each entry names the page of the official university site it
came from. Where that page gives two different fees or intakes, both are recorded in the entry's notes.

## Project layout

```
api/enquiry.js            serverless endpoint for the form (Vercel)
server/enquiry.js         validation, bot checks, rate limit, forwarding (unit-tested)
integrations/google-sheets/Code.gs   Apps Script: sheet row + emails
src/app                   App shell, context provider, router and page list
src/features/<feature>/   sections, 3D scenes (three/), components
src/components            layout (nav, footer, chapter rail), UI, LazyCanvas, LazyVideo
src/constants             all site content (campusData.js, programsData.js, navigation.js)
src/three/shared          HDRIs, PBR texture loader, post-processing
src/motion                scroll entrances for text, photos and figures (styles in src/styles/motion.css)
public/                   images, video, 3D models, textures, headers
scripts/                  prerender, local production server, site audit
tests/e2e                 Playwright browser tests
```

`_unused-assets/` holds media that is no longer referenced, and `.asset-backup/` holds the
original, uncompressed media. Neither is deployed; both can be deleted once you're happy with the site.
