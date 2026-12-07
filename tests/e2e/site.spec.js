import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const BUDGET = JSON.parse(readFileSync(new URL('../../quality/budgets.json', import.meta.url), 'utf8')).runtime;

// Browsers that ship without proprietary codecs (H.264) cannot play the MP4s; that is a test-browser
// limitation, not a site bug, so video playback is only asserted where real users' browsers decode it.
const DECODES_H264 = new Set(['chrome', 'msedge', 'firefox']);
const THREE_D_SECTIONS = ['top', 'campus', 'library', 'sports', 'convocation'];

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => {
    // Errors thrown by Google's own code inside the embedded map (e.g. its fullscreen-permission check in
    // Playwright's Windows WebKit build, which has no Fullscreen API) are not the site's and cannot be fixed here.
    if (/maps.googleapis.com|maps.gstatic.com/.test(e.stack || '')) return;
    errors.push(`pageerror: ${e.message}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().endsWith('/api/enquiry')) errors.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text();
    // Media and WebGL capability messages from headless engines are reported separately below.
    if (/Failed to load resource.*\.mp4|MEDIA_ERR|WebGL|GPU stall|GL_INVALID|swiftshader|Automatic fallback to software/i.test(text)) return;
    errors.push(`console: ${text}`);
  });
  return errors;
}

async function ready(page) {
  await page.goto('/');
  await expect(page.locator('.preloader.done')).toHaveCount(1, { timeout: 90_000 });
}

const scrollY = (page) => page.evaluate(() => window.scrollY);
const maxScroll = (page) => page.evaluate(() => document.documentElement.scrollHeight - innerHeight);

test.describe('whole page', () => {
  test('scrolls down and back up without errors; images, video and 3D load', async ({ page, isMobile }, info) => {
    const errors = watchErrors(page);
    // Cumulative Layout Shift over the whole visit (Chromium exposes the layout-shift API)
    await page.addInitScript(() => {
      window.__cls = 0;
      try {
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
        }).observe({ type: 'layout-shift', buffered: true });
      } catch { /* not supported in this engine */ }
    });
    await ready(page);
    const height = await maxScroll(page);
    const vh = page.viewportSize().height;

    // --- scroll down: real wheel input on desktop (goes through Lenis), native scroll on touch devices
    const sticky = new Map();
    const seen3D = new Map();
    let guard = 0;
    while ((await scrollY(page)) < height - 5 && guard++ < 400) {
      if (isMobile) await page.evaluate((d) => window.scrollBy(0, d), vh * 0.8);
      else await page.mouse.wheel(0, vh * 0.8);
      await page.waitForTimeout(isMobile ? 120 : 220);
      // pinned chapters: while inside one, its stage must stay stuck to the top of the viewport
      const pin = await page.evaluate(() => {
        for (const s of document.querySelectorAll('section.pin')) {
          const r = s.getBoundingClientRect();
          if (r.top < -innerHeight * 0.2 && r.bottom > innerHeight * 1.2) {
            return { id: s.id, top: Math.round(s.querySelector('.stage').getBoundingClientRect().top) };
          }
        }
        return null;
      });
      if (pin) sticky.set(pin.id, Math.max(sticky.get(pin.id) ?? 0, Math.abs(pin.top)));
      // 3D chapters: sampled whenever one covers the middle of the screen (short chapters such as
      // convocation are too short for the window above). The scene counts only once it has drawn
      // (data-ready); the photo only while it is not faded out.
      const shown = await page.evaluate((ids) => {
        for (const id of ids) {
          const s = document.getElementById(id);
          const r = s?.getBoundingClientRect();
          if (!r || r.top > innerHeight * 0.5 || r.bottom < innerHeight * 0.5) continue;
          const wrap = s.querySelector('.canvas-wrap');
          const canvas = wrap?.querySelector('canvas');
          return {
            id,
            canvas: !!canvas && canvas.width > 0 && wrap.dataset.ready === 'true',
            fallback: !!s.querySelector('.canvas-fallback:not(.is-hidden)')
          };
        }
        return null;
      }, THREE_D_SECTIONS);
      if (shown) {
        const prev = seen3D.get(shown.id) || { canvas: false, fallback: false };
        seen3D.set(shown.id, { canvas: prev.canvas || shown.canvas, fallback: prev.fallback || shown.fallback });
      }
    }
    expect(await scrollY(page), 'reached the bottom').toBeGreaterThan(height - 10);
    await expect(page.locator('footer#contact')).toBeInViewport();
    for (const [id, offset] of sticky) expect(offset, `#${id} stage stays pinned`).toBeLessThanOrEqual(2);
    expect(sticky.size, 'pinned chapters visited').toBeGreaterThanOrEqual(4);

    // --- images: every image the page requested decoded
    await page.waitForTimeout(1500);
    const imgs = await page.evaluate(() =>
      [...document.images].map((i) => ({ src: i.currentSrc || i.src, done: i.complete, w: i.naturalWidth, alt: i.getAttribute('alt') }))
    );
    const broken = imgs.filter((i) => i.done && i.w === 0 && i.src);
    expect(broken.map((b) => b.src), 'broken images').toEqual([]);
    expect(imgs.filter((i) => i.alt === null).map((i) => i.src), 'images without alt').toEqual([]);

    // --- 3D: each chapter shows either a WebGL canvas or its fallback photo, never nothing
    // (checked while each chapter was on screen: canvases unmount once far away to free GPU memory)
    const threeD = THREE_D_SECTIONS.map((id) => ({ id, ...(seen3D.get(id) || { canvas: false, fallback: false }) }));
    for (const s of threeD) expect(s.canvas || s.fallback, `#${s.id} renders 3D or fallback`).toBe(true);
    info.annotations.push({ type: '3D', description: threeD.map((s) => `${s.id}:${s.canvas ? 'webgl' : 'fallback'}`).join(' ') });

    // --- video bands
    const videos = await page.evaluate(() =>
      [...document.querySelectorAll('video')].map((v) => ({ src: v.currentSrc || v.src, err: v.error?.code ?? null, state: v.readyState }))
    );
    if (DECODES_H264.has(info.project.name)) {
      expect(videos.filter((v) => v.err).map((v) => v.src), 'video errors').toEqual([]);
    }
    info.annotations.push({ type: 'video', description: videos.map((v) => `${v.src.split('/').pop()}:${v.err ? 'err' + v.err : 'ok/' + v.state}`).join(' ') });

    // --- layout stability while scrolling and lazy-loading (0.1 = Google's "good" threshold)
    const cls = await page.evaluate(() => window.__cls);
    info.annotations.push({ type: 'CLS', description: String(cls?.toFixed?.(4)) });
    expect(cls, 'cumulative layout shift').toBeLessThan(BUDGET.clsMax);

    // --- no sideways scrolling anywhere
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);

    // --- scroll back up to the very top
    guard = 0;
    while ((await scrollY(page)) > 2 && guard++ < 400) {
      if (isMobile) await page.evaluate((d) => window.scrollBy(0, -d), vh * 0.8);
      else await page.mouse.wheel(0, -vh * 0.8);
      await page.waitForTimeout(isMobile ? 120 : 220);
    }
    await page.waitForTimeout(800);
    expect(await scrollY(page), 'back at the top').toBeLessThanOrEqual(2);
    await expect(page.locator('#top h1')).toBeInViewport();
    await expect(page.locator('.hero-copy')).toHaveCSS('opacity', '1');

    expect(errors, 'no JavaScript errors').toEqual([]);
  });
});

test.describe('hero walk', () => {
  test('follows the scrollbar through the building: rooms advance going down and rewind going up', async ({ page }) => {
    const errors = watchErrors(page);
    await ready(page);
    // scroll to a point of the walk (0..1), using the same timeline as the page (heroTimeline.js, interiorWalk.js)
    const roomAt = async (w) => {
      await page.evaluate((w) => {
        const el = document.getElementById('top');
        const top = el.getBoundingClientRect().top + scrollY;
        const end = el.offsetHeight - innerHeight;
        const gateSpan = Math.min(end, 3.8 * innerHeight);
        const walkStart = gateSpan * 0.8;
        const f = 0.115 + w * (0.84 - 0.115); // interiorWalk.js: walkAt starts at WALK_FROM, after the dissolve
        window.scrollTo(0, top + walkStart + f * (end - walkStart));
      }, w);
      await page.waitForTimeout(400);
      return page.evaluate(() => {
        const r = document.querySelector('.hero-room');
        return Number(getComputedStyle(r).opacity) > 0.5 ? Number(r.dataset.room) : -1;
      });
    };
    // the middle of each room's stop (interiorWalk.js: arrive = 0.06 + i * 0.135, lingering 0.06)
    const stops = [0, 1, 2, 3, 4, 5].map((i) => 0.09 + i * 0.135);
    const down = [];
    for (const w of stops) down.push(await roomAt(w));
    expect(down, 'each room in turn going down').toEqual([0, 1, 2, 3, 4, 5]);
    const up = [];
    for (const w of [...stops].reverse()) up.push(await roomAt(w));
    expect(up, 'and back again going up').toEqual([5, 4, 3, 2, 1, 0]);

    // the closing title shows at the window, at the end of the hero, and the gate copy is back at the top
    await page.evaluate(() => {
      const el = document.getElementById('top');
      window.scrollTo(0, el.getBoundingClientRect().top + scrollY + el.offsetHeight - innerHeight);
    });
    await expect(page.locator('.hero-end')).toHaveCSS('opacity', '1');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('.hero-copy')).toHaveCSS('opacity', '1');
    expect(errors).toEqual([]);
  });
});

test.describe('return visit', () => {
  test('a refresh shows no loading screen and opens at the same place, then its 3D', async ({ page }) => {
    test.setTimeout(240_000);
    const errors = watchErrors(page);
    await ready(page);
    // the first visit prepares every scene before the loading screen lifts, and the browser remembers it
    const build = await page.locator('meta[name="dypu-build"]').getAttribute('content');
    expect(build, 'the page carries its build id').toMatch(/^[0-9a-f]{16}$/);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('dypu:3d-prepared')), { timeout: 120_000 }).toBe(build);

    // somewhere in the library chapter
    const place = await page.evaluate(() => {
      const el = document.getElementById('library');
      const y = Math.round(el.getBoundingClientRect().top + scrollY + innerHeight);
      // through the smooth-scroll library, as a wheel or finger would; a bare scrollTo can be undone by it
      if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
      return y;
    });
    await expect.poll(() => scrollY(page)).toBe(place);
    await page.waitForTimeout(500);
    await page.reload();

    // the first moment the page may paint: already at the place, with no loading screen over it
    const first = await page
      .waitForFunction(
        () => {
          const html = document.documentElement;
          if (!document.body || html.classList.contains('restoring')) return false;
          const loader = document.querySelector('.preloader');
          return {
            returning: html.classList.contains('returning'),
            y: scrollY,
            loader: loader ? getComputedStyle(loader).display : 'none'
          };
        },
        null,
        { timeout: 60_000, polling: 'raf' }
      )
      .then((h) => h.jsonValue());
    expect(first.returning, 'marked as a return visit').toBe(true);
    expect(first.loader, 'no loading screen').toBe('none');
    expect(Math.abs(first.y - place), `back at ${place}, got ${first.y}`).toBeLessThan(4);

    // the library's 3D takes over from its still (WebKit draws 3D in software here, so allow it time)
    await expect(page.locator('#library [data-ready]').first()).toHaveAttribute('data-ready', 'true', { timeout: 30_000 });
    expect(Math.abs((await scrollY(page)) - place), 'still at the place').toBeLessThan(4);
    expect(errors).toEqual([]);
  });

  test('a fresh visit still starts at the top', async ({ page }) => {
    await ready(page);
    await page.evaluate(() => window.scrollTo(0, innerHeight * 5));
    await page.waitForTimeout(500);
    await ready(page); // a new navigation, not a refresh
    expect(await scrollY(page)).toBeLessThanOrEqual(2);
  });
});

test.describe('features', () => {
  test('navigation, programme catalogue and FAQ', async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    await ready(page);

    if (isMobile) {
      await page.getByRole('button', { name: 'Open menu' }).click();
      await page.locator('.nav-links a[href="#schools"]').click();
    } else {
      await page.locator('.nav-links a[href="#schools"]').click();
    }
    await expect(page.locator('#schools h2')).toBeInViewport({ timeout: 20_000 });

    // filter the catalogue by school; programmes link to their own pages (covered in pages.spec.js)
    await page.getByLabel('Filter programmes by school').selectOption('pharm');
    await expect(page.locator('.prog-item')).toHaveCount(3);
    await expect(page.locator('.prog-item').first()).toHaveAttribute('href', /^\/programmes\//);
    await page.getByLabel('Filter programmes by school').selectOption('all');

    // search with no match shows the empty state
    await page.getByLabel('Search programmes').fill('zzzz');
    await expect(page.locator('.empty-state')).toBeVisible();

    // FAQ opens and shows its answer
    const q = page.locator('#faq summary').first();
    await q.scrollIntoViewIfNeeded();
    await q.click();
    await expect(page.locator('#faq details').first()).toHaveAttribute('open', '');
    await expect(page.locator('#faq details p').first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('enquiry form: validation, success and server failure', async ({ page }) => {
    const errors = watchErrors(page);
    await ready(page);
    const form = page.locator('form.form');
    await form.scrollIntoViewIfNeeded();

    // empty submit shows field errors and does not post
    let posted = 0;
    page.on('request', (r) => r.url().endsWith('/api/enquiry') && posted++);
    await form.getByRole('button', { name: /submit enquiry/i }).click();
    await expect(page.locator('#fName ~ small')).toHaveText(/full name/i);
    await expect(page.locator('#fPhone ~ small')).toHaveText(/10-digit/i);
    expect(posted).toBe(0);

    const fill = async () => {
      await page.fill('#fName', 'Test Student');
      await page.fill('#fEmail', 'test.student@example.com');
      await page.fill('#fPhone', '+91 98220 12345'); // pasted with country code and spaces
      await expect(page.locator('#fPhone')).toHaveValue('9822012345');
      await page.selectOption('#fSchool', 'arch');
      const program = await page.locator('#fProgram option').nth(1).getAttribute('value');
      await page.selectOption('#fProgram', program);
      await page.fill('#fCity', 'Pune');
      await page.check('#fConsent');
      return program;
    };

    // 1) real /api/enquiry with no spreadsheet configured -> 502 -> visitor told to call
    await page.waitForTimeout(3200); // a human-like fill time, so the server does not treat it as a bot
    await fill();
    await form.getByRole('button', { name: /submit enquiry/i }).click();
    await expect(page.getByRole('status')).toContainText(/call \+91 844 8444 230/i);
    await expect(page.locator('#fName')).toHaveValue('Test Student'); // nothing lost

    // 2) spreadsheet pipeline answers ok -> success message, payload carries bot-check fields
    let payload;
    await page.route('**/api/enquiry', async (route) => {
      payload = route.request().postDataJSON();
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await form.getByRole('button', { name: /submit enquiry/i }).click();
    await expect(page.getByText('Enquiry received')).toBeVisible();
    expect(payload).toMatchObject({ name: 'Test Student', phone: '9822012345', school: 'arch', consent: true, website: '' });
    expect(typeof payload.startedAt).toBe('number');

    expect(errors.filter((e) => !/502|Bad Gateway/.test(e))).toEqual([]);
  });

  test('security headers are sent and unknown URLs 404', async ({ request }) => {
    const res = await request.get('/');
    expect(res.headers()['content-security-policy']).toContain("script-src 'self'");
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    expect((await request.get('/no-such-page')).status()).toBe(404);
    const api = await request.get('/api/enquiry');
    expect(api.status()).toBe(405);
  });
});
