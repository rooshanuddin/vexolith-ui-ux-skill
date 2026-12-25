'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { validateDesignConformance, REQUIRED_VIEWPORTS, REQUIRED_MANUAL_CHECKS } = require('../design-conformance');

const hash = value => crypto.createHash('sha256').update(value).digest('hex');

async function fixture(root) {
  const paths = [];
  const write = async relative => {
    const destination = path.join(root, ...relative.split('/'));
    await fs.mkdir(path.dirname(destination), { recursive: true });
    const contents = 'evidence:' + relative;
    await fs.writeFile(destination, contents);
    paths.push({ path: relative, sha256: hash(contents) });
    return paths[paths.length - 1];
  };
  const viewportEvidence = [];
  for (const [id, size] of Object.entries(REQUIRED_VIEWPORTS)) {
    const artifact = await write('evidence/screenshots/' + id + '.png');
    viewportEvidence.push({ id, ...size, ...artifact });
  }
  const interaction = await write('evidence/interactions/reserve.json');
  const motion = await write('evidence/interactions/hero-motion.json');
  const manualChecks = [];
  for (const id of REQUIRED_MANUAL_CHECKS) {
    const artifact = await write('evidence/review/' + id + '.md');
    manualChecks.push({ id, status: 'pass', notes: 'Reviewed against the approved contract.', evidencePaths: [artifact.path] });
  }
  return { viewportEvidence, interaction, motion, manualChecks };
}

test('conformance passes only when actual rendered facts match the approved design contract', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-conformance-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const artifacts = await fixture(root);
  const expectedContract = {
    id: 'restaurant-direction',
    version: 2,
    sha256: 'a'.repeat(64),
    requiredTokens: { '--color-canvas': '#f7f0e7', '--font-display': 'Editorial Serif' },
    requiredFonts: ['Editorial Serif'],
    requiredSectionIds: ['hero', 'menu', 'booking'],
    requiredAssetPaths: ['assets/signature-dish.webp'],
    requiredInteractionIds: ['reserve'],
    requiredMotionSequenceIds: ['hero-reveal']
  };
  const report = {
    schemaVersion: 1,
    contract: { id: expectedContract.id, version: expectedContract.version, sha256: expectedContract.sha256 },
    implementationAgentId: 'opencode-agent',
    reviewer: { id: 'independent-reviewer', reviewedAt: '2026-12-25T12:00:00.000Z', decision: 'pass', summary: 'Matches approved direction.' },
    viewportEvidence: artifacts.viewportEvidence,
    renderedFacts: {
      resolvedTokens: { '--color-canvas': '#f7f0e7', '--font-display': 'Editorial Serif' },
      loadedFonts: ['Editorial Serif'],
      computedFontFamilies: ['Editorial Serif'],
      visibleSectionIds: ['hero', 'menu', 'booking'],
      loadedAssetPaths: ['assets/signature-dish.webp'],
      testedInteractions: [{ id: 'reserve', status: 'pass', evidencePath: artifacts.interaction.path, sha256: artifacts.interaction.sha256 }],
      testedMotionSequences: [{ id: 'hero-reveal', status: 'pass', evidencePath: artifacts.motion.path, sha256: artifacts.motion.sha256 }],
      essentialContentAvailableWithoutCanvas: true
    },
    browserAudit: { consoleErrors: [], failedRequests: [], blockedExternalRequests: [], viewports: { desktop: { horizontalOverflow: false, failedImages: 0, duplicateIds: 0, linksWithoutAccessibleName: 0, buttonsWithoutAccessibleName: 0 }, tablet: { horizontalOverflow: false, failedImages: 0, duplicateIds: 0, linksWithoutAccessibleName: 0, buttonsWithoutAccessibleName: 0 }, mobile: { horizontalOverflow: false, failedImages: 0, duplicateIds: 0, linksWithoutAccessibleName: 0, buttonsWithoutAccessibleName: 0 }, reducedMotion: { horizontalOverflow: false, failedImages: 0, duplicateIds: 0, linksWithoutAccessibleName: 0, buttonsWithoutAccessibleName: 0 } } },
    manualChecks: artifacts.manualChecks
  };
  const result = await validateDesignConformance(report, { expectedContract, projectRoot: root });
  assert.equal(result.passed, true, JSON.stringify(result, null, 2));
});

test('conformance rejects implementer self-review, token drift and missing evidence', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-conformance-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const artifacts = await fixture(root);
  const expectedContract = {
    id: 'restaurant-direction', version: 1, sha256: 'b'.repeat(64),
    requiredTokens: { '--color-canvas': '#f7f0e7' },
    requiredFonts: [], requiredSectionIds: [], requiredAssetPaths: [],
    requiredInteractionIds: [], requiredMotionSequenceIds: []
  };
  const report = {
    schemaVersion: 1,
    contract: { id: expectedContract.id, version: 1, sha256: expectedContract.sha256 },
    implementationAgentId: 'agent-a',
    reviewer: { id: 'agent-a', reviewedAt: '2026-12-25T12:00:00.000Z', decision: 'pass', summary: 'Looks good.' },
    viewportEvidence: artifacts.viewportEvidence,
    renderedFacts: {
      resolvedTokens: { '--color-canvas': '#fff' },
      loadedFonts: [], computedFontFamilies: [], visibleSectionIds: [], loadedAssetPaths: [],
      testedInteractions: [], testedMotionSequences: [], essentialContentAvailableWithoutCanvas: false
    },
    manualChecks: artifacts.manualChecks
  };
  const result = await validateDesignConformance(report, { expectedContract, projectRoot: root });
  assert.equal(result.passed, false);
  assert.ok(result.errors.some(item => item.includes('must not be the implementation agent')));
  assert.ok(result.failures.some(item => item.includes('token')));
  assert.ok(result.failures.some(item => item.includes('without canvas')));
});

test('a declared font family must be both computed and actually loaded', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-conformance-font-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const artifacts = await fixture(root);
  const expectedContract = {
    id: 'restaurant-direction', version: 1, sha256: 'e'.repeat(64),
    requiredTokens: {}, requiredFonts: ['Editorial Serif'], requiredSectionIds: [],
    requiredAssetPaths: [], requiredInteractionIds: [], requiredMotionSequenceIds: []
  };
  const report = {
    schemaVersion: 1,
    contract: { id: expectedContract.id, version: 1, sha256: expectedContract.sha256 },
    implementationAgentId: 'builder',
    reviewer: { id: 'reviewer', reviewedAt: '2026-12-25T12:00:00.000Z', decision: 'pass', summary: 'Reviewed' },
    viewportEvidence: artifacts.viewportEvidence,
    renderedFacts: {
      resolvedTokens: {}, loadedFonts: [], computedFontFamilies: ['Editorial Serif'],
      visibleSectionIds: [], loadedAssetPaths: [], testedInteractions: [], testedMotionSequences: [],
      essentialContentAvailableWithoutCanvas: true
    },
    browserAudit: {
      consoleErrors: [], failedRequests: [], blockedExternalRequests: [],
      viewports: Object.fromEntries(Object.keys(REQUIRED_VIEWPORTS).map(id => [id, {
        horizontalOverflow: false, failedImages: 0, duplicateIds: 0,
        linksWithoutAccessibleName: 0, buttonsWithoutAccessibleName: 0
      }]))
    },
    manualChecks: artifacts.manualChecks
  };
  const result = await validateDesignConformance(report, { expectedContract, projectRoot: root });
  assert.equal(result.passed, false);
  assert.ok(result.failures.some(item => item.includes('not used by the rendered composition')));
});

test('browser audit failures block design conformance even when design tokens match', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-conformance-browser-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const artifacts = await fixture(root);
  const expectedContract = {
    id: 'restaurant-direction', version: 1, sha256: 'd'.repeat(64),
    requiredTokens: { '--color-canvas': '#f7f0e7' },
    requiredFonts: [], requiredSectionIds: [], requiredAssetPaths: [],
    requiredInteractionIds: [], requiredMotionSequenceIds: []
  };
  const report = {
    schemaVersion: 1,
    contract: { id: expectedContract.id, version: 1, sha256: expectedContract.sha256 },
    implementationAgentId: 'builder',
    reviewer: { id: 'reviewer', reviewedAt: '2026-12-25T12:00:00.000Z', decision: 'pass', summary: 'Reviewed' },
    viewportEvidence: artifacts.viewportEvidence,
    renderedFacts: {
      resolvedTokens: { '--color-canvas': '#f7f0e7' }, loadedFonts: [], computedFontFamilies: [],
      visibleSectionIds: [], loadedAssetPaths: [], testedInteractions: [], testedMotionSequences: [],
      essentialContentAvailableWithoutCanvas: true
    },
    browserAudit: {
      consoleErrors: ['Uncaught TypeError'], failedRequests: [], blockedExternalRequests: [],
      viewports: {
        desktop: { horizontalOverflow: false, failedImages: 0, duplicateIds: 0, linksWithoutAccessibleName: 0, buttonsWithoutAccessibleName: 0 },
        tablet: { horizontalOverflow: false, failedImages: 0, duplicateIds: 0, linksWithoutAccessibleName: 0, buttonsWithoutAccessibleName: 0 },
        mobile: { horizontalOverflow: true, failedImages: 1, duplicateIds: 0, linksWithoutAccessibleName: 0, buttonsWithoutAccessibleName: 0 },
        reducedMotion: { horizontalOverflow: false, failedImages: 0, duplicateIds: 0, linksWithoutAccessibleName: 0, buttonsWithoutAccessibleName: 0 }
      }
    },
    manualChecks: artifacts.manualChecks
  };
  const result = await validateDesignConformance(report, { expectedContract, projectRoot: root });
  assert.equal(result.passed, false);
  assert.ok(result.failures.some(item => item.includes('console')));
  assert.ok(result.failures.some(item => item.includes('horizontal overflow')));
  assert.ok(result.failures.some(item => item.includes('failed images')));
});

test('malformed expected design contract is rejected instead of silently weakening checks', async () => {
  const result = await validateDesignConformance({
    schemaVersion: 1,
    contract: { id: 'x', version: 1, sha256: 'c'.repeat(64) },
    implementationAgentId: 'builder',
    reviewer: { id: 'reviewer', reviewedAt: '2026-12-25T12:00:00.000Z', decision: 'pass', summary: 'reviewed' },
    renderedFacts: { resolvedTokens: {}, loadedFonts: [], visibleSectionIds: [], loadedAssetPaths: [], testedInteractions: [], testedMotionSequences: [], essentialContentAvailableWithoutCanvas: true },
    viewportEvidence: [],
    manualChecks: []
  }, {
    expectedContract: { id: 'x', version: 1, sha256: 'c'.repeat(64), requiredTokens: 'not-an-object', requiredFonts: 'not-an-array' },
    projectRoot: '/does-not-exist'
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(item => item.includes('requiredTokens must be an object')));
  assert.ok(result.errors.some(item => item.includes('requiredFonts must be an array')));
});

test('missing independent viewport and manual evidence blocks conformance', async () => {
  const result = await validateDesignConformance({
    schemaVersion: 1,
    contract: { id: 'x', version: 1, sha256: 'c'.repeat(64) },
    implementationAgentId: 'builder',
    reviewer: { id: 'reviewer', reviewedAt: '2026-12-25T12:00:00.000Z', decision: 'pass', summary: 'reviewed' },
    renderedFacts: { resolvedTokens: {}, loadedFonts: [], visibleSectionIds: [], loadedAssetPaths: [], testedInteractions: [], testedMotionSequences: [], essentialContentAvailableWithoutCanvas: true },
    viewportEvidence: [],
    manualChecks: []
  }, { expectedContract: { id: 'x', version: 1, sha256: 'c'.repeat(64) }, projectRoot: '/does-not-exist' });
  assert.equal(result.passed, false);
  assert.equal(result.status, 'blocked');
  assert.ok(result.blocked.some(item => item.includes('missing desktop viewport evidence')));
});
