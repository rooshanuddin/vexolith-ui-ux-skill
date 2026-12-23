'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const dns = require('node:dns/promises');
const net = require('node:net');
const { slugify } = require('../packages/core/contracts');

const DEFAULT_VIEWPORT = Object.freeze({ width: 1440, height: 900 });
const MAX_VIEWPORT = Object.freeze({ width: 1920, height: 1200 });
const MAX_FULL_PAGE_HEIGHT = 16000;
const USER_AGENT = 'VexolithResearchBot/2.0 (+https://github.com/rooshanuddin/vexolith-ui-ux-skill)';

function isPrivateIPv4(address) {
  const octets = address.split('.').map(Number);
  if (octets.length !== 4 || octets.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b, c] = octets;
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 192 && b === 0 && c === 2) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113)
  );
}

function isPublicIp(address) {
  const family = net.isIP(address);
  if (family === 4) return !isPrivateIPv4(address);
  if (family !== 6) return false;

  const normalized = address.toLowerCase();
  if (normalized === '::' || normalized === '::1') return false;
  if (normalized.startsWith('::ffff:')) {
    const mapped = normalized.slice('::ffff:'.length);
    return net.isIP(mapped) === 4 && !isPrivateIPv4(mapped);
  }
  if (/^(fc|fd)/.test(normalized)) return false; // Unique-local
  if (/^fe[89ab]/.test(normalized)) return false; // Link-local
  if (normalized.startsWith('ff')) return false; // Multicast
  if (normalized.startsWith('2001:db8:')) return false; // Documentation
  const firstGroup = parseInt(normalized.split(':')[0] || '0', 16);
  return firstGroup >= 0x2000 && firstGroup <= 0x3fff; // Global unicast space
}

function createUrlGuard(options = {}) {
  const allowPrivateNetwork = options.allowPrivateNetwork === true;
  const dnsCache = new Map();

  return async function assertSafeHttpUrl(rawUrl) {
    let url;
    try {
      url = new URL(rawUrl);
    } catch {
      throw new TypeError('Reference URL must be a valid absolute URL');
    }

    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new Error('Only public HTTP and HTTPS reference URLs are supported');
    }
    if (url.username || url.password) {
      throw new Error('Reference URLs containing embedded credentials are not allowed');
    }
    if (allowPrivateNetwork) return url;

    if (url.port && !['80', '443'].includes(url.port)) {
      throw new Error('Non-standard ports are blocked by the public-reference capture policy');
    }

    const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
    if (!hostname) throw new Error('Reference URL must include a hostname');

    if (hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local')) {
      throw new Error('Local and private network hosts are blocked by the reference capture policy');
    }

    const family = net.isIP(hostname);
    if (family) {
      if (!isPublicIp(hostname)) throw new Error('Private, reserved, or non-routable IP addresses are blocked');
      return url;
    }

    let lookup = dnsCache.get(hostname);
    if (!lookup) {
      lookup = dns.lookup(hostname, { all: true, verbatim: true });
      dnsCache.set(hostname, lookup);
    }
    let addresses;
    try {
      addresses = await lookup;
    } catch (error) {
      throw new Error('Could not resolve reference host: ' + error.message);
    }
    if (!addresses.length || addresses.some(entry => !isPublicIp(entry.address))) {
      throw new Error('Reference host resolves to a private, reserved, or non-routable address');
    }
    return url;
  };
}

function robotsDisallowsPath(robotsText, requestPath, userAgent = 'VexolithResearchBot') {
  const groups = [];
  let group = null;
  let hasDirectives = false;

  for (const rawLine of String(robotsText || '').split(/\r?\n/)) {
    const line = rawLine.split('#', 1)[0].trim();
    if (!line) continue;
    const separator = line.indexOf(':');
    if (separator < 0) continue;
    const key = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();

    if (key === 'user-agent') {
      if (!group || hasDirectives) {
        group = { agents: [], rules: [] };
        groups.push(group);
        hasDirectives = false;
      }
      group.agents.push(value.toLowerCase());
      continue;
    }

    if (!group || !['allow', 'disallow'].includes(key) || !value) continue;
    group.rules.push({ type: key, path: value });
    hasDirectives = true;
  }

  const agent = userAgent.toLowerCase();
  const exact = groups.filter(item => item.agents.some(name => name !== '*' && agent.includes(name)));
  const selected = exact.length ? exact : groups.filter(item => item.agents.includes('*'));
  const rules = selected.flatMap(item => item.rules)
    .filter(rule => rule.path !== '*' && rule.path !== '');

  const matches = rules
    .filter(rule => {
      const prefix = rule.path.replace(/\*|\$$/g, '');
      return prefix && requestPath.startsWith(prefix);
    })
    .sort((a, b) => b.path.length - a.path.length);

  if (!matches.length) return false;
  return matches[0].type === 'disallow';
}

async function checkRobots(url, options = {}) {
  if (options.allowPrivateNetwork) return { status: 'not_checked_test_mode' };
  const robotsUrl = new URL('/robots.txt', url).toString();

  try {
    const response = await fetch(robotsUrl, {
      redirect: 'manual',
      headers: { 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(5000)
    });
    if (response.status === 404 || response.status === 410) return { status: 'not_found' };
    if (!response.ok) return { status: 'unavailable', httpStatus: response.status };
    const text = await response.text();
    const requestPath = url.pathname + url.search;
    if (robotsDisallowsPath(text, requestPath)) {
      return { status: 'disallowed', robotsUrl };
    }
    return { status: 'allowed', robotsUrl };
  } catch (error) {
    return { status: 'unavailable', reason: error.message };
  }
}

function clampViewport(input = {}) {
  const width = Number(input.width || DEFAULT_VIEWPORT.width);
  const height = Number(input.height || DEFAULT_VIEWPORT.height);
  if (!Number.isInteger(width) || !Number.isInteger(height) ||
      width < 360 || height < 600 ||
      width > MAX_VIEWPORT.width || height > MAX_VIEWPORT.height) {
    throw new TypeError('Viewport must be integer dimensions between 360x600 and 1920x1200');
  }
  return { width, height };
}

async function extractPageFacts(page) {
  return page.evaluate(() => {
    const clean = (value, limit = 240) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, limit);
    const visible = element => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    };
    const sampleColor = (selector, property) => {
      const element = document.querySelector(selector);
      return element ? getComputedStyle(element).getPropertyValue(property).trim() : null;
    };
    const headings = [...document.querySelectorAll('h1,h2,h3')]
      .filter(visible)
      .slice(0, 40)
      .map(element => ({ level: element.tagName.toLowerCase(), text: clean(element.innerText) }));

    const sectionNodes = [...document.querySelectorAll('main section, main article, section, article, [data-section]')]
      .filter(visible)
      .slice(0, 24);
    const sections = sectionNodes.map((element, index) => {
      const rect = element.getBoundingClientRect();
      const heading = element.querySelector('h1,h2,h3,h4');
      const style = getComputedStyle(element);
      return {
        index,
        tag: element.tagName.toLowerCase(),
        id: element.id || null,
        heading: heading ? clean(heading.innerText) : null,
        text: clean(element.innerText, 1100),
        top: Math.round(rect.top + window.scrollY),
        height: Math.round(rect.height),
        background: style.backgroundColor,
        backgroundImagePresent: style.backgroundImage !== 'none',
        imageCount: element.querySelectorAll('img,picture,video').length
      };
    });

    const links = [...document.querySelectorAll('a[href]')]
      .filter(visible)
      .slice(0, 60)
      .map(element => ({
        text: clean(element.innerText || element.getAttribute('aria-label')),
        href: element.href
      }));
    const buttons = [...document.querySelectorAll('button,[role="button"],input[type="submit"]')]
      .filter(visible)
      .slice(0, 40)
      .map(element => ({
        text: clean(element.innerText || element.value || element.getAttribute('aria-label')),
        role: element.getAttribute('role') || element.tagName.toLowerCase()
      }));
    const images = [...document.images].slice(0, 80).map(image => ({
      alt: clean(image.alt),
      src: image.currentSrc || image.src,
      width: image.naturalWidth || 0,
      height: image.naturalHeight || 0,
      loading: image.loading || null
    }));
    const videos = [...document.querySelectorAll('video')].slice(0, 20).map(video => ({
      src: video.currentSrc || video.src || null,
      poster: video.poster || null,
      autoplay: video.autoplay,
      muted: video.muted,
      controls: video.controls
    }));

    const bodyStyle = getComputedStyle(document.body);
    const h1 = document.querySelector('h1');
    const h1Style = h1 ? getComputedStyle(h1) : null;
    const fontHead = h1Style ? h1Style.fontFamily : null;
    const colors = {
      bodyBackground: bodyStyle.backgroundColor,
      bodyText: bodyStyle.color,
      headingText: h1Style ? h1Style.color : null,
      primaryLink: sampleColor('a', 'color'),
      buttonBackground: sampleColor('button,[role="button"]', 'backgroundColor')
    };
    const resourceEntries = performance.getEntriesByType('resource');
    const resourceUrls = resourceEntries.map(entry => entry.name);
    const scriptUrls = [...document.querySelectorAll('script[src]')].map(script => script.src);
    const libraryPatterns = [
      ['three.js', /(?:three(?:\.min)?\.js|\/three\/|three\.module)/i],
      ['gsap', /gsap/i],
      ['lenis', /lenis/i],
      ['locomotive-scroll', /locomotive-scroll/i],
      ['framer-motion', /framer-motion|motion\.esm/i],
      ['barba.js', /barba/i],
      ['swiper', /swiper/i],
      ['lottie', /lottie/i]
    ];
    const technologyHints = libraryPatterns
      .filter(([, pattern]) => resourceUrls.some(url => pattern.test(url)) || scriptUrls.some(url => pattern.test(url)))
      .map(([name]) => ({ name, basis: 'Matching public script/resource URL; not proof that the library controls the observed effect.' }));

    const nav = performance.getEntriesByType('navigation')[0];
    const passwordFields = document.querySelectorAll('input[type="password"]').length;
    const bodyText = clean(document.body ? document.body.innerText : '', 8000);
    const accessWallHint = passwordFields > 0 ||
      /sign in to continue|log in to continue|authentication required|sign-in required/i.test(bodyText.slice(0, 1800));

    return {
      title: document.title || '',
      description: document.querySelector('meta[name="description"]')?.content || '',
      openGraph: {
        title: document.querySelector('meta[property="og:title"]')?.content || null,
        description: document.querySelector('meta[property="og:description"]')?.content || null,
        image: document.querySelector('meta[property="og:image"]')?.content || null
      },
      language: document.documentElement.lang || '',
      bodyTextExcerpt: bodyText,
      headings,
      sections,
      links,
      buttons,
      images,
      videos,
      fonts: {
        body: bodyStyle.fontFamily,
        heading: fontHead,
        bodySize: bodyStyle.fontSize,
        headingSize: h1Style ? h1Style.fontSize : null,
        headingWeight: h1Style ? h1Style.fontWeight : null
      },
      colors,
      technologyHints,
      landmarks: {
        header: document.querySelectorAll('header,[role="banner"]').length,
        navigation: document.querySelectorAll('nav,[role="navigation"]').length,
        main: document.querySelectorAll('main,[role="main"]').length,
        footer: document.querySelectorAll('footer,[role="contentinfo"]').length,
        canvas: document.querySelectorAll('canvas').length
      },
      accessibilitySignals: {
        imagesWithoutAltAttribute: [...document.images].filter(image => !image.hasAttribute('alt')).length,
        imagesWithEmptyAlt: [...document.images].filter(image => image.hasAttribute('alt') && image.alt.trim() === '').length,
        linksMissingName: [...document.querySelectorAll('a[href]')].filter(element =>
          !clean(element.innerText || element.getAttribute('aria-label') || element.getAttribute('title'))
        ).length,
        buttonsMissingName: [...document.querySelectorAll('button,[role="button"],input[type="submit"]')].filter(element =>
          !clean(element.innerText || element.value || element.getAttribute('aria-label') || element.getAttribute('title'))
        ).length
      },
      counts: {
        headings: headings.length,
        sections: sections.length,
        links: links.length,
        buttons: buttons.length,
        images: images.length,
        videos: videos.length,
        resources: resourceEntries.length
      },
      performanceNavigation: nav ? {
        domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd),
        loadEventMs: Math.round(nav.loadEventEnd),
        responseStartMs: Math.round(nav.responseStart),
        transferSizeBytes: nav.transferSize || null
      } : null,
      resourceTransferBytes: resourceEntries.reduce((sum, item) => sum + (item.transferSize || 0), 0),
      accessWallHint
    };
  });
}

async function captureReference(input, options = {}) {
  if (!input || typeof input !== 'object') throw new TypeError('Capture input must be an object');
  const assertSafeUrl = createUrlGuard(options);
  const url = await assertSafeUrl(input.url);
  const viewport = clampViewport(input.viewport);
  const capturedAt = new Date().toISOString();
  const referenceSlug = slugify(input.slug || (url.hostname + '-' + url.pathname)) || 'reference';
  const projectRoot = path.resolve(options.projectRoot || process.cwd());
  const outputDir = path.join(projectRoot, '.vexolith', 'references', referenceSlug);
  if (!outputDir.startsWith(path.join(projectRoot, '.vexolith', 'references') + path.sep)) {
    throw new Error('Reference output path escaped the project directory');
  }

  const robots = await checkRobots(url, options);
  if (robots.status === 'disallowed') {
    throw new Error('Capture blocked by robots.txt for ' + url.hostname);
  }

  let chromium;
  try {
    ({ chromium } = require('playwright'));
  } catch {
    throw new Error('Playwright is not installed. Run: npm install --no-save --prefix reference-engine playwright@1.66.1 && npx --prefix reference-engine playwright install chromium');
  }

  await fs.mkdir(outputDir, { recursive: true });
  const errors = [];
  const failedRequests = [];
  let browser;
  let context;
  let page;
  let navigationStatus = null;
  let videoPath = null;

  try {
    browser = await chromium.launch({ headless: true });
    const contextOptions = {
      viewport,
      deviceScaleFactor: 1,
      locale: 'en-US',
      reducedMotion: 'no-preference',
      userAgent: USER_AGENT
    };
    if (options.recordVideo !== false) {
      contextOptions.recordVideo = { dir: outputDir, size: viewport };
    }
    context = await browser.newContext(contextOptions);
    page = await context.newPage();

    await page.route('**/*', async route => {
      const requestUrl = route.request().url();
      if (/^(data|blob|about):/i.test(requestUrl)) {
        await route.continue();
        return;
      }
      if (!/^https?:/i.test(requestUrl)) {
        await route.abort('blockedbyclient');
        return;
      }
      try {
        await assertSafeUrl(requestUrl);
        await route.continue();
      } catch {
        failedRequests.push({ url: requestUrl, reason: 'Blocked by public-reference network policy' });
        await route.abort('blockedbyclient');
      }
    });

    page.on('console', message => {
      if (message.type() === 'error' && errors.length < 25) errors.push(message.text().slice(0, 400));
    });
    page.on('pageerror', error => {
      if (errors.length < 25) errors.push(error.message.slice(0, 400));
    });
    page.on('requestfailed', request => {
      if (failedRequests.length < 30) {
        failedRequests.push({
          url: request.url(),
          reason: (request.failure()?.errorText || 'request failed').slice(0, 300)
        });
      }
    });
    page.on('response', response => {
      if (response.request().isNavigationRequest()) navigationStatus = response.status();
    });

    await page.goto(url.toString(), { waitUntil: 'domcontentloaded', timeout: 35000 });
    await page.waitForTimeout(700);
    await page.evaluate(() => Promise.race([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise(resolve => setTimeout(resolve, 2500))
    ]));

    const facts = await extractPageFacts(page);
    const finalUrl = page.url();
    await assertSafeUrl(finalUrl);

    const viewportPath = path.join(outputDir, 'viewport.png');
    await page.screenshot({ path: viewportPath, fullPage: false, animations: 'disabled' });

    const pageHeight = await page.evaluate(() => Math.max(
      document.documentElement.scrollHeight,
      document.body ? document.body.scrollHeight : 0
    ));
    let fullPagePath = null;
    let fullPageSkippedReason = null;
    if (pageHeight <= MAX_FULL_PAGE_HEIGHT) {
      fullPagePath = path.join(outputDir, 'full-page.png');
      await page.screenshot({ path: fullPagePath, fullPage: true, animations: 'disabled', timeout: 20000 });
    } else {
      fullPageSkippedReason = 'Page exceeds the configured full-page screenshot height cap';
    }

    if (options.recordVideo !== false) {
      await page.evaluate(async () => {
        const height = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
        const step = Math.max(400, Math.floor(window.innerHeight * 0.8));
        const count = Math.min(14, Math.ceil(height / step));
        for (let index = 0; index < count; index += 1) {
          window.scrollTo(0, Math.min(height, index * step));
          await new Promise(resolve => setTimeout(resolve, 220));
        }
        window.scrollTo(0, 0);
        await new Promise(resolve => setTimeout(resolve, 180));
      });
    }

    const report = {
      schemaVersion: 1,
      source: 'vexolith-reference-capture',
      status: 'captured_unverified',
      url: url.toString(),
      finalUrl,
      capturedAt,
      viewport,
      pageHeight,
      navigationStatus,
      robots,
      facts,
      consoleErrors: errors,
      failedRequests: failedRequests.slice(0, 30),
      fullPageSkippedReason,
      accessBoundary: facts.accessWallHint
        ? 'Possible sign-in/authentication wall detected; no attempt was made to bypass it.'
        : null,
      artifacts: {
        viewport: path.relative(projectRoot, viewportPath).replace(/\\/g, '/'),
        fullPage: fullPagePath ? path.relative(projectRoot, fullPagePath).replace(/\\/g, '/') : null,
        scrollVideo: null,
        report: path.relative(projectRoot, path.join(outputDir, 'report.json')).replace(/\\/g, '/')
      }
    };

    await context.close();
    context = null;
    if (options.recordVideo !== false && page.video()) {
      const originalVideoPath = await page.video().path();
      const finalVideoPath = path.join(outputDir, 'scroll.webm');
      await fs.rename(originalVideoPath, finalVideoPath).catch(async () => {
        await fs.copyFile(originalVideoPath, finalVideoPath);
        await fs.rm(originalVideoPath, { force: true });
      });
      videoPath = finalVideoPath;
      report.artifacts.scrollVideo = path.relative(projectRoot, videoPath).replace(/\\/g, '/');
    }

    await fs.writeFile(path.join(outputDir, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
    return {
      slug: referenceSlug,
      report,
      outputDir,
      evidence: {
        capturedAt,
        artifacts: [
          report.artifacts.viewport,
          report.artifacts.fullPage,
          report.artifacts.scrollVideo,
          report.artifacts.report
        ].filter(Boolean)
      }
    };
  } finally {
    if (context) await context.close().catch(() => undefined);
    if (browser) await browser.close().catch(() => undefined);
  }
}

module.exports = {
  captureReference,
  createUrlGuard,
  isPublicIp,
  robotsDisallowsPath,
  clampViewport
};
