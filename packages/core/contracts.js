'use strict';

const SCHEMA_VERSION = 2;
const LEGACY_PHASES_V1 = Object.freeze(['brief', 'research', 'strategy', 'design', 'motion', 'implementation', 'verification', 'handoff', 'production', 'distribution']);

const BUSINESS_VERTICAL_MATRIX = require('../../knowledge/business-visual-dna/vertical-matrix.json');
const VERTICALS = Object.freeze([...new Set([
  'agency',
  'freelancer',
  'saas',
  'paas',
  'developer-tool',
  'fashion',
  'restaurant',
  'real-estate',
  'custom',
  ...BUSINESS_VERTICAL_MATRIX.verticals.map(item => item.id)
])]);

const PHASES = Object.freeze([
  'brief',
  'research',
  'strategy',
  'design',
  'architecture',
  'motion',
  'implementation',
  'verification',
  'production',
  'distribution',
  'handoff'
]);

const SUBMISSION_STATUSES = Object.freeze(['draft', 'prepared', 'submitted', 'in_review', 'approved', 'rejected', 'published', 'blocked']);

const REFERENCE_STATUSES = Object.freeze([
  'observed',
  'inferred',
  'unavailable',
  'unverified'
]);

function assertObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(label + ' must be an object');
  }
}

function slugify(value) {
  return String(value || '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63);
}

function createProject(input, options = {}) {
  assertObject(input, 'project input');
  const name = String(input.name || '').trim();
  const vertical = String(input.vertical || '').trim().toLowerCase();
  const objective = String(input.objective || '').trim();
  const id = slugify(input.id || name);

  if (!name) throw new TypeError('project name is required');
  if (!VERTICALS.includes(vertical)) {
    throw new TypeError('vertical must be one of: ' + VERTICALS.join(', '));
  }
  if (!objective) throw new TypeError('business objective is required');
  if (!id) throw new TypeError('project id must contain at least one letter or number');

  const now = (options.now || (() => new Date().toISOString()))();
  const project = {
    schemaVersion: SCHEMA_VERSION,
    id,
    name,
    vertical,
    objective,
    audience: input.audience ? String(input.audience).trim() : null,
    constraints: Array.isArray(input.constraints) ? input.constraints.map(String) : [],
    phase: 'brief',
    completedPhases: [],
    artifacts: {},
    references: [],
    decisions: [],
    submissions: [],
    releaseReports: [],
    createdAt: now,
    updatedAt: now
  };

  validateProject(project);
  return project;
}

function validateReference(reference) {
  assertObject(reference, 'reference');
  if (!reference.url || typeof reference.url !== 'string') {
    throw new TypeError('reference.url is required');
  }
  if (!REFERENCE_STATUSES.includes(reference.status)) {
    throw new TypeError('reference.status must be one of: ' + REFERENCE_STATUSES.join(', '));
  }
  if (reference.status === 'observed') {
    const evidence = reference.evidence;
    if (!evidence || !evidence.capturedAt || !Array.isArray(evidence.artifacts) || evidence.artifacts.length === 0) {
      throw new TypeError('observed references require capturedAt and at least one evidence artifact');
    }
    if (!reference.observation || !String(reference.observation).trim()) {
      throw new TypeError('observed references require a concrete observation');
    }
  }
  return true;
}

function migrateProject(project) {
  assertObject(project, 'project');
  if (project.schemaVersion === SCHEMA_VERSION) {
    validateProject(project);
    return project;
  }
  if (project.schemaVersion !== 1) {
    throw new TypeError('unsupported project schemaVersion: ' + project.schemaVersion);
  }
  const oldPhaseIndex = LEGACY_PHASES_V1.indexOf(project.phase);
  if (oldPhaseIndex < 0) throw new TypeError('legacy project.phase is invalid');
  const next = JSON.parse(JSON.stringify(project));
  const completed = new Set(Array.isArray(next.completedPhases) ? next.completedPhases : []);
  completed.delete('handoff');
  if (oldPhaseIndex >= LEGACY_PHASES_V1.indexOf('motion')) completed.add('architecture');
  next.phase = next.phase === 'handoff' ? 'production' : next.phase;
  next.completedPhases = PHASES.filter(phase => completed.has(phase));
  next.schemaVersion = SCHEMA_VERSION;
  validateProject(next);
  return next;
}

function validateProject(project) {
  assertObject(project, 'project');
  if (project.schemaVersion !== SCHEMA_VERSION) {
    throw new TypeError('unsupported project schemaVersion: ' + project.schemaVersion);
  }
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(project.id || '')) {
    throw new TypeError('project.id is not a safe slug');
  }
  if (!VERTICALS.includes(project.vertical)) {
    throw new TypeError('project.vertical is invalid');
  }
  if (!PHASES.includes(project.phase)) {
    throw new TypeError('project.phase is invalid');
  }
  if (!Array.isArray(project.completedPhases) ||
      !project.completedPhases.every(phase => PHASES.includes(phase))) {
    throw new TypeError('project.completedPhases is invalid');
  }
  if (!project.artifacts || typeof project.artifacts !== 'object' || Array.isArray(project.artifacts)) {
    throw new TypeError('project.artifacts must be an object');
  }
  if (!Array.isArray(project.references)) {
    throw new TypeError('project.references must be an array');
  }
  project.references.forEach(validateReference);
  if (!Array.isArray(project.decisions)) throw new TypeError('project.decisions must be an array');
  if (project.submissions !== undefined && !Array.isArray(project.submissions)) {
    throw new TypeError('project.submissions must be an array');
  }
  if (project.releaseReports !== undefined && !Array.isArray(project.releaseReports)) {
    throw new TypeError('project.releaseReports must be an array');
  }
  for (const submission of project.submissions || []) {
    if (!submission || typeof submission.id !== 'string' || !submission.id.trim()) {
      throw new TypeError('submission.id is required');
    }
    if (!SUBMISSION_STATUSES.includes(submission.status)) {
      throw new TypeError('submission.status is invalid');
    }
  }
  return true;
}

function transitionProject(project, nextPhase, options = {}) {
  validateProject(project);
  const currentIndex = PHASES.indexOf(project.phase);
  const nextIndex = PHASES.indexOf(nextPhase);
  if (nextIndex !== currentIndex + 1) {
    throw new Error('invalid phase transition: ' + project.phase + ' -> ' + nextPhase);
  }

  const next = JSON.parse(JSON.stringify(project));
  if (!next.completedPhases.includes(project.phase)) {
    next.completedPhases.push(project.phase);
  }
  next.phase = nextPhase;
  next.updatedAt = (options.now || (() => new Date().toISOString()))();
  validateProject(next);
  return next;
}

function addReference(project, reference, options = {}) {
  validateProject(project);
  validateReference(reference);
  const next = JSON.parse(JSON.stringify(project));
  next.references.push(JSON.parse(JSON.stringify(reference)));
  next.updatedAt = (options.now || (() => new Date().toISOString()))();
  validateProject(next);
  return next;
}

function addDecision(project, decision, options = {}) {
  validateProject(project);
  if (!decision || typeof decision !== 'object' || Array.isArray(decision)) {
    throw new TypeError('decision must be an object');
  }
  if (!decision.id || !String(decision.id).trim()) throw new TypeError('decision.id is required');
  if (!decision.summary || !String(decision.summary).trim()) throw new TypeError('decision.summary is required');
  const next = JSON.parse(JSON.stringify(project));
  if (next.decisions.some(item => item.id === decision.id)) {
    throw new Error('decision already exists: ' + decision.id);
  }
  next.decisions.push(JSON.parse(JSON.stringify(decision)));
  next.updatedAt = (options.now || (() => new Date().toISOString()))();
  validateProject(next);
  return next;
}

function recordSubmission(project, submission, options = {}) {
  validateProject(project);
  if (!submission || typeof submission !== 'object' || Array.isArray(submission)) {
    throw new TypeError('submission must be an object');
  }
  if (!submission.id || !String(submission.id).trim()) throw new TypeError('submission.id is required');
  if (!SUBMISSION_STATUSES.includes(submission.status)) throw new TypeError('submission.status is invalid');
  const next = JSON.parse(JSON.stringify(project));
  if (!Array.isArray(next.submissions)) next.submissions = [];
  const index = next.submissions.findIndex(item => item.id === submission.id);
  if (index >= 0) next.submissions[index] = JSON.parse(JSON.stringify(submission));
  else next.submissions.push(JSON.parse(JSON.stringify(submission)));
  next.updatedAt = (options.now || (() => new Date().toISOString()))();
  validateProject(next);
  return next;
}

function addArtifact(project, key, relativePath, options = {}) {
  validateProject(project);
  if (!key || typeof key !== 'string') throw new TypeError('artifact key is required');
  if (!relativePath || typeof relativePath !== 'string' ||
      relativePath.startsWith('/') || relativePath.includes('..') || relativePath.includes('\\')) {
    throw new TypeError('artifact path must be a safe project-relative path');
  }
  const next = JSON.parse(JSON.stringify(project));
  next.artifacts[key] = relativePath;
  next.updatedAt = (options.now || (() => new Date().toISOString()))();
  validateProject(next);
  return next;
}

module.exports = {
  SCHEMA_VERSION,
  VERTICALS,
  PHASES,
  REFERENCE_STATUSES,
  SUBMISSION_STATUSES,
  slugify,
  createProject,
  validateReference,
  validateProject,
  migrateProject,
  transitionProject,
  addReference,
  addDecision,
  recordSubmission,
  addArtifact
};
