'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const locks = new Map();
const EVENT_TYPES = Object.freeze([
  'run.created',
  'run.prepared',
  'run.started',
  'run.evaluated',
  'run.sealed',
  'run.aborted',
  'discovery.completed',
  'research.completed',
  'creative-direction.presented',
  'creative-direction.approved',
  'implementation.completed',
  'review.completed',
  'test.completed',
  'evidence.recorded'
]);

function isObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function safeSlug(value, label) {
  if (!isText(value) || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(value)) {
    throw new TypeError(label + ' must be a lowercase alphanumeric slug');
  }
  return value;
}

function safeRelativePath(value) {
  return isText(value) && !path.isAbsolute(value) && !value.includes('\\') &&
    value.split('/').every(part => part && part !== '.' && part !== '..');
}

function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (isObject(value)) {
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  }
  return JSON.stringify(value);
}

function sha256(value) {
  const input = typeof value === 'string' || Buffer.isBuffer(value) || value instanceof Uint8Array ? value : canonical(value);
  return crypto.createHash('sha256').update(input).digest('hex');
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createBenchmarkRunManifest(input = {}, options = {}) {
  if (!isObject(input)) throw new TypeError('benchmark run input must be an object');
  const benchmarkId = safeSlug(input.benchmarkId, 'benchmarkId');
  const runId = safeSlug(input.runId, 'runId');
  const testDefinition = input.testDefinition || {};
  const prompt = typeof testDefinition.userPrompt === 'string' ? testDefinition.userPrompt : null;
  const promptSha256 = prompt === null ? null : sha256(prompt);
  const now = (options.now || (() => new Date().toISOString()))();
  return {
    schemaVersion: 1,
    benchmarkId,
    runId,
    status: 'created',
    createdAt: now,
    testDefinition: {
      briefId: testDefinition.briefId || benchmarkId,
      userPrompt: prompt,
      promptSha256,
      promptStatus: prompt === null ? 'not-preserved' : 'preserved',
      fixedInputs: isObject(testDefinition.fixedInputs) ? clone(testDefinition.fixedInputs) : {},
      discoveryFixture: testDefinition.discoveryFixture || null
    },
    model: clone(input.model || {}),
    agent: clone(input.agent || {}),
    toolchain: clone(input.toolchain || {}),
    repository: clone(input.repository || {}),
    isolation: {
      projectPath: 'benchmarks/runs/' + benchmarkId + '/' + runId + '/project',
      freshProject: input.isolation?.freshProject === true,
      basedOnRunId: input.isolation?.basedOnRunId ?? null,
      copiedFromBaseline: input.isolation?.copiedFromBaseline === true
    },
    evidencePolicy: {
      preserveSource: true,
      preserveDiscovery: true,
      preserveResearch: true,
      preserveDesign: true,
      preserveAgentTrace: true,
      preserveBrowserEvidence: true,
      preserveEvaluation: true,
      ...clone(input.evidencePolicy || {})
    },
    metadata: clone(input.metadata || {})
  };
}

function validateBenchmarkRunManifest(manifest) {
  const errors = [];
  if (!isObject(manifest)) return { valid: false, errors: ['manifest must be an object'] };
  if (manifest.schemaVersion !== 1) errors.push('schemaVersion must be 1');
  for (const field of ['benchmarkId', 'runId']) {
    if (!isText(manifest[field]) || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(manifest[field] || '')) errors.push(field + ' must be a safe slug');
  }
  if (!isText(manifest.createdAt) || !Number.isFinite(Date.parse(manifest.createdAt))) errors.push('createdAt must be a valid timestamp');
  if (!isObject(manifest.testDefinition)) {
    errors.push('testDefinition must be an object');
  } else {
    if (!isText(manifest.testDefinition.briefId)) errors.push('testDefinition.briefId is required');
    if (manifest.testDefinition.promptStatus === 'preserved') {
      if (!isText(manifest.testDefinition.userPrompt)) errors.push('preserved promptStatus requires userPrompt');
      else if (manifest.testDefinition.promptSha256 !== sha256(manifest.testDefinition.userPrompt)) errors.push('promptSha256 does not match userPrompt');
    } else if (manifest.testDefinition.promptStatus !== 'not-preserved' || manifest.testDefinition.userPrompt !== null || manifest.testDefinition.promptSha256 !== null) {
      errors.push('missing prompts must be explicitly recorded as not-preserved with null prompt and hash');
    }
    if (!isObject(manifest.testDefinition.fixedInputs)) errors.push('testDefinition.fixedInputs must be an object');
  }
  for (const group of ['model', 'agent', 'toolchain', 'repository']) {
    if (!isObject(manifest[group])) errors.push(group + ' must be an object');
  }
  if (!isText(manifest.model?.name) || !isText(manifest.model?.provider)) errors.push('model.provider and model.name are required; use an explicit unknown value when unavailable');
  if (!isText(manifest.agent?.host) || !isText(manifest.agent?.version)) errors.push('agent.host and agent.version are required');
  if (!isText(manifest.toolchain?.vexolithRef) || !isText(manifest.toolchain?.skillVersion) ||
      !isText(manifest.toolchain?.mcpVersion) || !isText(manifest.toolchain?.pluginVersion)) {
    errors.push('toolchain must record vexolithRef, skillVersion, mcpVersion and pluginVersion');
  }
  if (!isText(manifest.repository?.runnerEnvironment)) errors.push('repository.runnerEnvironment is required');
  const isolation = manifest.isolation;
  if (!isObject(isolation)) errors.push('isolation must be an object');
  else {
    const expectedPath = 'benchmarks/runs/' + manifest.benchmarkId + '/' + manifest.runId + '/project';
    if (isolation.projectPath !== expectedPath || !safeRelativePath(isolation.projectPath)) errors.push('isolation.projectPath must be the canonical run-scoped project path');
    if (isolation.freshProject !== true) errors.push('every benchmark run must use a fresh disposable project directory');
    if (isolation.basedOnRunId !== null) errors.push('a run must not inherit another run project; basedOnRunId must be null');
    if (isolation.copiedFromBaseline === true) errors.push('baseline project source must never be copied into a new implementation run');
  }
  if (!isObject(manifest.evidencePolicy)) errors.push('evidencePolicy must be an object');
  else for (const key of ['preserveSource', 'preserveDiscovery', 'preserveResearch', 'preserveDesign', 'preserveAgentTrace', 'preserveBrowserEvidence', 'preserveEvaluation']) {
    if (manifest.evidencePolicy[key] !== true) errors.push('evidencePolicy.' + key + ' must be true');
  }
  return { valid: errors.length === 0, errors };
}

function eventHash(event) {
  const copy = clone(event);
  delete copy.hash;
  return sha256(copy);
}

function verifyEventChain(events) {
  const errors = [];
  let previousHash = null;
  for (let index = 0; index < events.length; index += 1) {
    const event = events[index];
    if (!isObject(event)) {
      errors.push('event ' + index + ' must be an object');
      continue;
    }
    if (event.sequence !== index) errors.push('event ' + index + ' has an invalid sequence');
    if (event.previousHash !== previousHash) errors.push('event ' + index + ' has an invalid previousHash');
    if (event.hash !== eventHash(event)) errors.push('event ' + index + ' hash mismatch');
    previousHash = event.hash;
  }
  return { valid: errors.length === 0, errors, lastHash: previousHash };
}

function deriveRunStatus(events) {
  let status = 'created';
  for (const event of events) {
    if (event.type === 'run.prepared') status = 'prepared';
    else if (event.type === 'run.started') status = 'running';
    else if (event.type === 'run.evaluated') status = 'evaluated';
    else if (event.type === 'run.sealed') status = 'sealed';
    else if (event.type === 'run.aborted') status = 'aborted';
  }
  return status;
}

function validateEventTransition(status, type) {
  const transitions = {
    'run.prepared': ['created'],
    'run.started': ['prepared'],
    'run.evaluated': ['running'],
    'run.sealed': ['evaluated'],
    'run.aborted': ['created', 'prepared', 'running', 'evaluated']
  };
  if (transitions[type]) {
    if (!transitions[type].includes(status)) throw new Error('invalid benchmark run transition: ' + status + ' -> ' + type);
    return;
  }
  if (!['prepared', 'running', 'evaluated'].includes(status)) {
    throw new Error('evidence events cannot be appended while run status is ' + status);
  }
}

async function ensureSafeDirectory(root, relativeDirectory) {
  const rootAbsolute = path.resolve(root);
  await fs.mkdir(rootAbsolute, { recursive: true });
  const rootStat = await fs.lstat(rootAbsolute);
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) throw new Error('benchmark root must be a real directory');
  let current = rootAbsolute;
  for (const segment of relativeDirectory.split('/')) {
    current = path.join(current, segment);
    try {
      const stat = await fs.lstat(current);
      if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error('benchmark path contains a symlink or non-directory: ' + current);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      await fs.mkdir(current);
    }
  }
  const relative = path.relative(rootAbsolute, current);
  if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
    throw new Error('benchmark run directory escaped its root');
  }
  return current;
}

async function verifyRunEvidenceFile(runDirectory, item) {
  if (!isObject(item) || !safeRelativePath(item.path)) throw new TypeError('evidence entries require safe run-relative paths');
  if (!/^[a-f0-9]{64}$/.test(item.sha256 || '')) throw new TypeError('evidence entries require a SHA-256 digest');
  const root = await fs.realpath(runDirectory);
  let current = root;
  for (const segment of item.path.split('/')) {
    current = path.join(current, segment);
    const stat = await fs.lstat(current);
    if (stat.isSymbolicLink()) throw new Error('benchmark evidence must not resolve through a symbolic link: ' + item.path);
  }
  const stat = await fs.stat(current);
  if (!stat.isFile()) throw new Error('benchmark evidence must be a regular file: ' + item.path);
  const real = await fs.realpath(current);
  const relative = path.relative(root, real);
  if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
    throw new Error('benchmark evidence escaped its run directory: ' + item.path);
  }
  const bytes = await fs.readFile(real);
  const actualHash = sha256(bytes);
  if (actualHash !== item.sha256) throw new Error('benchmark evidence SHA-256 mismatch: ' + item.path);
  return { path: item.path, sha256: actualHash, bytes: bytes.length };
}

async function withLock(key, operation) {
  const previous = locks.get(key) || Promise.resolve();
  const current = previous.catch(() => undefined).then(operation);
  locks.set(key, current);
  try {
    return await current;
  } finally {
    if (locks.get(key) === current) locks.delete(key);
  }
}

class BenchmarkRunStore {
  constructor(projectRoot) {
    if (!isText(projectRoot)) throw new TypeError('projectRoot is required');
    this.projectRoot = path.resolve(projectRoot);
    this.runsRoot = path.join(this.projectRoot, 'benchmarks', 'runs');
  }

  runDirectory(benchmarkId, runId) {
    safeSlug(benchmarkId, 'benchmarkId');
    safeSlug(runId, 'runId');
    return path.join(this.runsRoot, benchmarkId, runId);
  }

  async create(input, options = {}) {
    const manifest = createBenchmarkRunManifest(input, options);
    const validation = validateBenchmarkRunManifest(manifest);
    if (!validation.valid) throw new Error('benchmark run manifest is invalid: ' + validation.errors.join('; '));
    const directory = this.runDirectory(manifest.benchmarkId, manifest.runId);
    await ensureSafeDirectory(this.projectRoot, 'benchmarks/runs/' + manifest.benchmarkId);
    await fs.mkdir(directory);
    for (const relative of [
      'project', 'discovery', 'research', 'design', 'agent',
      'evidence/screenshots', 'evidence/scroll-recordings',
      'evidence/interactions', 'evidence/browser-audits', 'evaluation'
    ]) {
      await fs.mkdir(path.join(directory, relative), { recursive: true }).catch(error => {
        if (error.code !== 'EEXIST') throw error;
      });
    }
    const manifestPath = path.join(directory, 'manifest.json');
    const eventsPath = path.join(directory, 'events.jsonl');
    const manifestContents = JSON.stringify(manifest, null, 2) + '\n';
    const manifestSha256 = sha256(manifestContents);
    const manifestHandle = await fs.open(manifestPath, 'wx');
    try {
      await manifestHandle.writeFile(manifestContents, 'utf8');
    } finally {
      await manifestHandle.close();
    }
    const first = {
      sequence: 0,
      timestamp: manifest.createdAt,
      actor: 'vexolith-benchmark-store',
      type: 'run.created',
      payload: { benchmarkId: manifest.benchmarkId, runId: manifest.runId, manifestSha256 },
      previousHash: null
    };
    first.hash = eventHash(first);
    const eventHandle = await fs.open(eventsPath, 'wx');
    try {
      await eventHandle.writeFile(JSON.stringify(first) + '\n', 'utf8');
    } finally {
      await eventHandle.close();
    }
    return { manifest, directory: path.relative(this.projectRoot, directory).split(path.sep).join('/'), status: 'created' };
  }

  async append(benchmarkId, runId, input) {
    const directory = this.runDirectory(benchmarkId, runId);
    const key = directory;
    return withLock(key, async () => {
      const manifestPath = path.join(directory, 'manifest.json');
      const eventsPath = path.join(directory, 'events.jsonl');
      const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
      const validation = validateBenchmarkRunManifest(manifest);
      if (!validation.valid) throw new Error('benchmark manifest is invalid: ' + validation.errors.join('; '));
      const raw = await fs.readFile(eventsPath, 'utf8');
      const events = raw.split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
      const chain = verifyEventChain(events);
      if (!chain.valid) throw new Error('benchmark event log integrity failure: ' + chain.errors.join('; '));
      if (!events.length || events[0].payload?.manifestSha256 !== sha256(await fs.readFile(manifestPath, 'utf8'))) {
        throw new Error('benchmark manifest SHA-256 does not match the run.created event');
      }
      const status = deriveRunStatus(events);
      if (!isObject(input) || !EVENT_TYPES.includes(input.type) || input.type === 'run.created') throw new TypeError('unsupported benchmark event type');
      validateEventTransition(status, input.type);
      if (input.type === 'run.sealed') {
        const evidenceEvents = events.filter(event =>
          event.type === 'evidence.recorded' && Array.isArray(event.payload?.evidence) && event.payload.evidence.length > 0
        );
        if (!evidenceEvents.length) throw new Error('a benchmark run cannot be sealed without at least one verified evidence artifact');
        for (const event of events) {
          for (const item of event.payload?.evidence || []) await verifyRunEvidenceFile(directory, item);
        }
      }
      if (!isText(input.actor)) throw new TypeError('event actor is required');
      if (!isObject(input.payload || {})) throw new TypeError('event payload must be an object');
      if (input.payload.evidence !== undefined && !Array.isArray(input.payload.evidence)) throw new TypeError('event payload evidence must be an array');
      for (const item of input.payload.evidence || []) await verifyRunEvidenceFile(directory, item);
      const event = {
        sequence: events.length,
        timestamp: input.timestamp || new Date().toISOString(),
        actor: input.actor,
        type: input.type,
        payload: clone(input.payload || {}),
        previousHash: chain.lastHash
      };
      event.hash = eventHash(event);
      const handle = await fs.open(eventsPath, 'a');
      try {
        await handle.writeFile(JSON.stringify(event) + '\n', 'utf8');
      } finally {
        await handle.close();
      }
      return { event, status: deriveRunStatus([...events, event]) };
    });
  }

  async verify(benchmarkId, runId) {
    const directory = this.runDirectory(benchmarkId, runId);
    const manifestRaw = await fs.readFile(path.join(directory, 'manifest.json'), 'utf8');
    const manifest = JSON.parse(manifestRaw);
    const validation = validateBenchmarkRunManifest(manifest);
    const raw = await fs.readFile(path.join(directory, 'events.jsonl'), 'utf8');
    const events = raw.split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
    const chain = verifyEventChain(events);
    const errors = [...validation.errors, ...chain.errors];
    for (const event of events) {
      for (const item of event.payload?.evidence || []) {
        try { await verifyRunEvidenceFile(directory, item); }
        catch (error) { errors.push(error.message); }
      }
    }
    if (!events.length || events[0].type !== 'run.created') errors.push('event log must start with run.created');
    else if (events[0].payload?.manifestSha256 !== sha256(manifestRaw)) errors.push('benchmark manifest SHA-256 does not match the run.created event');
    return {
      valid: errors.length === 0,
      errors,
      status: deriveRunStatus(events),
      eventCount: events.length,
      lastEventHash: chain.lastHash,
      manifest
    };
  }
}

module.exports = {
  EVENT_TYPES,
  createBenchmarkRunManifest,
  validateBenchmarkRunManifest,
  verifyEventChain,
  verifyRunEvidenceFile,
  deriveRunStatus,
  BenchmarkRunStore
};
