#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const { pathToFileURL } = require('node:url');
const http = require('node:http');
const { auditLocalPage, walkPageForCapture } = require('../reference-engine/local-audit');
const { chromium } = require('../reference-engine/node_modules/playwright');

async function startStaticServer(root) {
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.webp': 'image/webp'
  };
  const server = http.createServer(async (request, response) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname); }
    catch { response.writeHead(400).end('Bad request'); return; }
    const filePath = path.resolve(root, '.' + pathname);
    if (filePath !== root && !filePath.startsWith(root + path.sep)) {
      response.writeHead(403).end('Forbidden');
      return;
    }
    try {
      const body = await fs.readFile(filePath);
      response.writeHead(200, { 'content-type': mime[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
      response.end(body);
    } catch {
      response.writeHead(404).end('Not found');
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { server, port: server.address().port };
}

async function main() {
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch({ headless: true });
  const { server, port } = await startStaticServer(root);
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
    const landingCapture = await walkPageForCapture(page, { settleMs: 50, stepRatio: 0.55, maxSteps: 120 });
    assert.equal(landingCapture.reachedBottom, true, 'Landing full-page capture must reach the document bottom');
    const revealState = await page.locator('.reveal-ready').evaluateAll(elements => ({
      total: elements.length,
      hidden: elements.filter(element => !element.classList.contains('is-visible')).length
    }));
    assert.ok(revealState.total > 0, 'Landing smoke must exercise real scroll-reveal targets');
    assert.equal(revealState.hidden, 0, 'Every landing reveal target must be activated before full-page capture');
    await page.screenshot({ path: path.join(artifactsDir, 'desktop-full-page.png'), fullPage: true, animations: 'disabled' });

    assert.equal(await page.title(), 'Vexolith — Design engineering for the agents that build the web');
    const heading = await page.locator('h1').innerText();
    assert.match(heading, /Design engineering for the/);
    assert.match(heading, /agents/);
    assert.equal(await page.locator('.tool-list code').count(), 42);
    assert.equal(await page.locator('#ecosystem .ecosystem-card').count(), 10);
    assert.equal(await page.locator('.cap-card h3').filter({ hasText: 'Business Visual DNA' }).count(), 1);
    assert.equal(await page.locator('.tool-group h3').filter({ hasText: 'Business Visual DNA' }).count(), 1);
    for (const tool of ['vexolith.business-dna.create', 'vexolith.business-dna.validate', 'vexolith.business-dna.save', 'vexolith.business-dna.get']) {
      assert.equal(await page.locator('.tool-list code').filter({ hasText: tool }).count(), 1, 'Missing Business Visual DNA tool: ' + tool);
    }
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
    await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'auto' }));
    await page.waitForTimeout(80);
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

    const auditRoot = path.join(root, '.artifacts');
    const audit = await auditLocalPage({
      url: 'http://127.0.0.1:' + port + '/landing.html',
      slug: 'vexolith-landing'
    }, { projectRoot: auditRoot });

    assert.equal(audit.report.status, 'browser_evidence_captured_review_required');
    for (const viewport of ['desktop', 'tablet', 'mobile', 'small-mobile']) {
      assert.equal(audit.report.viewports[viewport].document.horizontalOverflow, false, 'Local visual audit found horizontal overflow at ' + viewport);
      assert.deepEqual(audit.report.viewports[viewport].failedImages, [], 'Local visual audit found a broken image at ' + viewport);
    }
    assert.equal(audit.report.viewports.mobile.reducedMotion, 'no-preference');
    assert.equal(audit.report.viewports['small-mobile'].reducedMotion, 'reduce');
    assert.equal(audit.report.viewports.reducedMotion.reducedMotion, 'reduce');
    assert.equal(audit.report.viewports.reducedMotion.viewport.width, 1440);
    assert.equal(audit.report.consoleErrors.length, 0, 'Local visual audit captured console errors');
    console.log('Vexolith desktop unnamed-control details:', JSON.stringify(audit.report.viewports.desktop.buttonsWithoutAccessibleName));
    assert.equal(audit.report.viewports.desktop.buttonsWithoutAccessibleName.length, 0, 'Desktop page contains an unnamed button');
    assert.ok(audit.report.scrollVideo, 'Local visual audit did not record a scroll walkthrough');
    for (const artifact of audit.artifacts) await fs.access(path.join(auditRoot, artifact));

    assert.deepEqual(errors, [], 'Landing page emitted runtime or console errors');
    console.log('Vexolith landing test passed: 49-tool MCP catalog, Business Visual DNA capability, SVG assets, interactions, responsive layout, reduced motion and five-viewport visual evidence.');
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
