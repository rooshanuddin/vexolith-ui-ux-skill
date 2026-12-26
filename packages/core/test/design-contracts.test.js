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

test('token validator rejects malformed colors and typography ranges', () => {
  const result = validateTokenSystem({
    colors: { ink: 'navy' },
    contrastPairs: [],
    typography: { body: { family: 'Inter', sizePx: 8, lineHeight: 3 } },
    spacing: { sm: -1 },
    motion: { reducedMotion: 'none', staticFallback: false, durations: { slow: 5000 } }
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.length >= 5);
});

test('release gate rejects not-applicable status without an explanation', () => {
  const gates = {};
  for (const id of RELEASE_GATES) gates[id] = { status: 'pass', evidence: ['verified/' + id] };
  gates.legal = { status: 'not_applicable' };
  const result = evaluateReleaseReadiness({ gates });
  assert.equal(result.productionReady, false);
  assert.ok(result.errors.some(error => error.includes('not_applicable without a reason')));
});

test('release readiness accepts justified visual media without forcing a Three.js scene', () => {
  const gates = {};
  for (const id of RELEASE_GATES) gates[id] = { status: 'pass', evidence: ['evidence/' + id + '.json'] };
  const medium = {
    id: 'photography',
    rationale: 'Authentic photography explains the menu and product while protecting low-end mobile performance.',
    businessPurpose: 'Show the signature product and help visitors choose quickly.',
    signatureMoment: 'The product hero leads directly into interactive menu discovery.',
    fallback: 'Static, optimised responsive food photography.',
    mobileAdaptation: 'Single-column, thumb-friendly menu with a persistent order action.'
  };
  gates.threeDScene = { status: 'not_applicable', reason: 'The approved concept is photography-led and does not benefit from a live spatial renderer.' };
  const visual = evaluateReleaseReadiness({ deliverableType: 'visual_website', visualMedium: medium, gates });
  assert.equal(visual.productionReady, true, JSON.stringify(visual));
  assert.ok(visual.notApplicable.includes('threeDScene'));

  const visualMediumNotApplicable = evaluateReleaseReadiness({
    deliverableType: 'visual_website',
    visualMedium: medium,
    gates: {
      ...gates,
      visualMedium: { status: 'not_applicable', reason: 'The model chose to skip this gate.' }
    }
  });
  assert.equal(visualMediumNotApplicable.productionReady, false);
  assert.ok(visualMediumNotApplicable.errors.some(error => error.includes('passing visual-medium gate')));

  const nonVisualFalsePass = evaluateReleaseReadiness({
    deliverableType: 'non_visual',
    nonVisualReason: 'This is an MCP-only runtime with no user-facing visual interface.',
    gates: {
      ...gates,
      visualMedium: { status: 'pass', evidence: ['evidence/visual-medium.json'] }
    }
  });
  assert.equal(nonVisualFalsePass.productionReady, false);
  assert.ok(nonVisualFalsePass.errors.some(error => error.includes('mark the visual-medium gate not_applicable')));

  const non3DButSceneMarkedPass = evaluateReleaseReadiness({
    deliverableType: 'visual_website',
    visualMedium: medium,
    gates: { ...gates, threeDScene: { status: 'pass', evidence: ['reports/no-scene.json'] } }
  });
  assert.equal(non3DButSceneMarkedPass.productionReady, false);
  assert.ok(non3DButSceneMarkedPass.errors.some(error => error.includes('non-live-3D visual medium must mark')));

  const invalidGpuBudget = evaluateReleaseReadiness({
    deliverableType: 'visual_website',
    visualMedium: {
      ...medium,
      id: 'live-3d',
      performanceBudget: { startupMs: 1200, gpuMemoryMB: 96, maxDpr: 1.5, drawCalls: 80, assetWeightMB: 0 }
    },
    gates: { ...gates, threeDScene: { status: 'pass', evidence: ['reports/live-scene.json'] } }
  });
  assert.equal(invalidGpuBudget.productionReady, false);
  assert.ok(invalidGpuBudget.errors.some(error => error.includes('performanceBudget.assetWeightMB must be a positive finite number.')));

  const forcedSceneWithoutJustification = evaluateReleaseReadiness({
    deliverableType: 'visual_website',
    visualMedium: { ...medium, id: 'live-3d' },
    gates: { ...gates, threeDScene: { status: 'not_applicable', reason: 'Not implemented.' } }
  });
  assert.equal(forcedSceneWithoutJustification.productionReady, false);
  assert.ok(forcedSceneWithoutJustification.errors.some(error => error.includes('live-3d')));

  const nonVisualGates = { ...gates,
    visualMedium: { status: 'not_applicable', reason: 'MCP runtime has no user-facing visual medium.' },
    threeDScene: { status: 'not_applicable', reason: 'MCP runtime has no user-facing scene.' }
  };
  const missingProjectReason = evaluateReleaseReadiness({ deliverableType: 'non_visual', gates: nonVisualGates });
  assert.equal(missingProjectReason.productionReady, false);
  assert.ok(missingProjectReason.errors.some(error => error.includes('report.nonVisualReason')));

  const valid = evaluateReleaseReadiness({
    deliverableType: 'non_visual',
    nonVisualReason: 'This release is an MCP-only runtime with no user-facing visual interface.',
    gates: nonVisualGates
  });
  assert.equal(valid.productionReady, true, JSON.stringify(valid));
  assert.ok(valid.notApplicable.includes('threeDScene'));
  assert.ok(valid.notApplicable.includes('visualMedium'));
});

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

test('token validator rejects empty token systems instead of returning a false pass', () => {
  const result = validateTokenSystem({});
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes('semantic role')));
  assert.ok(result.errors.some(error => error.includes('contrastPairs')));
  assert.ok(result.errors.some(error => error.includes('typography')));
  assert.ok(result.errors.some(error => error.includes('spacing')));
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
  const visualMedium = {
    id: 'dom-css',
    rationale: "Semantic DOM content and CSS composition serve the user's editorial and conversion tasks without a GPU dependency.",
    businessPurpose: 'Present clear product content and a direct conversion path.',
    signatureMoment: 'A typographic narrative reveals the product proposition before the primary action.',
    fallback: 'The complete experience remains usable as semantic HTML without animation or media runtime.',
    mobileAdaptation: 'Single-column touch-first composition with every primary action in the DOM.'
  };
  gates.threeDScene = { status: 'not_applicable', reason: 'The approved DOM/CSS direction has no spatial task that benefits from a live Three.js renderer.' };
  const good = evaluateReleaseReadiness({ deliverableType: 'visual_product', visualMedium, gates });
  assert.equal(good.productionReady, true, JSON.stringify(good));

  delete gates.security;
  const missing = evaluateReleaseReadiness({ deliverableType: 'visual_product', visualMedium, gates });
  assert.equal(missing.productionReady, false);
  assert.ok(missing.blocked.includes('security'));

  gates.security = { status: 'pass' };
  gates.build = { status: 'pass' };
  const noEvidence = evaluateReleaseReadiness({ deliverableType: 'visual_product', visualMedium, gates });
  assert.equal(noEvidence.productionReady, false);
  assert.ok(noEvidence.errors.some(error => error.includes('without evidence')));
});

test('release evaluator rejects unsupported deliverable types', () => {
  const gates = {};
  for (const id of RELEASE_GATES) gates[id] = { status: 'pass', evidence: ['reports/' + id + '.json'] };
  const result = evaluateReleaseReadiness({ deliverableType: 'maybe_visual', gates });
  assert.equal(result.productionReady, false);
  assert.ok(result.errors.some(error => error.includes('deliverableType must be')));
});

test('architecture validator requires a business-specific Three.js scene with a tested fallback', () => {
  const result = validatePageArchitecture({
    primaryConversion: 'book',
    sections: [
      { id: 'hero', type: 'hero', title: 'Explore', visitorQuestion: 'What is here?', contentJob: 'Orient visitors', rendering: 'mixed' },
      { id: 'book', type: 'conversion', title: 'Book', visitorQuestion: 'When can I visit?', contentJob: 'Complete booking', rendering: 'dom', actions: [{ id: 'book' }] }
    ],
    threeDScene: {
      sectionId: 'hero',
      businessPurpose: 'Help guests understand the actual cabin layout',
      visualMetaphor: 'A navigable cutaway of the real cabin',
      businessSpecific: true,
      renderer: 'three.js',
      fallback: 'Static labelled floor-plan image',
      reducedMotion: 'static',
      performanceBudget: { maxDpr: 1.5 }
    }
  });
  assert.equal(result.valid, true, result.errors.join('; '));
});

test('motion validator accepts focus and drag triggers required by the interaction system', () => {
  const result = validateMotionPlan({ sequences: [
    { id: 'focus-state', trigger: 'focus', durationMs: 160, reducedMotion: 'simplified', fallback: 'Visible focus ring', mobileBehavior: 'Persistent focus state' },
    { id: 'model-drag', trigger: 'drag', durationMs: 300, reducedMotion: 'static', fallback: 'Static scene poster', mobileBehavior: 'Touch drag with keyboard alternatives' }
  ] });
  assert.equal(result.valid, true, result.errors.join('; '));
});

test('motion validator permits bounded ambient loop cycles and validates easing curves', () => {
  const valid = validateMotionPlan({ sequences: [{
    id: 'ambient-marquee', trigger: 'time', durationMs: 24000, loop: true,
    easing: 'linear', reducedMotion: 'static', fallback: 'Static wrapped logo list',
    mobileBehavior: 'Use native horizontal scrolling'
  }] });
  assert.equal(valid.valid, true);
  const invalidDuration = validateMotionPlan({ sequences: [{
    id: 'unbounded-loop', trigger: 'time', durationMs: 90000, loop: true,
    easing: 'linear', reducedMotion: 'static', fallback: 'Static state',
    mobileBehavior: 'Static state'
  }] });
  assert.equal(invalidDuration.valid, false);
  const invalidEasing = validateMotionPlan({ sequences: [{
    id: 'bad-easing', trigger: 'hover', durationMs: 200, easing: 'ease-magical',
    reducedMotion: 'static', fallback: 'Static state', mobileBehavior: 'Tap state'
  }] });
  assert.equal(invalidEasing.valid, false);
});
