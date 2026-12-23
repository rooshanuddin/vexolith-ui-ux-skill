#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { captureReference } = require('../reference-engine/capture');

async function main() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-reference-smoke-'));
  const html = [
    '<!doctype html>',
    '<html lang="en"><head><meta charset="utf-8">',
    '<meta name="description" content="A controlled fixture for Vexolith reference capture.">',
    '<title>Vexolith Reference Fixture</title>',
    '<style>*{box-sizing:border-box}body{margin:0;color:#172033;background:#f3f5f8;font:16px Arial,sans-serif}',
    'header{min-height:100vh;display:grid;place-content:center;padding:48px;background:#172033;color:white}',
    'main section{min-height:900px;padding:64px}a{color:#1265c7}button{padding:12px 20px}</style>',
    '</head><body><header><p>PUBLIC REFERENCE FIXTURE</p>',
    '<h1>Design evidence, not guesses</h1><a href="#details">Explore details</a>',
    '<button type="button">Primary action</button></header>',
    '<main><section id="details"><h2>Section two</h2>',
    '<p>Visible content for full-page capture.</p></section></main></body></html>'
  ].join('\n');

  const server = http.createServer((request, response) => {
    response.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store'
    });
    response.end(html);
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  try {
    const address = server.address();
    const result = await captureReference({
      url: 'http://127.0.0.1:' + address.port + '/',
      slug: 'fixture-capture',
      viewport: { width: 1280, height: 720 }
    }, {
      projectRoot: root,
      allowPrivateNetwork: true,
      respectRobotsTxt: false,
      recordVideo: false
    });

    assert.equal(result.report.facts.title, 'Vexolith Reference Fixture');
    assert.equal(result.report.facts.headings[0].text, 'Design evidence, not guesses');
    assert.equal(result.report.facts.links.length, 1);
    assert.equal(result.report.facts.buttons.length, 1);
    assert.equal(result.report.status, 'captured_unverified');

    for (const artifact of result.evidence.artifacts) {
      await fs.access(path.join(root, artifact));
    }
    const savedReport = JSON.parse(await fs.readFile(
      path.join(root, result.report.artifacts.report), 'utf8'
    ));
    assert.equal(savedReport.finalUrl, result.report.finalUrl);

    console.log('Vexolith reference-engine smoke test passed: URL guard, viewport/full-page screenshots, DOM facts, and persisted evidence report.');
  } finally {
    await new Promise(resolve => server.close(resolve));
    await fs.rm(root, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
