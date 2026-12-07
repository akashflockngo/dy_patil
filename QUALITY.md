# Quality benchmarks and engineering rules

This site has to stay fast and usable on a ₹10,000 Android phone as well as a 4K monitor. The
benchmarks below are checked by machines. Limits live in one file,
[`quality/budgets.json`](quality/budgets.json). Run everything with:

```bash
npm run verify        # lint → unit tests → build → size budgets → cross-browser end-to-end suite
```

If a change breaks a budget, either fix the change or argue for a new limit in review. Never raise the
number quietly.

## Benchmarks (automated)

| # | Benchmark | Limit | Today | Checked by |
|---|-----------|-------|-------|------------|
| B1 | JavaScript needed before the page works (gzip) | ≤ 90 KB | 75 KB | `check:budgets` |
| B2 | CSS (gzip) | ≤ 15 KB | 9 KB | `check:budgets` |
| B3 | Largest lazily loaded chunk (gzip): the 3D engine | ≤ 190 KB | 174 KB | `check:budgets` |
| B4 | Prerendered HTML, readable before JavaScript (gzip) | ≤ 20 KB | 12 KB | `check:budgets` |
| B5 | Any single image / video / all 3D assets | ≤ 400 KB / 5 MB / 24 MB | 0 over / 0 over / 21.3 MB | `check:budgets` |
| B6 | Largest Contentful Paint (local production build) | ≤ 2.5 s | passes | `quality.spec.js` R4 |
| B7 | Cumulative Layout Shift over a full scroll down and up | < 0.1 | passes | `site.spec.js` |
| B8 | Slowest interaction (INP), once the 3D warm-up is done | ≤ 200 ms | passes | `quality.spec.js` R5 |
| B9 | No content off-screen at 11 sizes, 320×568 to 2560×1440, including a phone held sideways | 0 elements | 0 | `quality.spec.js` R1 |
| B10 | Tap targets (WCAG 2.2, 2.5.8) | ≥ 24 × 24 px | all | `quality.spec.js` R2 |
| B11 | Smallest visible text | ≥ 12 px | all | `quality.spec.js` R3 |
| B12 | Every 3D chapter shows its 3D or its photo, never an empty box, down and back up | always | always | `site.spec.js` |
| B13 | The walk through the building after the gate follows the scrollbar, forwards and backwards | always | always | `site.spec.js` |
| B14 | Accessibility basics: `lang`, one `h1`, no skipped heading levels, named buttons and links, labelled fields, landmarks | 0 issues | 0 | `quality.spec.js` R6 |
| B15 | Keyboard (skip link first) and reduced motion (no smooth-scroll hijacking) | pass | pass | `quality.spec.js` R7, R8 |
| B16 | No JavaScript errors, no failed requests, security headers on every response | 0 | 0 | `site.spec.js` |
| B17 | Browsers: Chromium, Chrome, Edge, Firefox, WebKit (Safari engine), Android and iPhone emulation | all green | all green | `npm run test:e2e` |
| B18 | A refresh after the 3D has been prepared: no loading screen, and the first painted frame is at the visitor's place | always | always | `site.spec.js` |
| B19 | Each photograph appears in one place only across the site | 0 repeats | 0 | `oneImageOnePlace.test.js` |
| B20 | Scroll smoothness, whole page down and up: frames over 25 ms / worst frame (desktop; phone at 4× slower CPU) | ≤ 15% / ≤ 200 ms | see `measure:scroll` | `npm run measure:scroll` |

What these numbers do not prove:

- LCP and INP are measured on a local server, which is faster than a phone on 4G. After launch,
  check real visitors' numbers in Google Search Console (Core Web Vitals) or PageSpeed Insights.
- INP is enforced after the background 3D warm-up. In the first seconds after load, while later
  chapters are being built, a tap on a weak GPU can take longer; the test records that number but
  does not fail on it.
- Emulated phones run on a desktop GPU. Test on one real low-end Android and one iPhone before every
  major release.

## Engineering rules

1. **Scroll never waits on the network or the GPU.**
   - Later 3D chapters are downloaded and built in the background, one at a time.
   - Builds wait for a pause in scrolling, tapping and typing.
   - Builds never run during the hero's walk through the building (`src/three/warmup.js`, `canvasEvents.js`).
2. **3D is an enhancement, never a dependency.**
   - three.js loads lazily, after the page's own code.
   - Every 3D chapter has a photo that shows until its first frame is drawn, and stays if WebGL is
     missing or keeps failing.
   - A lost GPU context rebuilds itself (`LazyCanvas`).
3. **Scroll-driven motion is a pure function of scroll position.**
   - Nothing that scroll controls may run on a timer, so every effect reverses exactly when the
     visitor scrolls back up.
4. **Scroll never seeks a video.**
   - Seeking a video goes through the hardware decoder. Measured in Chrome on Windows, it stalled for
     0.7–3 s at random. What scroll drives is 3D: after the gate, the hero walks on through the
     academic building in the same scene (`InteriorWalk.jsx`).
   - People on screen are real: the rooms show photographs of students taken on the campus, never
     modelled or generated figures.
   - Ordinary videos are muted, load lazily and pause off-screen.
   - The site plays no audio.
5. **One size does not fit all.**
   - Phones get lighter 3D: smaller shadow maps, fewer effects, and canvases released when far away.
   - Phones held upright get a wider lens inside the building, so a doorway and its room fit the screen.
   - Data Saver and slow networks get no background 3D downloads.
6. **Short screens are real screens.**
   - Pinned chapters use `100svh`.
   - A dedicated rule (`max-height: 700px`, and landscape under 520px) keeps each chapter's copy
     within the visible height.
7. **Forms help people finish.**
   - Errors are announced (`aria-invalid` and `aria-describedby`), and focus moves to the first
     problem.
   - Mobile keyboards match the field, and autofill works.
8. **Layout never jumps.**
   - Images carry `width`/`height` or sit in fixed-ratio boxes.
   - Late content gets reserved space.
9. **Measure performance in a real, visible browser.**
   - Headless browsers mis-time GPU and video work. For example, a 9.5 s video-decoder start-up seen
     in headless Chrome did not exist in normal Chrome.
   - Profile with `HEADED=1 CH=chrome` before changing anything for speed, and run
     `npm run measure:scroll` before and after: everything on this site follows the scrollbar, so a
     steady frame rate while scrolling comes first.
   - Each 3D scene lowers its own resolution when it falls behind and raises it again when it can
     (CanvasHost.jsx). Shadows in mostly still scenes are redrawn every third frame (ThrottledShadows).
     Detailed models far from the camera are drawn simple (the library's desk lamps).
10. **No secrets in the browser, no invented facts.**
    - Enquiries are validated and rate-limited on the server.
    - The Google Sheets webhook secret lives only in server environment variables.
    - Figures on the page are the university's published figures, with the source noted where shown.
11. **Change one limit, in one place.**
    - Budgets are read from `quality/budgets.json` by both the build check and the browser tests.
12. **A refresh changes nothing the visitor can see.**
    - The browser keeps the files (see "Caching" in the README); only what changed is downloaded again.
    - Each build stamps the page with an id of all its files (`<meta name="dypu-build">`). Once this
      version's 3D has been prepared, `public/boot.js` skips the loading screen before the first paint, a
      refresh opens at the visitor's place, and nothing replays its entrance. When the site has changed
      (a new id), the "Knowledge is Supreme" loading screen shows while the changed files arrive.
    - A 3D chapter shows a still of its own first frame (`npm run build:posters`) until it has drawn, so
      the switch is a soft crossfade between near-identical pictures, never a different photo.
    - A refresh does rebuild the page in memory, including each 3D scene on the GPU: browsers allow no
      way around that. These rules make it invisible.
13. **One photograph, one place.** A visitor never meets the same picture twice. A unit test fails
    when an image is referenced from two places.
