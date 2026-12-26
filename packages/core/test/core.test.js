'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const {
  createProject, validateReference, transitionProject, addReference, addArtifact,
  ProjectStore, safeId, getVerticalPolicy, evaluateWebGLNeed, getReferencePriority, PHASES, addDecision, migrateProject
} = require('../index');

test('creates a normalized project for a supported vertical', () => {
  const project = createProject({
    name: 'Prime N Tech', vertical: 'agency',
    objective: 'Generate qualified project inquiries'
  }, { now: () => '2026-12-23T12:00:00.000Z' });
  assert.equal(project.id, 'prime-n-tech');
  assert.equal(project.phase, 'brief');
  assert.equal(project.schemaVersion, 2);
});

test('rejects unknown verticals and missing business objectives', () => {
  assert.throws(() => createProject({ name: 'Test', vertical: 'crypto', objective: 'Sell' }), /vertical/);
  assert.throws(() => createProject({ name: 'Test', vertical: 'agency' }), /objective/);
});

test('an observed reference requires captured evidence', () => {
  assert.throws(() => validateReference({
    url: 'https://example.com', status: 'observed', observation: 'A pinned hero sequence'
  }), /evidence artifact/);
  assert.equal(validateReference({
    url: 'https://example.com', status: 'observed', observation: 'A pinned hero sequence',
    evidence: { capturedAt: '2026-12-23T12:00:00Z', artifacts: ['captures/hero.png'] }
  }), true);
});

test('inferred references are not promoted to observed', () => {
  const project = createProject({ name: 'Test', vertical: 'saas', objective: 'Explain the product' });
  const next = addReference(project, {
    url: 'https://example.com', status: 'inferred',
    observation: 'Likely uses a staged product reveal'
  });
  assert.equal(next.references.length, 1);
  assert.equal(next.references[0].status, 'inferred');
});

test('phase transitions must be sequential', () => {
  const project = createProject({ name: 'Test', vertical: 'fashion', objective: 'Sell the collection' });
  assert.throws(() => transitionProject(project, 'design'), /invalid phase transition/);
  const next = transitionProject(project, 'research');
  assert.equal(next.phase, 'research');
  assert.deepEqual(next.completedPhases, ['brief']);
});

test('artifact paths cannot escape the project directory', () => {
  const project = createProject({ name: 'Test', vertical: 'restaurant', objective: 'Drive table reservations' });
  assert.throws(() => addArtifact(project, 'spec', '../outside.md'), /safe project-relative/);
  assert.throws(() => safeId('../escape'), /lowercase alphanumeric/);
});

test('vertical policy is specific and rejects unknown categories', () => {
  assert.equal(getVerticalPolicy('restaurant').motion, 'restrained');
  assert.equal(getVerticalPolicy('paas').primaryConversion, 'start-building');
  assert.throws(() => getVerticalPolicy('generic'), /unsupported vertical/);
});

test('WebGL/Three.js is recommended only when design value justifies its measured cost', () => {
  const constrained = evaluateWebGLNeed({
    storytellingValue: 1, spatialValue: 1, interactionValue: 1, brandValue: 1,
    performanceBudgetAvailable: false, fallbackAvailable: true
  });
  assert.equal(constrained.required, false);
  assert.equal(constrained.justified, true);
  assert.equal(constrained.ready, false);
  assert.equal(constrained.sceneComplexity, 'low');
  assert.ok(constrained.reasons.some(reason => reason.includes('performance budget')));

  const ready = evaluateWebGLNeed({
    storytellingValue: 0.9, spatialValue: 0.9, interactionValue: 0.8, brandValue: 0.9,
    performanceBudgetAvailable: true, fallbackAvailable: true
  });
  assert.equal(ready.required, false);
  assert.equal(ready.justified, true);
  assert.equal(ready.ready, true);

  const lowValue = evaluateWebGLNeed({ storytellingValue: 0.1, spatialValue: 0.1, interactionValue: 0.1, brandValue: 0.1 });
  assert.equal(lowValue.required, false);
  assert.equal(lowValue.justified, false);
  assert.equal(lowValue.ready, true);
  assert.equal(ready.sceneComplexity, 'rich');
});

test('reference priority is stable and OpenRouter remains first', () => {
  const references = getReferencePriority();
  assert.equal(references[0].id, 'openrouter-universe');
  assert.deepEqual(references.map(x => x.priority), [1, 2, 3]);
});

test('project store persists state and protects project identity', async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-test-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const first = new ProjectStore(root);
  const created = await first.create({
    name: 'Persistent Project', vertical: 'paas',
    objective: 'Explain the developer platform'
  });
  assert.equal(created.id, 'persistent-project');
  await assert.rejects(first.update('persistent-project', draft => {
    draft.id = 'other-project';
  }), /immutable/);
  const second = new ProjectStore(root);
  const loaded = await second.get('persistent-project');
  assert.equal(loaded.name, 'Persistent Project');
  assert.equal(loaded.vertical, 'paas');
});

test('project decisions are uniquely recorded with an audit trail', () => {
  const project = createProject({ name: 'Decision Test', vertical: 'agency', objective: 'Create a product site' });
  const first = addDecision(project, {
    id: 'hero-metaphor',
    summary: 'Use modular developer tooling as the visual metaphor.',
    rationale: 'It makes the product mechanics understandable.',
    alternatives: ['Generic abstract 3D'],
    evidence: ['benchmarks/reference-outputs/vexolith-landing/creative-direction.md']
  });
  assert.equal(first.decisions.length, 1);
  assert.throws(() => addDecision(first, {
    id: 'hero-metaphor',
    summary: 'Duplicate decision'
  }), /already exists/);
});

test('workflow phases match the documented 11-phase sequence', () => {
  assert.deepEqual(PHASES, [
    'brief', 'research', 'strategy', 'design', 'architecture',
    'motion', 'implementation', 'verification', 'production', 'distribution', 'handoff'
  ]);
  const project = createProject({ name: 'Release Test', vertical: 'saas', objective: 'Ship the product' });
  assert.throws(() => transitionProject(project, 'production'), /invalid phase transition/);
  const research = transitionProject(project, 'research');
  const strategy = transitionProject(research, 'strategy');
  const design = transitionProject(strategy, 'design');
  const architecture = transitionProject(design, 'architecture');
  assert.equal(transitionProject(architecture, 'motion').phase, 'motion');
});

test('migrates v1 projects into the documented phase order without losing progress', () => {
  const legacy = {
    schemaVersion: 1, id: 'legacy-project', name: 'Legacy project',
    vertical: 'saas', objective: 'Ship the product', audience: null, constraints: [],
    phase: 'handoff',
    completedPhases: ['brief', 'research', 'strategy', 'design', 'motion', 'implementation', 'verification'],
    artifacts: {}, references: [], decisions: [], submissions: [], releaseReports: [],
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z'
  };
  const migrated = migrateProject(legacy);
  assert.equal(migrated.schemaVersion, 2);
  assert.equal(migrated.phase, 'production');
  assert.ok(migrated.completedPhases.includes('architecture'));
  assert.ok(!migrated.completedPhases.includes('handoff'));
  assert.equal(legacy.schemaVersion, 1);
});

test('project store persists migrated legacy state on first read', async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-migrate-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const file = path.join(root, '.vexolith', 'projects', 'old-project.json');
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify({
    schemaVersion: 1, id: 'old-project', name: 'Old project', vertical: 'saas',
    objective: 'Ship a product', audience: null, constraints: [],
    phase: 'production',
    completedPhases: ['brief', 'research', 'strategy', 'design', 'motion', 'implementation', 'verification', 'handoff'],
    artifacts: {}, references: [], decisions: [], submissions: [], releaseReports: [],
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z'
  }), 'utf8');
  const store = new ProjectStore(root);
  const loaded = await store.get('old-project');
  assert.equal(loaded.schemaVersion, 2);
  assert.equal(loaded.phase, 'production');
  assert.ok(loaded.completedPhases.includes('architecture'));
  assert.ok(!loaded.completedPhases.includes('handoff'));
  const persisted = JSON.parse(await fs.readFile(file, 'utf8'));
  assert.equal(persisted.schemaVersion, 2);
});

test('project store lists valid records with optional vertical and phase filters', async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-list-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const store = new ProjectStore(root);
  await store.create({ name: 'Agency Project', vertical: 'agency', objective: 'Get leads' });
  await store.create({ name: 'SaaS Project', vertical: 'saas', objective: 'Start trials' });
  const all = await store.list();
  assert.equal(all.projects.length, 2);
  const agency = await store.list({ vertical: 'agency' });
  assert.equal(agency.projects.length, 1);
  assert.equal(agency.projects[0].vertical, 'agency');
  await assert.rejects(store.list({ limit: 0 }), /between 1 and 500/);
});

test('concurrent creation cannot silently overwrite the same project', async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-lock-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const store = new ProjectStore(root);
  const input = { name: 'One Project', vertical: 'agency', objective: 'Generate inquiries' };
  const outcomes = await Promise.allSettled([store.create(input), store.create(input)]);
  assert.equal(outcomes.filter(x => x.status === 'fulfilled').length, 1);
  assert.equal(outcomes.filter(x => x.status === 'rejected').length, 1);
});
