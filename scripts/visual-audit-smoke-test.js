#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { auditLocalPage } = require('../reference-engine/local-audit');

async function main() {
  const root = path.resolve(__dirname, '..', '.artifacts');
  await fs.mkdir(root, { recursive: true });
  const server = http.createServer((request, response) => {
    if (request.url === '/mark.svg') {
      response.writeHead(200, { 'content-type': 'image/svg+xml' });
      response.end('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="#79d3c4"/></svg>');
      return;
    }
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    response.end([
      "<!doctype html>",
      "<html lang=\"en\">",
      "<head>",
      "<title>Local audit fixture</title>",
      "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">",
      "<style>",
      "body{font-family:system-ui;margin:0;padding:40px}",
      "main{max-width:900px;margin:auto}",
      "img{width:20px;height:20px}",
      ".hero{min-height:320px;background:#10141a;color:white;padding:24px}",
      "a{color:#145c52}",
      ".spacer{height:620px}",
      "[data-audit-reveal]{opacity:0;transform:translateY(20px)}",
      "[data-audit-reveal].is-visible{opacity:1;transform:none}",
      "</style>",
      "</head>",
      "<body>",
      "<main>",
      "<header><img src=\"/mark.svg\" alt=\"Fixture mark\"><a href=\"#details\">Read details</a></header>",
      "<section class=\"hero\"><h1>Local audit fixture</h1><p>Evidence from a local page.</p><button type=\"button\" aria-label=\"Continue\">Continue</button><button type=\"button\" aria-label=\"Icon action\"><svg aria-hidden=\"true\"></svg></button></section>",
      "<section id=\"details\"><h2>Details</h2><p>Responsive browser test content.</p></section>",
      "<div class=\"spacer\"></div>",
      "<section data-audit-reveal><h2>Reveal target one</h2></section>",
      "<div class=\"spacer\"></div>",
      "<section data-audit-reveal><h2>Reveal target two</h2></section>",
      "<div class=\"spacer\"></div>",
      "<section data-audit-reveal><h2>Reveal target three</h2></section>",
      "</main>",
      "<script>",
      "const observer = new IntersectionObserver(entries => {",
      "  for (const entry of entries) {",
      "    if (!entry.isIntersecting) continue;",
      "    entry.target.classList.add('is-visible');",
      "    observer.unobserve(entry.target);",
      "  }",
      "}, { threshold: .12 });",
      "document.querySelectorAll('[data-audit-reveal]').forEach(element => observer.observe(element));",
      "</script>",
      "</body>",
      "</html>"
    ].join('\n'));
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  try {
    const result = await auditLocalPage({
      url: 'http://127.0.0.1:' + address.port + '/',
      slug: 'fixture'
    }, { projectRoot: root });

    assert.equal(result.report.status, 'browser_evidence_captured_review_required');
    assert.equal(result.report.viewports.desktop.counts.headings, 5, 'Fixture includes the two original headings and three scroll-reveal headings');
    assert.equal(result.report.viewports.mobile.reducedMotion, 'no-preference');
    assert.equal(result.report.viewports.mobile.viewport.width, 390);
    assert.equal(result.report.viewports['small-mobile'].reducedMotion, 'reduce');
    assert.equal(result.report.viewports['small-mobile'].viewport.width, 360);
    assert.equal(result.report.viewports.reducedMotion.reducedMotion, 'reduce');
    assert.equal(result.report.viewports.reducedMotion.viewport.width, 1440);
    for (const viewport of Object.values(result.report.viewports)) {
      assert.equal(viewport.capturePreparation.reachedBottom, true, 'Viewport capture must first reveal the full page.');
    }
    assert.equal(result.report.viewports.mobile.document.horizontalOverflow, false);
    assert.deepEqual(result.report.viewports.desktop.failedImages, []);
    assert.equal(result.report.fullPagePreparation?.reachedBottom, true, 'Full-page capture must walk to the document bottom');
    assert.equal(result.report.scrollVideoPreparation?.reachedBottom, true, 'Scroll video must reach the document bottom');
    assert.ok(result.report.fullPagePreparation.steps >= 3, 'Full-page capture must traverse the long reveal fixture');
    assert.deepEqual(result.report.viewports.desktop.buttonsWithoutAccessibleName, [], 'ARIA-labelled icon button must be recognized');
    assert.deepEqual(result.report.viewports.desktop.linksWithoutAccessibleName, []);
    assert.ok(result.artifacts.length >= 6);
    assert.ok(result.report.scrollVideo, 'Local visual audit must preserve a paced scroll recording');
    for (const artifact of result.artifacts) {
      await fs.access(path.join(root, artifact));
    }
    console.log('Vexolith local visual audit smoke test passed: five viewport captures, mobile and desktop reduced motion, scroll-reveal activation, full-page traversal, image loading and screenshot artifacts.');
  } finally {
    await new Promise(resolve => server.close(resolve));
    
  }
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
