'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  contrastRatio,
  evaluateContrast,
  validateTokenSystem,
  validatePageArchitecture,
  validateMotionPlan,
  evaluateReleaseReadiness,
  RELEASE_GATES
} = require('../design-contracts');

test('contrast ratio follows WCAG relative luminance calculation', () => {
  assert.equal(contrastRatio('#000000', '#ffffff'), 21);
  assert.equal(evaluateContrast('#777777', '#ffffff').passes, false);
  assert.equal(evaluateContrast('#000000', '#ffffff').passes, true);
});

test('token validator flags insufficient contrast and missing reduced-motion fallback', () => {
  const result = validateTokenSystem({
    colors: { text: '#777777', surface: '#ffffff' },
    contrastPairs: [{ foreground: 'text', background: 'surface', usage: 'normalText' }],
    typography: { body: { family: 'Inter', sizePx: 16, lineHeight: 1.5 } },
    spacing: { sm: 8, md: 16 },
    motion: { durations: { short: 180 } }
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes('contrast')));
  assert.ok(result.errors.some(error => error.includes('reducedMotion')));
});

test('token validator accepts a complete accessible token contract', () => {
  const result = validateTokenSystem({
    colors: { ink: '#111111', paper: '#ffffff' },
    contrastPairs: [{ foreground: 'ink', background: 'paper', usage: 'normalText' }],
    typography: { body: { family: 'Inter', sizePx: 16, lineHeight: 1.5 } },
    spacing: { sm: 8, md: 16 },
    motion: { reducedMotion: 'static', staticFallback: true, durations: { short: 180 } }
  });
  assert.equal(result.valid, true);
});

test('architecture validator requires meaningful sections and DOM equivalents', () => {
  const result = validatePageArchitecture({
    primaryConversion: 'request-demo',
    sections: [
      { id: 'hero', type: 'hero', title: 'Build', visitorQuestion: 'What is it?', contentJob: 'Explain', rendering: 'canvas', essentialInformation: true },
      { id: 'convert', type: 'conversion', title: 'Start', visitorQuestion: 'How?', contentJob: 'Convert', rendering: 'dom', actions: [{ id: 'request-demo' }] }
    ]
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes('DOM equivalent')));
});

test('motion validator requires reduced-motion, mobile fallback and native scroll', () => {
  const result = validateMotionPlan({
    sequences: [{
      id: 'hero-scroll',
      trigger: 'scroll',
      durationMs: 1800,
      reducedMotion: 'static',
      fallback: 'Static hero image',
      mobileBehavior: 'Display still artwork',
      nativeScroll: false,
      scrollHijack: true
    }]
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes('native scrolling')));
  assert.ok(result.errors.some(error => error.includes('hijack')));
});

test('release gate cannot pass without evidence or all required gates', () => {
  const gates = {};
  for (const id of RELEASE_GATES) gates[id] = { status: 'pass', evidence: ['reports/' + id + '.json'] };
  const good = evaluateReleaseReadiness({ gates });
  assert.equal(good.productionReady, true);

  delete gates.security;
  const missing = evaluateReleaseReadiness({ gates });
  assert.equal(missing.productionReady, false);
  assert.ok(missing.blocked.includes('security'));

  gates.security = { status: 'pass' };
  const noEvidence = evaluateReleaseReadiness({ gates });
  assert.equal(noEvidence.productionReady, false);
  assert.ok(noEvidence.errors.some(error => error.includes('without evidence')));
});
