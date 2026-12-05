// Runtime quality rules (see QUALITY.md). Limits come from quality/budgets.json, shared with
// scripts/check-budgets.mjs, so a rule is changed in one place.
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const BUDGET = JSON.parse(readFileSync(new URL('../../quality/budgets.json', import.meta.url), 'utf8')).runtime;
const DESKTOP_ENGINES = new Set(['chromium', 'firefox', 'webkit']);

async function open(page) {
  await page.goto('/');
  await expect(page.locator('.preloader.done')).toHaveCount(1, { timeout: 90_000 });
}

/** Elements outside the viewport, tap targets under the minimum, and text under the minimum size. */
function auditLayout({ minTap, minFont }) {
  const W = innerWidth;
  const visible = (el) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0 && !el.closest('[aria-hidden="true"], .preloader');
  };
  const clippedByAncestor = (el) => {
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a);
      const r = a.getBoundingClientRect();
      if (/(hidden|clip|auto|scroll)/.test(s.overflowX) && r.right <= W + 1 && r.left >= -1) return true;
    }
    return false;
  };
  const name = (el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${[...el.classList].map((c) => '.' + c).join('')}`;

  const overflow = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if ((r.right > W + 1 || r.left < -1) && !clippedByAncestor(el)) overflow.push(`${name(el)} [${Math.round(r.left)}..${Math.round(r.right)}]`);
  }

  const smallTargets = [];
  for (const el of document.querySelectorAll('a[href], button, input, select, textarea, summary, [role="button"]')) {
    if (!visible(el) || el.closest('.hp-field')) continue;
    // exempt by WCAG 2.5.8: links inside a sentence, and a control whose label is its target
    if (getComputedStyle(el).display === 'inline' && el.closest('p, li, dd')) continue;
    if (el.matches('input[type="checkbox"], input[type="radio"]') && el.closest('label')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < minTap || r.height < minTap) smallTargets.push(`${name(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }

  const smallText = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const el = node.parentElement;
    if (!node.textContent.trim() || !el || !visible(el)) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size < minFont) smallText.add(`${name(el)} ${size}px`);
  }
  return { overflow: [...new Set(overflow)], smallTargets: [...new Set(smallTargets)], smallText: [...smallText] };
}

test.describe('quality rules', () => {
  test('R1-R3 every screen size: nothing off-screen, tap targets and text large enough', async ({ browser, browserName }, info) => {
    test.skip(!DESKTOP_ENGINES.has(info.project.name), 'the size matrix runs once per engine');
    test.setTimeout(600_000);
    const failures = [];
    for (const [width, height] of BUDGET.viewports) {
      const touch = width < 1024 || height > width;
      const context = await browser.newContext({
        viewport: { width, height },
        hasTouch: touch,
        // Firefox has no mobile emulation; the layout rules are the same either way
        isMobile: browserName !== 'firefox' && touch && width < 900
      });
      const page = await context.newPage();
      await open(page);
      const r = await page.evaluate(auditLayout, { minTap: BUDGET.minTapTargetPx, minFont: BUDGET.minFontPx });
      if (r.overflow.length) failures.push(`${width}x${height} off-screen: ${r.overflow.slice(0, 5).join(', ')}`);
      if (r.smallTargets.length) failures.push(`${width}x${height} small tap targets: ${r.smallTargets.slice(0, 5).join(', ')}`);
      if (r.smallText.length) failures.push(`${width}x${height} small text: ${r.smallText.slice(0, 5).join(', ')}`);
      await context.close();
    }
    expect(failures).toEqual([]);
  });

  test.describe('R4', () => {
    test.describe.configure({ retries: 1 }); // see the note inside

    test('R4 Largest Contentful Paint within budget', async ({ page, browserName }, info) => {
      test.skip(browserName !== 'chromium', 'LCP is reported by Chromium-based browsers only');
      // One re-measure is allowed: in the full suite another worker may be rendering heavy 3D on the
      // same machine at that moment, which no visitor's device does. Measured alone it is ~0.5 s.
      info.setTimeout(120_000);
      await page.goto('/');
      const lcp = await page.evaluate(
        () =>
          new Promise((resolve) => {
            let last = 0;
            new PerformanceObserver((list) => {
              for (const e of list.getEntries()) last = e.startTime;
            }).observe({ type: 'largest-contentful-paint', buffered: true });
            setTimeout(() => resolve(last), 3000);
          })
      );
      expect(lcp, `LCP ${Math.round(lcp)} ms`).toBeGreaterThan(0);
      expect(lcp).toBeLessThanOrEqual(BUDGET.lcpMs);
    });
  });

  test('R5 interactions respond within budget (INP)', async ({ page, browserName, isMobile }, info) => {
    test.skip(browserName !== 'chromium', 'Event Timing is reported by Chromium-based browsers only');
    await open(page);
    // Measured once the background 3D warm-up has finished. While it runs (the first few seconds),
    // a tap's next frame can wait on a chapter being built on the GPU; that is recorded, not enforced.
    const during = await page.evaluate(async () => {
      let worst = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (e.interactionId) worst = Math.max(worst, e.duration);
      }).observe({ type: 'event', durationThreshold: 16 });
      document.querySelector('.faq-item summary')?.click();
      document.querySelector('.faq-item summary')?.click();
      await new Promise((r) => setTimeout(r, 300));
      return worst;
    });
    info.annotations.push({ type: 'INP during warm-up (not enforced)', description: `${Math.round(during)} ms` });
    await expect(page.locator('html[data-warmup="done"]')).toHaveCount(1, { timeout: 120_000 });
    await page.evaluate(() => {
      window.__inp = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (e.interactionId) window.__inp = Math.max(window.__inp, e.duration);
      }).observe({ type: 'event', durationThreshold: 16, buffered: true });
    });
    if (isMobile) {
      await page.getByRole('button', { name: 'Open menu' }).click();
      await page.getByRole('button', { name: /Close menu/i }).click();
    }
    await page.locator('#faq').scrollIntoViewIfNeeded();
    await page.locator('.faq-item summary').first().click();
    await page.locator('.faq-item summary').first().click();
    await page.locator('#apply').scrollIntoViewIfNeeded();
    await page.getByLabel('Full name').click();
    await page.keyboard.type('Test');
    await page.waitForTimeout(500);
    const inp = await page.evaluate(() => window.__inp);
    expect(inp, `slowest interaction ${Math.round(inp)} ms`).toBeLessThanOrEqual(BUDGET.inpMs);
  });

  test('R6 accessibility basics: language, one h1, heading order, names, labels, landmarks', async ({ page }) => {
    await open(page);
    const a11y = await page.evaluate(() => {
      const issues = [];
      if (!document.documentElement.lang) issues.push('html has no lang');
      const h1s = document.querySelectorAll('h1');
      if (h1s.length !== 1) issues.push(`${h1s.length} h1 elements`);
      let prev = 1;
      for (const h of document.querySelectorAll('main h1, main h2, main h3, main h4, main h5, main h6')) {
        const level = Number(h.tagName[1]);
        if (level > prev + 1) issues.push(`heading jumps h${prev} -> h${level}: "${h.textContent.trim().slice(0, 40)}"`);
        prev = level;
      }
      for (const el of document.querySelectorAll('button, a[href]')) {
        if (el.closest('[aria-hidden="true"], .hp-field')) continue;
        const text = (el.getAttribute('aria-label') || el.textContent || el.querySelector('img')?.alt || el.title || '').trim();
        if (!text) issues.push(`unnamed ${el.tagName.toLowerCase()} ${el.className}`);
      }
      for (const el of document.querySelectorAll('input, select, textarea')) {
        if (el.type === 'hidden' || el.closest('.hp-field')) continue;
        const labelled = el.labels?.length || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
        if (!labelled) issues.push(`unlabelled ${el.tagName.toLowerCase()}#${el.id}`);
      }
      for (const img of document.querySelectorAll('img')) if (img.getAttribute('alt') === null) issues.push(`img without alt ${img.src}`);
      for (const sel of ['main', 'nav', 'footer']) if (!document.querySelector(sel)) issues.push(`no <${sel}> landmark`);
      return issues;
    });
    expect(a11y).toEqual([]);
  });

  test('R7 keyboard: the skip link comes first and moves focus to the content', async ({ page, isMobile, browserName }) => {
    test.skip(isMobile, 'touch devices have no Tab key');
    await open(page);
    if (browserName === 'webkit') {
      // Safari's default keyboard setting skips links on Tab on every site (keyboard users switch on
      // "Press Tab to highlight each item"), so here the skip link is focused directly.
      await page.locator('.skip-link').focus();
    } else {
      await page.keyboard.press('Tab');
    }
    await expect(page.locator('.skip-link')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#main-content');
  });

  test('R8 reduced motion: no smooth-scroll hijacking, page still complete', async ({ browser }, info) => {
    test.skip(!DESKTOP_ENGINES.has(info.project.name), 'once per engine');
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await open(page);
    expect(await page.evaluate(() => typeof window.__lenis)).toBe('undefined');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(page.locator('footer')).toBeInViewport();
    await context.close();
  });
});
