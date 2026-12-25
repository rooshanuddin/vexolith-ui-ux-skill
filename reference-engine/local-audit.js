'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { URL } = require('node:url');
const { slugify } = require('../packages/core/contracts');

function parseLocalUrl(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new TypeError('Local audit requires a valid absolute URL');
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Local audit supports HTTP and HTTPS only');
  }
  if (url.username || url.password) {
    throw new Error('Local audit URL must not contain embedded credentials');
  }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
    throw new Error('Local visual audit is restricted to localhost, 127.0.0.1, or ::1');
  }
  return url;
}

async function collectBrowserFacts(page) {
  return page.evaluate(() => {
    const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
    const images = [...document.images].map(image => ({
      src: image.currentSrc || image.src,
      loaded: image.complete && image.naturalWidth > 0,
      width: image.naturalWidth,
      height: image.naturalHeight,
      alt: image.getAttribute('alt')
    }));
    const links = [...document.querySelectorAll('a[href]')].map(anchor => ({
      href: anchor.href,
      name: clean(anchor.innerText) || clean(anchor.getAttribute('aria-label')) || clean(anchor.title)
    }));
    const buttons = [...document.querySelectorAll('button,[role="button"],input[type="submit"]')].map(button => ({
      tag: button.tagName.toLowerCase(),
      id: button.id || null,
      className: typeof button.className === 'string' ? button.className : '',
      name: clean(button.innerText) || clean(button.value) || clean(button.getAttribute('aria-label')) || clean(button.title),
      ariaLabel: button.getAttribute('aria-label'),
      title: button.title || null,
      text: clean(button.innerText),
      html: button.outerHTML.slice(0, 360)
    }));
    const duplicateIds = [...document.querySelectorAll('[id]')].map(node => node.id)
      .filter((id, index, ids) => ids.indexOf(id) !== index);
    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
      .map(node => ({ level: Number(node.tagName.slice(1)), text: clean(node.innerText) }));
    const nav = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource');
    const viewportWidth = window.innerWidth;
    const documentWidth = Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth || 0);
    const rootStyle = getComputedStyle(document.documentElement);
    const resolvedTokens = {};
    for (let index = 0; index < rootStyle.length; index += 1) {
      const property = rootStyle[index];
      if (property.startsWith('--')) {
        const value = rootStyle.getPropertyValue(property).trim();
        if (value) resolvedTokens[property] = value;
      }
    }
    const loadedFonts = new Set();
    if (document.fonts) {
      document.fonts.forEach(font => {
        if (font.status === 'loaded' && font.family) loadedFonts.add(font.family.replace(/^['"]|['"]$/g, ''));
      });
    }
    const computedFontFamilies = new Set();
    for (const selector of ['body', 'h1', 'h2']) {
      const node = document.querySelector(selector);
      if (node) {
        const family = getComputedStyle(node).fontFamily.split(',')[0].trim().replace(/^['"]|['"]$/g, '');
        if (family) computedFontFamilies.add(family);
      }
    }
    const visibleSectionIds = [...document.querySelectorAll('section[id]')]
      .filter(section => {
        const rect = section.getBoundingClientRect();
        const style = getComputedStyle(section);
        return rect.width > 0 && rect.height > 0 && style.display !== 'none' &&
          style.visibility !== 'hidden' && Number.parseFloat(style.opacity || '1') > 0.01;
      })
      .map(section => section.id);
    const assetPaths = new Set();
    const addLocalAsset = value => {
      try {
        const parsed = new URL(value, window.location.href);
        if (parsed.origin === window.location.origin) assetPaths.add(parsed.pathname.replace(/^\/+/, ''));
      } catch {}
    };
    for (const image of images) {
      if (image.loaded) addLocalAsset(image.src);
    }
    for (const entry of resources) {
      // Preserve same-origin resource evidence for fonts, CSS backgrounds, video, GLB/GLTF,
      // textures and fetch-loaded scene assets. This is a resource inventory, not proof that
      // each resource is semantically part of the approved design.
      addLocalAsset(entry.name);
    }
    const canvases = [...document.querySelectorAll('canvas')];
    const savedCanvasStyles = canvases.map(canvas => canvas.getAttribute('style'));
    for (const canvas of canvases) canvas.style.setProperty('display', 'none', 'important');
    const main = document.querySelector('main');
    const mainText = clean(main?.innerText || '');
    const mainHasHeading = !!main?.querySelector('h1,h2');
    const mainHasAction = !!main?.querySelector('a[href],button,[role="button"],form,input[type="submit"]');
    const essentialContentAvailableWithoutCanvas = !!main && mainText.length >= 20 && mainHasHeading && mainHasAction;
    canvases.forEach((canvas, index) => {
      if (savedCanvasStyles[index] === null) canvas.removeAttribute('style');
      else canvas.setAttribute('style', savedCanvasStyles[index]);
    });

    return {
      title: document.title,
      viewport: { width: viewportWidth, height: window.innerHeight },
      document: {
        width: documentWidth,
        height: Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight || 0),
        horizontalOverflow: documentWidth > viewportWidth
      },
      counts: {
        headings: headings.length,
        links: links.length,
        buttons: buttons.length,
        images: images.length,
        canvas: document.querySelectorAll('canvas').length,
        svg: document.querySelectorAll('svg').length,
        animatedElements: document.getAnimations({ subtree: true }).length
      },
      headings,
      images,
      resolvedTokens,
      loadedFonts: [...loadedFonts].sort(),
      computedFontFamilies: [...computedFontFamilies].sort(),
      visibleSectionIds,
      loadedAssetPaths: [...assetPaths].sort(),
      essentialContentAvailableWithoutCanvas,
      linksWithoutAccessibleName: links.filter(link => !link.name),
      buttonsWithoutAccessibleName: buttons.filter(button => !button.name),
      duplicateIds: [...new Set(duplicateIds)],
      failedImages: images.filter(image => !image.loaded),
      fonts: {
        status: document.fonts ? document.fonts.status : 'unsupported',
        count: document.fonts ? document.fonts.size : null
      },
      navigationTiming: nav ? {
        responseStartMs: Math.round(nav.responseStart),
        domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd),
        loadEventMs: Math.round(nav.loadEventEnd),
        transferSizeBytes: nav.transferSize || null
      } : null,
      resourceCount: resources.length,
      resourceTransferBytes: resources.reduce((sum, item) => sum + (item.transferSize || 0), 0)
    };
  });
}


async function walkPageForCapture(page, options = {}) {
  const config = {
    settleMs: Number.isFinite(options.settleMs) ? Math.max(0, options.settleMs) : 60,
    stepRatio: Number.isFinite(options.stepRatio) ? Math.min(0.85, Math.max(0.25, options.stepRatio)) : 0.6,
    maxSteps: Number.isFinite(options.maxSteps) ? Math.max(1, Math.min(240, Math.floor(options.maxSteps))) : 120
  };
  return page.evaluate(async ({ settleMs, stepRatio, maxSteps }) => {
    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    const step = Math.max(240, Math.floor(window.innerHeight * stepRatio));
    let steps = 0;
    let height = Math.max(root.scrollHeight, document.body?.scrollHeight || 0);

    const nextFrame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await nextFrame();

    while (steps < maxSteps) {
      height = Math.max(root.scrollHeight, document.body?.scrollHeight || 0);
      const bottom = Math.max(0, height - window.innerHeight);
      const current = Math.max(0, Math.round(window.scrollY));
      if (current >= bottom - 2) break;

      const next = Math.min(bottom, current + step);
      window.scrollTo({ top: next, left: 0, behavior: 'auto' });
      await nextFrame();
      if (settleMs > 0) await new Promise(resolve => setTimeout(resolve, settleMs));
      steps += 1;
    }

    height = Math.max(root.scrollHeight, document.body?.scrollHeight || 0);
    const finalScrollY = Math.max(0, Math.round(window.scrollY));
    const reachedBottom = finalScrollY + window.innerHeight >= height - 2;

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    await nextFrame();
    root.style.scrollBehavior = previousScrollBehavior;

    return {
      steps,
      reachedBottom,
      documentHeight: height,
      viewportHeight: window.innerHeight,
      finalScrollY
    };
  }, config);
}

async function auditLocalPage(input, options = {}) {
  if (!input || typeof input !== 'object') throw new TypeError('Audit input must be an object');
  const url = parseLocalUrl(input.url);
  const projectRoot = path.resolve(options.projectRoot || process.cwd());
  const slug = slugify(input.slug || url.hostname + '-' + url.pathname) || 'local-page';
  const base = path.join(projectRoot, '.vexolith', 'audits');
  const outputDir = path.join(base, slug);
  if (!outputDir.startsWith(base + path.sep)) throw new Error('Audit output path escaped the project directory');
  await fs.mkdir(outputDir, { recursive: true });

  let chromium;
  try {
    ({ chromium } = require('playwright'));
  } catch {
    throw new Error('Playwright is not installed. Install the reference-engine dependencies first.');
  }

  const browser = await chromium.launch({ headless: true });
  const errors = [];
  const failedRequests = [];
  const blockedExternalRequests = [];
  const viewports = [
    { id: 'desktop', width: 1440, height: 900, reducedMotion: 'no-preference' },
    { id: 'tablet', width: 768, height: 1024, reducedMotion: 'no-preference' },
    { id: 'mobile', width: 390, height: 844, reducedMotion: 'no-preference' },
    { id: 'small-mobile', width: 360, height: 780, reducedMotion: 'reduce' },
    { id: 'reducedMotion', width: 1440, height: 900, reducedMotion: 'reduce' }
  ];
  const reports = {};

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
    const page = await context.newPage();
    page.on('console', message => {
      if (message.type() === 'error' && errors.length < 50) errors.push(message.text().slice(0, 400));
    });
    page.on('pageerror', error => {
      if (errors.length < 50) errors.push(error.message.slice(0, 400));
    });
    page.on('requestfailed', request => {
      if (failedRequests.length < 50) failedRequests.push({
        url: request.url(),
        reason: (request.failure()?.errorText || 'request failed').slice(0, 300)
      });
    });
    await page.route('**/*', async route => {
      const requestUrl = route.request().url();
      if (/^(data|blob|about):/i.test(requestUrl)) return route.continue();
      let request;
      try { request = new URL(requestUrl); } catch { return route.abort('blockedbyclient'); }
      if (request.origin !== url.origin) {
        blockedExternalRequests.push(requestUrl);
        return route.abort('blockedbyclient');
      }
      return route.continue();
    });

    await page.goto(url.toString(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.evaluate(() => Promise.race([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise(resolve => setTimeout(resolve, 1800))
    ]));

    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.emulateMedia({ reducedMotion: viewport.reducedMotion });
      const capturePreparation = await walkPageForCapture(page, {
        settleMs: 45,
        stepRatio: 0.68,
        maxSteps: 160
      });
      await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'auto' }));
      await page.waitForTimeout(120);
      const facts = await collectBrowserFacts(page);
      const screenshot = path.join(outputDir, viewport.id + '.png');
      await page.screenshot({ path: screenshot, fullPage: false, animations: 'disabled' });
      reports[viewport.id] = {
        ...facts,
        capturePreparation,
        reducedMotion: viewport.reducedMotion,
        screenshot: path.relative(projectRoot, screenshot).replace(/\\/g, '/')
      };
    }

    const fullPageHeight = reports.desktop.document.height;
    let fullPageScreenshot = null;
    let fullPagePreparation = null;
    if (fullPageHeight <= 16000) {
      const fullPath = path.join(outputDir, 'full-page.png');
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      fullPagePreparation = await walkPageForCapture(page, {
        settleMs: 55,
        stepRatio: 0.55,
        maxSteps: 120
      });
      await page.screenshot({ path: fullPath, fullPage: true, animations: 'disabled', timeout: 20000 });
      fullPageScreenshot = path.relative(projectRoot, fullPath).replace(/\\/g, '/');
    }

    await context.close();

    const videoContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      recordVideo: { dir: outputDir, size: { width: 1440, height: 900 } }
    });
    const videoPage = await videoContext.newPage();
    videoPage.on('console', message => {
      if (message.type() === 'error' && errors.length < 50) errors.push(message.text().slice(0, 400));
    });
    videoPage.on('pageerror', error => {
      if (errors.length < 50) errors.push(error.message.slice(0, 400));
    });
    await videoPage.route('**/*', async route => {
      const requestUrl = route.request().url();
      if (/^(data|blob|about):/i.test(requestUrl)) return route.continue();
      let request;
      try { request = new URL(requestUrl); } catch { return route.abort('blockedbyclient'); }
      if (request.origin !== url.origin) {
        blockedExternalRequests.push(requestUrl);
        return route.abort('blockedbyclient');
      }
      return route.continue();
    });
    await videoPage.goto(url.toString(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    await videoPage.evaluate(() => document.fonts ? document.fonts.ready : Promise.resolve());
    const scrollVideoPreparation = await walkPageForCapture(videoPage, {
      settleMs: 700,
      stepRatio: 0.72,
      maxSteps: 120
    });

    await videoContext.close();
    const recordedVideoPath = await videoPage.video().path();
    const scrollVideoPath = path.join(outputDir, 'scroll.webm');
    await fs.rename(recordedVideoPath, scrollVideoPath).catch(async () => {
      await fs.copyFile(recordedVideoPath, scrollVideoPath);
      await fs.rm(recordedVideoPath, { force: true });
    });

    const report = {
      schemaVersion: 1,
      source: 'vexolith-local-visual-audit',
      status: 'browser_evidence_captured_review_required',
      url: url.toString(),
      capturedAt: new Date().toISOString(),
      viewports: reports,
      fullPageScreenshot,
      fullPagePreparation,
      scrollVideoPreparation,
      scrollVideo: path.relative(projectRoot, scrollVideoPath).replace(/\\/g, '/'),
      consoleErrors: errors,
      failedRequests,
      blockedExternalRequests: [...new Set(blockedExternalRequests)],
      reviewRequired: [
        'Inspect screenshots for composition, hierarchy, spacing, typography, visual consistency and responsive quality.',
        'Exercise links, forms, tabs, menus and other product-specific workflows manually.',
        'This automated report is not a WCAG audit, visual-quality score, or production-readiness approval.'
      ]
    };
    const reportPath = path.join(outputDir, 'report.json');
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
    return {
      slug,
      outputDir,
      report,
      artifacts: [
        ...Object.values(reports).map(item => item.screenshot),
        fullPageScreenshot,
        path.relative(projectRoot, scrollVideoPath).replace(/\\/g, '/'),
        path.relative(projectRoot, reportPath).replace(/\\/g, '/')
      ].filter(Boolean)
    };
  } finally {
    await browser.close();
  }
}

module.exports = { auditLocalPage, parseLocalUrl, collectBrowserFacts, walkPageForCapture };
