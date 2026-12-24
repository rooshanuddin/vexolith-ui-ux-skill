'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  recommendMotionStack,
  recommend3DStack,
  recommendMotionSystem,
  listMotionLibraries
} = require('../motion-architecture');

test('React motion stack favors Motion and filters by framework', () => {
  const result = recommendMotionStack({
    framework: 'react',
    purpose: ['micro-interactions', 'layout-transitions'],
    features: ['gesture', 'spring'],
    licensePolicy: 'permissive-only'
  });
  assert.ok(result.recommendations.some(item => item.id === 'motion'));
  assert.ok(result.recommendations.every(item => item.license.class === 'permissive'));
  assert.ok(!result.recommendations.some(item => item.id === 'threlte'));
  assert.ok(result.baseline.packages.length === 0);
});

test('free-commercial motion stack can select GSAP with an explicit custom-license notice', () => {
  const result = recommendMotionStack({
    framework: 'vanilla',
    purpose: ['complex-timelines', 'scroll-storytelling'],
    features: ['timeline', 'scroll'],
    licensePolicy: 'free-commercial'
  });
  const gsap = result.recommendations.find(item => item.id === 'gsap');
  assert.ok(gsap);
  assert.equal(gsap.license.class, 'custom-free-commercial');
  assert.ok(gsap.selectionReason.includes('custom license'));
});

test('permissive-only policy excludes custom GSAP license and React Bits Commons Clause source', () => {
  const result = recommendMotionStack({
    framework: 'react',
    purpose: ['animated-ui', 'micro-interactions'],
    features: ['timeline', 'backgrounds'],
    licensePolicy: 'permissive-only',
    productKind: 'agent-tool'
  });
  assert.ok(!result.recommendations.some(item => ['gsap', 'react-bits'].includes(item.id)));
  assert.ok(result.rejected.some(item => item.id === 'react-bits'));
  assert.ok(result.rejected.some(item => item.id === 'gsap'));
});

test('React Bits remains excluded from Vexolith-like agent tools even when explicitly allowed', () => {
  const result = recommendMotionStack({
    framework: 'react',
    purpose: ['animated-ui'],
    features: ['copy-source-components'],
    licensePolicy: 'free-commercial',
    productKind: 'agent-tool',
    allowRestrictedComponents: true
  });
  assert.ok(!result.recommendations.some(item => item.id === 'react-bits'));
  assert.ok(result.rejected.some(item => item.id === 'react-bits'));
});

test('React 3D architecture includes the Three/Fiber/Drei foundation and only requested extras', () => {
  const result = recommend3DStack({
    framework: 'react',
    sceneIntent: 'product-showcase',
    complexity: 'high',
    assetType: 'gltf',
    features: ['postprocessing', 'physics', 'timeline']
  });
  for (const id of ['three', 'react-three-fiber', 'drei', 'gltfjsx', 'react-three-postprocessing', 'react-three-rapier', 'theatre-core']) {
    assert.ok(result.recommendations.some(item => item.id === id), 'Missing: ' + id);
  }
  assert.ok(!result.recommendations.some(item => item.id === 'theatre-studio'));
  assert.ok(result.warnings.some(item => item.includes('native document scrolling')));
});

test('Svelte 3D architecture selects Threlte instead of React bindings', () => {
  const result = recommend3DStack({ framework: 'svelte', sceneIntent: 'product-showcase', assetType: 'procedural' });
  assert.ok(result.recommendations.some(item => item.id === 'threlte'));
  assert.ok(!result.recommendations.some(item => item.id === 'react-three-fiber'));
});

test('motion system produces a coherent token and choreography contract', () => {
  const result = recommendMotionSystem({
    framework: 'react',
    personality: ['precise', 'confident'],
    features: ['gesture', 'scroll'],
    requires3D: true,
    sceneIntent: 'product-showcase',
    sceneComplexity: 'moderate',
    assetType: 'procedural',
    reducedMotion: true
  });
  assert.equal(result.status, 'motion-system-blueprint-requires-design-review');
  assert.equal(result.tokens.durationMs.normal, 280);
  assert.equal(result.choreography.length, 5);
  assert.ok(result.threeDStack.recommendations.some(item => item.id === 'react-three-fiber'));
  assert.ok(result.accessibility.some(item => item.includes('prefers-reduced-motion')));
  assert.ok(result.motionShortlist.recommendations.some(item => item.selectedImplementation === 'motion'));
});

test('library registry exposes a substantial verified inventory and inspiration sources', () => {
  const result = listMotionLibraries();
  assert.ok(result.libraryCount >= 14);
  assert.ok(result.permissiveCount >= 10);
  assert.ok(result.inspirationSourceIds.includes('landing-love'));
  assert.ok(result.inspirationSourceIds.includes('motionsites-dev-domain-warning'));
});
