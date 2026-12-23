#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const { pathToFileURL } = require('node:url');
const { chromium } = require('../reference-engine/node_modules/playwright');

async function main() {
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch({ headless: true });
  const errors = [];
  const artifactsDir = path.join(root, '.artifacts', 'landing');
  await fs.mkdir(artifactsDir, { recursive: true });

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto(pathToFileURL(path.join(root, 'landing.html')).href, { waitUntil: 'load' });
    await page.screenshot({ path: path.join(artifactsDir, 'desktop-viewport.png'), fullPage: false, animations: 'disabled' });
    await page.screenshot({ path: path.join(artifactsDir, 'desktop-full-page.png'), fullPage: true, animations: 'disabled' });

    assert.equal(await page.title(), 'Vexolith — Design engineering for the agents that build the web');
    const heading = await page.locator('h1').innerText();
    assert.match(heading, /Design engineering for the/);
    assert.match(heading, /agents/);
    assert.equal(await page.locator('.tool-list code').count(), 31);
    assert.equal(await page.locator('#ecosystem .ecosystem-card').count(), 10);
    assert.ok(await page.locator('a[href="SKILL.md"]').count());
    assert.ok(await page.locator('a[href="distribution/submission-plan.md"]').count());

    assert.equal(await page.locator('.module').count(), 4, 'Hero diagram must expose four real workflow stages');
    assert.ok(await page.locator('#scroll-progress').count(), 'Scroll progress indicator is missing');
    const heroMark = page.locator('.visual-core-mark');
    assert.equal(await heroMark.evaluate(el => el.complete && el.naturalWidth > 0), true, 'Hero SVG mark did not load');

    const image = page.locator('.brand img').first();
    await image.waitFor({ state: 'visible' });
    assert.equal(await image.evaluate(el => el.complete && el.naturalWidth > 0), true);

    await page.locator('.layer[data-layer="2"]').click();
    assert.equal(await page.locator('#arch-title').innerText(), 'Observe the page before describing it.');

    await page.locator('#tab-windows').click();
    assert.equal(await page.locator('#tab-windows').getAttribute('aria-selected'), 'true');
    assert.match(await page.locator('#command-output').innerText(), /git clone/);

    const firstFaq = page.locator('.faq-question').first();
    assert.equal(await firstFaq.getAttribute('aria-expanded'), 'true');
    await firstFaq.click();
    assert.equal(await firstFaq.getAttribute('aria-expanded'), 'false');
    assert.equal(await firstFaq.locator('xpath=following-sibling::*[1]').getAttribute('hidden'), '');

    for (const width of [1280, 768, 390, 360]) {
      await page.setViewportSize({ width, height: width <= 768 ? 844 : 960 });
      await page.waitForTimeout(80);
      const dimensions = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth
      }));
      assert.ok(dimensions.document <= dimensions.viewport, 'document overflows ' + width + 'px viewport: ' + JSON.stringify(dimensions));
      assert.ok(dimensions.body <= dimensions.viewport, 'body overflows ' + width + 'px viewport: ' + JSON.stringify(dimensions));
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: path.join(artifactsDir, 'mobile-viewport.png'), fullPage: false, animations: 'disabled' });
    const toggle = page.locator('#mobile-toggle');
    assert.equal(await toggle.isVisible(), true);
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert.equal(await page.locator('#primary-navigation').evaluate(el => el.classList.contains('open')), true);
    await page.locator('#primary-navigation a[href="#capabilities"]').click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const scrollBehavior = await page.locator('html').evaluate(el => getComputedStyle(el).scrollBehavior);
    assert.equal(scrollBehavior, 'auto');
    await page.screenshot({ path: path.join(artifactsDir, 'mobile-reduced-motion.png'), fullPage: false, animations: 'disabled' });

    assert.deepEqual(errors, [], 'Landing page emitted runtime or console errors');
    console.log('Vexolith landing smoke test passed: content, 31-tool catalog, local asset, interactions, mobile layout and reduced motion.');
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
