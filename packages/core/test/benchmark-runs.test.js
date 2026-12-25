'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { BenchmarkRunStore, createBenchmarkRunManifest, validateBenchmarkRunManifest } = require('../benchmark-runs');

function input(runId = 'run-001') {
  return {
    benchmarkId: 'restaurant-website',
    runId,
    testDefinition: { briefId: 'restaurant-plain-language', userPrompt: 'Build a restaurant website.', fixedInputs: { locale: 'en-PK' } },
    model: { provider: 'GLM provider', name: 'GLM 5.3' },
    agent: { host: 'OpenCode', version: 'recorded-version' },
    toolchain: { vexolithRef: 'abc123', skillVersion: '2.5.0-alpha.1', mcpVersion: '2.5.0-alpha.1', pluginVersion: '2.5.0-alpha.1' },
    repository: { runnerEnvironment: 'Windows desktop; exact hardware not recorded' },
    isolation: { freshProject: true, basedOnRunId: null, copiedFromBaseline: false }
  };
}

test('run manifest requires reproducible model, toolchain, prompt and fresh isolation evidence', () => {
  const manifest = createBenchmarkRunManifest(input());
  assert.equal(validateBenchmarkRunManifest(manifest).valid, true);
  const tampered = structuredClone(manifest);
  tampered.testDefinition.userPrompt = 'A different prompt';
  assert.ok(validateBenchmarkRunManifest(tampered).errors.some(item => item.includes('promptSha256')));
  tampered.isolation.projectPath = 'benchmarks/runs/restaurant-website/other-run/project';
  assert.ok(validateBenchmarkRunManifest(tampered).errors.some(item => item.includes('canonical run-scoped')));
});

test('missing prompt is explicitly represented instead of invented', () => {
  const value = input();
  value.testDefinition.userPrompt = undefined;
  const manifest = createBenchmarkRunManifest(value);
  assert.equal(manifest.testDefinition.promptStatus, 'not-preserved');
  assert.equal(validateBenchmarkRunManifest(manifest).valid, true);
});

test('run store creates fresh isolated directories and a hash-chained append-only log', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-runs-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const store = new BenchmarkRunStore(root);
  await store.create(input());
  await assert.rejects(store.create(input()), { code: 'EEXIST' });
  await store.append('restaurant-website', 'run-001', { type: 'run.prepared', actor: 'operator', payload: { packageCheck: 'passed' } });
  await store.append('restaurant-website', 'run-001', { type: 'run.started', actor: 'opencode', payload: { projectPath: 'project/' } });
  const evidencePath = 'evidence/screenshots/desktop.txt';
  const evidenceAbsolute = path.join(root, 'benchmarks/runs/restaurant-website/run-001', evidencePath);
  await fs.mkdir(path.dirname(evidenceAbsolute), { recursive: true });
  const evidenceBytes = Buffer.from('synthetic screenshot evidence');
  await fs.writeFile(evidenceAbsolute, evidenceBytes);
  const evidenceSha256 = crypto.createHash('sha256').update(evidenceBytes).digest('hex');
  await store.append('restaurant-website', 'run-001', { type: 'evidence.recorded', actor: 'opencode', payload: { evidence: [{ path: evidencePath, sha256: evidenceSha256 }] } });
  const verified = await store.verify('restaurant-website', 'run-001');
  assert.equal(verified.valid, true);
  assert.equal(verified.status, 'running');
  assert.equal(verified.eventCount, 4);
});

test('run store rejects illegal state transitions and path traversal', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-runs-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const store = new BenchmarkRunStore(root);
  await store.create(input());
  await assert.rejects(store.append('restaurant-website', 'run-001', { type: 'run.sealed', actor: 'reviewer', payload: {} }), /invalid benchmark run transition/);
  await store.append('restaurant-website', 'run-001', { type: 'run.prepared', actor: 'operator', payload: {} });
  await assert.rejects(store.append('restaurant-website', 'run-001', {
    type: 'evidence.recorded', actor: 'agent', payload: { evidence: [{ path: '../outside.txt' }] }
  }), /safe run-relative paths/);
});

test('sealed runs reject further writes, manifest tampering and changed evidence blocks sealing', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-runs-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const store = new BenchmarkRunStore(root);
  await store.create(input());
  await store.append('restaurant-website', 'run-001', { type: 'run.prepared', actor: 'operator', payload: {} });
  await store.append('restaurant-website', 'run-001', { type: 'run.started', actor: 'agent', payload: {} });
  const evidencePath = 'evidence/browser-audits/final.json';
  const evidenceAbsolute = path.join(root, 'benchmarks/runs/restaurant-website/run-001', evidencePath);
  await fs.mkdir(path.dirname(evidenceAbsolute), { recursive: true });
  const evidenceBytes = Buffer.from('{"audit":"pass"}');
  await fs.writeFile(evidenceAbsolute, evidenceBytes);
  const evidenceHash = crypto.createHash('sha256').update(evidenceBytes).digest('hex');
  await store.append('restaurant-website', 'run-001', {
    type: 'evidence.recorded', actor: 'agent',
    payload: { evidence: [{ path: evidencePath, sha256: evidenceHash }] }
  });
  await store.append('restaurant-website', 'run-001', { type: 'run.evaluated', actor: 'reviewer', payload: { reportPath: evidencePath } });
  await fs.writeFile(evidenceAbsolute, '{"audit":"changed"}', 'utf8');
  await assert.rejects(
    store.append('restaurant-website', 'run-001', { type: 'run.sealed', actor: 'reviewer', payload: {} }),
    /SHA-256 mismatch/
  );
  await fs.writeFile(evidenceAbsolute, evidenceBytes);
  await store.append('restaurant-website', 'run-001', { type: 'run.sealed', actor: 'reviewer', payload: {} });
  await assert.rejects(store.append('restaurant-website', 'run-001', {
    type: 'evidence.recorded', actor: 'agent', payload: { evidence: [] }
  }), /evidence events cannot be appended while run status is sealed/);

  const manifestPath = path.join(root, 'benchmarks/runs/restaurant-website/run-001/manifest.json');
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  manifest.metadata = { tampered: true };
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  await assert.rejects(store.append('restaurant-website', 'run-001', {
    type: 'evidence.recorded', actor: 'agent', payload: { evidence: [] }
  }), /manifest SHA-256/);
});

test('a run cannot be sealed before recording any evidence artifacts', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-run-seal-no-evidence-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const store = new BenchmarkRunStore(root);
  await store.create(input());
  await store.append('restaurant-website', 'run-001', { type: 'run.prepared', actor: 'operator', payload: {} });
  await store.append('restaurant-website', 'run-001', { type: 'run.started', actor: 'agent', payload: {} });
  await store.append('restaurant-website', 'run-001', { type: 'run.evaluated', actor: 'reviewer', payload: { reportPath: 'evaluation/report.json' } });
  await assert.rejects(
    store.append('restaurant-website', 'run-001', { type: 'run.sealed', actor: 'reviewer', payload: {} }),
    /cannot be sealed without at least one verified evidence artifact/
  );
});


test('evidence must be an array of safe run-relative paths', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-runs-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const store = new BenchmarkRunStore(root);
  await store.create(input());
  await store.append('restaurant-website', 'run-001', { type: 'run.prepared', actor: 'operator', payload: {} });
  await assert.rejects(store.append('restaurant-website', 'run-001', {
    type: 'evidence.recorded', actor: 'agent', payload: { evidence: 'not-an-array' }
  }), /evidence must be an array/);
});

test('run evidence must exist, be regular, match its digest and remain unchanged', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-run-evidence-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const store = new BenchmarkRunStore(root);
  await store.create(input());
  await store.append('restaurant-website', 'run-001', { type: 'run.prepared', actor: 'operator', payload: {} });
  await store.append('restaurant-website', 'run-001', { type: 'run.started', actor: 'agent', payload: {} });
  const relativePath = 'evidence/interactions/reserve.json';
  const absolutePath = path.join(root, 'benchmarks/runs/restaurant-website/run-001', relativePath);
  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  const bytes = Buffer.from('{"status":"pass"}');
  await fs.writeFile(absolutePath, bytes);
  const digest = crypto.createHash('sha256').update(bytes).digest('hex');
  await store.append('restaurant-website', 'run-001', {
    type: 'evidence.recorded', actor: 'agent', payload: { evidence: [{ path: relativePath, sha256: digest }] }
  });
  assert.equal((await store.verify('restaurant-website', 'run-001')).valid, true);
  await fs.writeFile(absolutePath, '{"status":"tampered"}', 'utf8');
  const verified = await store.verify('restaurant-website', 'run-001');
  assert.equal(verified.valid, false);
  assert.ok(verified.errors.some(item => item.includes('SHA-256 mismatch')));
});

test('run evidence cannot reference an absent file or omit its digest', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-run-evidence-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const store = new BenchmarkRunStore(root);
  await store.create(input());
  await store.append('restaurant-website', 'run-001', { type: 'run.prepared', actor: 'operator', payload: {} });
  await assert.rejects(store.append('restaurant-website', 'run-001', {
    type: 'evidence.recorded', actor: 'agent',
    payload: { evidence: [{ path: 'evidence/screenshots/missing.png', sha256: 'a'.repeat(64) }] }
  }), /ENOENT/);
  await assert.rejects(store.append('restaurant-website', 'run-001', {
    type: 'evidence.recorded', actor: 'agent',
    payload: { evidence: [{ path: 'evidence/screenshots/missing.png' }] }
  }), /SHA-256 digest/);
});

test('run verification detects event tampering', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-runs-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const store = new BenchmarkRunStore(root);
  await store.create(input());
  const log = path.join(root, 'benchmarks/runs/restaurant-website/run-001/events.jsonl');
  const events = (await fs.readFile(log, 'utf8')).replace('run.created', 'run.deleted');
  await fs.writeFile(log, events, 'utf8');
  const verified = await store.verify('restaurant-website', 'run-001');
  assert.equal(verified.valid, false);
  assert.ok(verified.errors.some(item => item.includes('hash mismatch')));
});
