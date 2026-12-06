// School and programme pages: real URLs, prerendered content, in-app navigation and the same layout
// rules as the home page (see QUALITY.md).
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const BUDGET = JSON.parse(readFileSync(new URL('../../quality/budgets.json', import.meta.url), 'utf8')).runtime;
const DESKTOP_ENGINES = new Set(['chromium', 'firefox', 'webkit']);

test.describe('detail pages', () => {
  test('a programme URL serves its own prerendered page', async ({ page, request }) => {
    const res = await request.get('/programmes/b-arch');
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).toContain('<title>B.Arch | School of Architecture | D Y Patil University, Pune</title>');
    expect(html).toContain('"@type":"Course"');
    // the title is in the served HTML itself (split into word boxes for its entrance, named by aria-label)
    expect(html).toMatch(/<h1[^>]*aria-label="B\.Arch"[^>]*>.*B\.Arch.*<\/h1>/);

    await page.goto('/programmes/b-arch');
    await expect(page.getByRole('heading', { level: 1, name: 'B.Arch' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Eligibility' })).toBeVisible();
    await expect(page.locator('#pProgram')).toHaveValue('B.Arch');
  });

  test('unknown paths get the not-found page with status 404', async ({ page, request }) => {
    expect((await request.get('/programmes/no-such-course')).status()).toBe(404);
    await page.goto('/programmes/no-such-course');
    await expect(page.getByRole('heading', { level: 1, name: /could not find/i })).toBeVisible();
    await page.getByRole('link', { name: /School of Pharmacy/ }).click();
    await expect(page).toHaveURL(/\/schools\/pharmacy$/);
    await expect(page.getByRole('heading', { level: 1, name: 'School of Pharmacy' })).toBeVisible();
  });

  test('catalogue → programme → Back returns to the same place on the home page', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/');
    await expect(page.locator('.preloader.done')).toHaveCount(1, { timeout: 90_000 });
    const link = page.locator('a.prog-item[href="/programmes/mba"]');
    await link.scrollIntoViewIfNeeded();
    // let the list finish rising into view first: a click on a moving link may scroll the page to reach it
    await page.waitForFunction(() => !document.querySelector('a.prog-item[href="/programmes/mba"]').closest('[data-rv]'));
    await page.waitForTimeout(200);
    const before = await page.evaluate(() => Math.round(scrollY));

    await link.click();
    await expect(page).toHaveURL(/\/programmes\/mba$/);
    await expect(page.getByRole('heading', { level: 1, name: 'MBA' })).toBeVisible();
    await expect(page).toHaveTitle(/^MBA \| School of Management/);

    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.home-view')).toBeVisible();
    await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBeGreaterThan(before - 120);
    await expect(link).toBeInViewport();
  });

  test('a home-page section link works from a programme page', async ({ page, isMobile }) => {
    test.setTimeout(120_000);
    await page.goto('/programmes/llb');
    if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click();
    await page.locator('.nav-links a', { hasText: 'Placements' }).click();
    await expect(page).toHaveURL(/\/#placements$/);
    await expect(page.locator('#placements')).toBeInViewport({ timeout: 90_000 });
  });

  test('layout rules hold on detail pages at every screen size', async ({ browser, browserName }, info) => {
    test.skip(!DESKTOP_ENGINES.has(info.project.name), 'the size matrix runs once per engine');
    test.setTimeout(300_000);
    const failures = [];
    for (const [width, height] of BUDGET.viewports) {
      const touch = width < 1024 || height > width;
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: browserName !== 'firefox' && touch && width < 900 });
      const page = await context.newPage();
      for (const path of ['/programmes/btech-computer-science-engineering', '/schools/management']) {
        await page.goto(path);
        await page.waitForTimeout(300);
        const r = await page.evaluate(
          ({ minTap, minFont }) => {
            const W = innerWidth;
            const visible = (el) => {
              const s = getComputedStyle(el);
              const b = el.getBoundingClientRect();
              return s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0 && b.height > 0 && !el.closest('[aria-hidden="true"], [hidden]');
            };
            const clipped = (el) => {
              for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
                const s = getComputedStyle(a);
                const b = a.getBoundingClientRect();
                if (/(hidden|clip|auto|scroll)/.test(s.overflowX) && b.right <= W + 1 && b.left >= -1) return true;
              }
              return false;
            };
            const name = (el) => `${el.tagName.toLowerCase()}${[...el.classList].map((c) => '.' + c).join('')}`;
            const out = { overflow: [], small: [], text: [] };
            for (const el of document.querySelectorAll('main *, footer *')) {
              if (!visible(el)) continue;
              const b = el.getBoundingClientRect();
              if ((b.right > W + 1 || b.left < -1) && !clipped(el)) out.overflow.push(name(el));
            }
            for (const el of document.querySelectorAll('main a[href], main button, main input, main select')) {
              if (!visible(el) || el.closest('.hp-field')) continue;
              if (getComputedStyle(el).display === 'inline' && el.closest('p, li, dd')) continue;
              if (el.matches('input[type="checkbox"]') && el.closest('label')) continue;
              const b = el.getBoundingClientRect();
              if (b.width < minTap || b.height < minTap) out.small.push(`${name(el)} ${Math.round(b.width)}x${Math.round(b.height)}`);
            }
            const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
              const el = walker.currentNode.parentElement;
              if (walker.currentNode.textContent.trim() && el && visible(el) && parseFloat(getComputedStyle(el).fontSize) < minFont) out.text.push(name(el));
            }
            return { overflow: [...new Set(out.overflow)], small: [...new Set(out.small)], text: [...new Set(out.text)] };
          },
          { minTap: BUDGET.minTapTargetPx, minFont: BUDGET.minFontPx }
        );
        if (r.overflow.length) failures.push(`${path} ${width}x${height} off-screen: ${r.overflow.slice(0, 4).join(', ')}`);
        if (r.small.length) failures.push(`${path} ${width}x${height} small targets: ${r.small.slice(0, 4).join(', ')}`);
        if (r.text.length) failures.push(`${path} ${width}x${height} small text: ${r.text.slice(0, 4).join(', ')}`);
      }
      await context.close();
    }
    expect(failures).toEqual([]);
  });
});
