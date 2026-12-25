'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const STATUSES = Object.freeze(['draft', 'presented', 'approved', 'superseded']);
const RENDERING_MODES = Object.freeze([
  'live-threejs',
  'threejs-with-pre-rendered-assets',
  'threejs-shader-composite',
  'procedural-threejs'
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

function safePath(value) {
  return isText(value) && !path.isAbsolute(value) && !value.includes('\\') &&
    value.split('/').every(part => part && part !== '.' && part !== '..');
}

function normalizeDirection(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}

function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (isObject(value)) {
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  }
  return JSON.stringify(value);
}

function sha256(value) {
  return crypto.createHash('sha256').update(typeof value === 'string' ? value : canonical(value)).digest('hex');
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createCreativeDirectionSet(input = {}, options = {}) {
  if (!isObject(input)) throw new TypeError('creative direction input must be an object');
  const now = (options.now || (() => new Date().toISOString()))();
  return {
    schemaVersion: 1,
    id: input.id || 'creative-directions',
    projectId: input.projectId || null,
    version: input.version || 1,
    status: input.status || 'draft',
    createdAt: input.createdAt || now,
    updatedAt: now,
    basedOnBusinessVisualDNA: input.basedOnBusinessVisualDNA || null,
    basedOnBusinessVisualDNAHash: input.basedOnBusinessVisualDNAHash || null,
    preferenceProfile: input.preferenceProfile || { liked: [], disliked: [], rationale: [] },
    directions: Array.isArray(input.directions) ? clone(input.directions) : [],
    selectedDirectionId: input.selectedDirectionId || null,
    approval: input.approval || null,
    supersedes: input.supersedes || null,
    frozenHash: input.frozenHash || null
  };
}

function validateCreativeDirectionSet(document) {
  const errors = [];
  const readinessGaps = [];
  if (!isObject(document)) {
    return { valid: false, readyForApproval: false, approved: false, errors: ['creative direction set must be an object'], readinessGaps };
  }
  if (document.schemaVersion !== 1) errors.push('schemaVersion must be 1');
  if (!isText(document.id)) errors.push('id is required');
  if (!isText(document.projectId) || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(document.projectId)) errors.push('projectId must be a safe project slug');
  if (!Number.isInteger(document.version) || document.version < 1) errors.push('version must be a positive integer');
  if (!STATUSES.includes(document.status)) errors.push('status is invalid');
  for (const field of ['createdAt', 'updatedAt']) {
    if (!isText(document[field]) || !Number.isFinite(Date.parse(document[field]))) errors.push(field + ' must be a valid timestamp');
  }
  if (!isObject(document.preferenceProfile)) errors.push('preferenceProfile must be an object');
  else for (const field of ['liked', 'disliked', 'rationale']) {
    if (!Array.isArray(document.preferenceProfile[field])) errors.push('preferenceProfile.' + field + ' must be an array');
  }
  const directionIds = new Set();
  if (!Array.isArray(document.directions)) {
    errors.push('directions must be an array');
  } else {
    if (document.directions.length < 2) readinessGaps.push('At least two materially different creative directions are required before presentation.');
    const thesis = new Set();
    const signatureMoments = new Set();
    for (const [index, direction] of document.directions.entries()) {
      const prefix = 'directions[' + index + ']';
      if (!isObject(direction)) {
        errors.push(prefix + ' must be an object');
        continue;
      }
      if (!isText(direction.id) || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(direction.id)) errors.push(prefix + '.id must be a safe slug');
      else if (directionIds.has(direction.id)) errors.push(prefix + '.id must be unique');
      else directionIds.add(direction.id);
      for (const field of [
        'title', 'concept', 'visualThesis', 'differentiation', 'audienceFit',
        'heroComposition', 'typography', 'composition', 'sectionNarrative',
        'signatureInteraction', 'mobileAdaptation', 'exclusions', 'previewPath'
      ]) {
        const value = direction[field];
        if (field === 'sectionNarrative' || field === 'exclusions') {
          if (!Array.isArray(value) || !value.length || !value.every(isText)) errors.push(prefix + '.' + field + ' must be a non-empty string array');
        } else if (!isText(value)) {
          errors.push(prefix + '.' + field + ' is required');
        }
      }
      if (!safePath(direction.previewPath)) errors.push(prefix + '.previewPath must be a safe project-relative preview artifact path');
      if (!['image', 'html'].includes(direction.previewType)) errors.push(prefix + '.previewType must be image or html');
      if (!/^[a-f0-9]{64}$/.test(direction.previewSha256 || '')) errors.push(prefix + '.previewSha256 must be a SHA-256 digest');
      if (!isObject(direction.designTokens) || !Object.keys(direction.designTokens).length ||
          !Object.values(direction.designTokens).every(isText)) errors.push(prefix + '.designTokens must be a non-empty object of exact rendered token values');
      for (const field of ['requiredFonts', 'requiredSectionIds', 'requiredAssetPaths', 'requiredInteractionIds', 'requiredMotionSequenceIds']) {
        if (!Array.isArray(direction[field]) || !direction[field].every(isText)) errors.push(prefix + '.' + field + ' must be an array of strings');
      }
      if (!isObject(direction.paletteRoles) || Object.keys(direction.paletteRoles).length < 3 ||
          !Object.values(direction.paletteRoles).every(isText)) {
        errors.push(prefix + '.paletteRoles must define at least three named color roles');
      }
      if (!isObject(direction.renderingApproach)) {
        errors.push(prefix + '.renderingApproach must be an object');
      } else {
        if (!RENDERING_MODES.includes(direction.renderingApproach.mode)) {
          errors.push(prefix + '.renderingApproach.mode is not supported');
        }
        if (!isText(direction.renderingApproach.rationale)) errors.push(prefix + '.renderingApproach.rationale is required');
        if (!isText(direction.renderingApproach.fallback)) errors.push(prefix + '.renderingApproach.fallback is required');
      }
      const thesisKey = String(direction.visualThesis || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const signatureKey = String(direction.signatureInteraction || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (thesisKey && thesis.has(thesisKey)) readinessGaps.push('Creative directions must have materially different visual theses.');
      thesis.add(thesisKey);
      if (signatureKey && signatureMoments.has(signatureKey)) readinessGaps.push('Creative directions must not reuse the same signature interaction.');
      signatureMoments.add(signatureKey);
    }
    for (let left = 0; left < document.directions.length; left += 1) {
      for (let right = left + 1; right < document.directions.length; right += 1) {
        const a = document.directions[left];
        const b = document.directions[right];
        if (!isObject(a) || !isObject(b)) continue;
        const axes = [
          normalizeDirection(a.visualThesis) !== normalizeDirection(b.visualThesis),
          normalizeDirection(a.heroComposition) !== normalizeDirection(b.heroComposition),
          normalizeDirection(a.typography) !== normalizeDirection(b.typography),
          normalizeDirection(a.composition) !== normalizeDirection(b.composition),
          normalizeDirection(a.signatureInteraction) !== normalizeDirection(b.signatureInteraction),
          canonical(a.paletteRoles) !== canonical(b.paletteRoles)
        ];
        if (axes.filter(Boolean).length < 3) {
          readinessGaps.push('Directions ' + a.id + ' and ' + b.id + ' differ in fewer than three core art-direction axes; provide materially different visual concepts, not minor variations.');
        }
      }
    }
  }
  const expectedDNAPath = 'docs/vexolith/' + document.projectId + '/business-visual-dna.json';
  if (!safePath(document.basedOnBusinessVisualDNA) || document.basedOnBusinessVisualDNA !== expectedDNAPath) {
    readinessGaps.push('Link the directions to the canonical, project-scoped Business Visual DNA artifact: ' + expectedDNAPath);
  }
  if ((document.status === 'presented' || document.status === 'approved') &&
      !/^[a-f0-9]{64}$/.test(document.basedOnBusinessVisualDNAHash || '')) {
    errors.push('presented/approved directions require a SHA-256 digest of the ready Business Visual DNA artifact');
  }
  if (document.status === 'presented' || document.status === 'approved') {
    if (!Array.isArray(document.directions) || document.directions.length < 2) errors.push('presented/approved status requires at least two directions');
  }
  if ((document.status === 'presented' || document.status === 'approved') &&
      !/^[a-f0-9]{64}$/.test(document.basedOnBusinessVisualDNAHash || '')) {
    errors.push('presented/approved directions require a SHA-256 digest of the ready Business Visual DNA artifact');
  }
  if (document.status === 'approved') {
    if (!isObject(document.approval)) errors.push('approved status requires an approval record');
    else {
      if (!isText(document.approval.approvedBy)) errors.push('approval.approvedBy is required');
      if (!isText(document.approval.approvedAt) || !Number.isFinite(Date.parse(document.approval.approvedAt))) errors.push('approval.approvedAt must be a valid timestamp');
      if (!isText(document.approval.approvalText)) errors.push('approval.approvalText is required');
      if (!/^[a-f0-9]{64}$/.test(document.approval.proposalSha256 || '')) errors.push('approval.proposalSha256 must bind the approved direction to its persisted presentation');
      if (document.approval.source !== 'explicit-user-message') errors.push('approval.source must be explicit-user-message');
      if (!isText(document.selectedDirectionId) || !directionIds.has(document.selectedDirectionId)) errors.push('selectedDirectionId must reference one of the proposed directions');
      if (!/^[a-f0-9]{64}$/.test(document.frozenHash || '')) errors.push('approved direction set requires a SHA-256 frozenHash');
      else {
        const snapshot = clone(document);
        delete snapshot.frozenHash;
        if (sha256(snapshot) !== document.frozenHash) errors.push('frozenHash does not match the approved creative direction snapshot');
      }
    }
  } else if (document.approval || document.frozenHash) {
    errors.push('unapproved direction sets must not contain an approval record or frozenHash');
  }
  return {
    valid: errors.length === 0,
    readyForApproval: errors.length === 0 && readinessGaps.length === 0 && document.status !== 'approved',
    approved: errors.length === 0 && readinessGaps.length === 0 && document.status === 'approved',
    errors,
    readinessGaps,
    counts: { directions: Array.isArray(document.directions) ? document.directions.length : 0 }
  };
}

function presentCreativeDirectionSet(document, options = {}) {
  const next = clone(document);
  next.status = 'presented';
  next.updatedAt = (options.now || (() => new Date().toISOString()))();
  const validation = validateCreativeDirectionSet(next);
  if (validation.errors.length || validation.readinessGaps.length) {
    throw new Error('creative directions cannot be presented: ' + [...validation.errors, ...validation.readinessGaps].join('; '));
  }
  return next;
}

function approveCreativeDirectionSet(document, input = {}, options = {}) {
  if (!isObject(input)) throw new TypeError('approval input must be an object');
  const base = clone(document);
  if (base.status !== 'presented') throw new Error('only a presented creative direction set can be approved');
  const selectedDirectionId = input.directionId;
  const direction = base.directions.find(item => item && item.id === selectedDirectionId);
  if (!direction) throw new Error('directionId must select one of the presented directions');
  const expectedText = 'I APPROVE VEXOLITH DIRECTION ' + selectedDirectionId + ' VERSION ' + base.version;
  if (input.approvalText !== expectedText) throw new Error('explicit approval text does not match the selected direction and version');
  if (!isText(input.approvedBy)) throw new TypeError('approvedBy is required');
  if (!isText(input.userMessageReference)) throw new TypeError("userMessageReference is required to trace the owner's explicit approval message");
  if (!/^[a-f0-9]{64}$/.test(input.proposalSha256 || '')) throw new TypeError('proposalSha256 is required to bind approval to the exact persisted presentation');
  base.status = 'approved';
  base.selectedDirectionId = selectedDirectionId;
  base.updatedAt = (options.now || (() => new Date().toISOString()))();
  base.approval = {
    approvedBy: input.approvedBy.trim(),
    approvedAt: input.approvedAt || base.updatedAt,
    approvalText: input.approvalText,
    proposalSha256: input.proposalSha256,
    source: 'explicit-user-message',
    userMessageReference: input.userMessageReference || null
  };
  const frozenSnapshot = clone(base);
  delete frozenSnapshot.frozenHash;
  base.frozenHash = sha256(frozenSnapshot);
  const validation = validateCreativeDirectionSet(base);
  if (!validation.approved) throw new Error('creative direction approval failed validation: ' + [...validation.errors, ...validation.readinessGaps].join('; '));
  return base;
}

function createRevisedCreativeDirectionSet(approvedDocument, input = {}, options = {}) {
  const priorValidation = validateCreativeDirectionSet(approvedDocument);
  if (!priorValidation.approved) throw new Error('only a valid approved direction set can be revised');
  const now = (options.now || (() => new Date().toISOString()))();
  return createCreativeDirectionSet({
    ...input,
    id: approvedDocument.id,
    projectId: approvedDocument.projectId,
    version: approvedDocument.version + 1,
    status: 'draft',
    createdAt: now,
    basedOnBusinessVisualDNA: input.basedOnBusinessVisualDNA || approvedDocument.basedOnBusinessVisualDNA,
    supersedes: { version: approvedDocument.version, frozenHash: approvedDocument.frozenHash }
  }, { now: () => now });
}

async function readReadyBusinessVisualDNAArtifact(projectRoot, projectId) {
  safeSlug(projectId, 'projectId');
  const relativePath = path.join('docs', 'vexolith', projectId, 'business-visual-dna.json');
  if (!safePath(relativePath.split(path.sep).join('/'))) throw new Error('Business Visual DNA path is unsafe');
  const rootAbsolute = path.resolve(projectRoot);
  const rootStat = await fs.lstat(rootAbsolute);
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) throw new Error('project root must be a real directory');
  let current = rootAbsolute;
  for (const segment of relativePath.split(path.sep)) {
    current = path.join(current, segment);
    const stat = await fs.lstat(current);
    if (stat.isSymbolicLink()) throw new Error('Business Visual DNA artifact must not resolve through a symbolic link');
  }
  const stat = await fs.stat(current);
  if (!stat.isFile()) throw new Error('Business Visual DNA artifact must be a regular file');
  const raw = await fs.readFile(current, 'utf8');
  let dna;
  try { dna = JSON.parse(raw); }
  catch (error) { throw new Error('Business Visual DNA artifact is corrupt: ' + error.message); }
  if (!isObject(dna) || dna.projectId !== projectId) throw new Error('Business Visual DNA artifact belongs to a different project');
  if (dna.status !== 'ready') throw new Error('Business Visual DNA must be saved with ready status before creative directions can be presented');
  return {
    path: relativePath.split(path.sep).join('/'),
    sha256: sha256(raw),
    document: dna
  };
}

async function verifyBusinessVisualDNAArtifact(projectRoot, document) {
  const artifact = await readReadyBusinessVisualDNAArtifact(projectRoot, document.projectId);
  if (document.basedOnBusinessVisualDNA !== artifact.path) {
    throw new Error('creative directions must reference the canonical project Business Visual DNA artifact');
  }
  if (document.basedOnBusinessVisualDNAHash !== artifact.sha256) {
    throw new Error('Business Visual DNA changed after creative direction presentation; create and present a new direction version');
  }
  return artifact;
}

async function verifyPreviewArtifact(projectRoot, direction) {
  const root = await fs.realpath(path.resolve(projectRoot));
  const relativePath = direction.previewPath;
  if (!safePath(relativePath)) throw new Error('creative direction preview path is unsafe');
  let current = root;
  for (const segment of relativePath.split('/')) {
    current = path.join(current, segment);
    const stat = await fs.lstat(current);
    if (stat.isSymbolicLink()) throw new Error('creative direction preview must not resolve through a symlink: ' + relativePath);
  }
  const stat = await fs.stat(current);
  if (!stat.isFile()) throw new Error('creative direction preview must be a regular file: ' + relativePath);
  const real = await fs.realpath(current);
  const escaped = path.relative(root, real);
  if (!escaped || escaped === '..' || escaped.startsWith('..' + path.sep) || path.isAbsolute(escaped)) throw new Error('creative direction preview escaped project root');
  const digest = crypto.createHash('sha256').update(await fs.readFile(real)).digest('hex');
  if (digest !== direction.previewSha256) throw new Error('creative direction preview SHA-256 mismatch: ' + relativePath);
}

function directionArtifactPath(projectId, version, suffix) {
  safeSlug(projectId, 'projectId');
  if (!Number.isInteger(version) || version < 1) throw new TypeError('version must be a positive integer');
  const file = suffix === 'proposal'
    ? 'creative-directions-v' + version + '-proposed.json'
    : 'creative-directions-v' + version + '.json';
  return path.join('docs', 'vexolith', projectId, file);
}

async function ensureCreativeDirectory(projectRoot, projectId) {
  const root = path.resolve(projectRoot);
  await fs.mkdir(root, { recursive: true });
  const rootStat = await fs.lstat(root);
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) throw new Error('project root must be a real directory');
  let current = root;
  for (const segment of ['docs', 'vexolith', projectId]) {
    current = path.join(current, segment);
    try {
      const stat = await fs.lstat(current);
      if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error('creative direction path contains a symlink or non-directory: ' + current);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      await fs.mkdir(current);
    }
  }
  return { root, directory: current };
}

async function savePresentedCreativeDirectionSet(projectRoot, document, options = {}) {
  const base = clone(document);
  const businessVisualDNA = await readReadyBusinessVisualDNAArtifact(projectRoot, base.projectId);
  if (base.basedOnBusinessVisualDNA !== businessVisualDNA.path) {
    throw new Error('creative directions must link to the canonical saved Business Visual DNA artifact');
  }
  base.basedOnBusinessVisualDNAHash = businessVisualDNA.sha256;
  const presented = presentCreativeDirectionSet(base, options);
  const { directory } = await ensureCreativeDirectory(projectRoot, presented.projectId);
  for (const direction of presented.directions) await verifyPreviewArtifact(projectRoot, direction);
  const relativePath = directionArtifactPath(presented.projectId, presented.version, 'proposal');
  const destination = path.join(directory, path.basename(relativePath));
  const contents = JSON.stringify(presented, null, 2) + '\n';
  const handle = await fs.open(destination, 'wx');
  try { await handle.writeFile(contents, 'utf8'); }
  finally { await handle.close(); }
  return { document: presented, path: relativePath.split(path.sep).join('/'), sha256: sha256(contents), bytes: Buffer.byteLength(contents) };
}

async function loadPresentedCreativeDirectionSet(projectRoot, projectId, version, expectedSha256) {
  const { directory } = await ensureCreativeDirectory(projectRoot, safeSlug(projectId, 'projectId'));
  const relativePath = directionArtifactPath(projectId, version, 'proposal');
  const destination = path.join(directory, path.basename(relativePath));
  const stat = await fs.lstat(destination);
  if (stat.isSymbolicLink() || !stat.isFile()) throw new Error('creative direction proposal must be a regular file, not a symlink');
  const raw = await fs.readFile(destination, 'utf8');
  if (!/^[a-f0-9]{64}$/.test(expectedSha256 || '')) throw new TypeError('the exact presented proposal SHA-256 is required for approval');
  if (sha256(raw) !== expectedSha256) throw new Error('creative direction proposal changed after presentation; request owner review of a new proposal version');
  const document = JSON.parse(raw);
  await verifyBusinessVisualDNAArtifact(projectRoot, document);
  const validation = validateCreativeDirectionSet(document);
  if (!validation.valid || validation.readinessGaps.length || document.status !== 'presented') {
    throw new Error('stored creative direction proposal is invalid: ' + [...validation.errors, ...validation.readinessGaps].join('; '));
  }
  for (const direction of document.directions) await verifyPreviewArtifact(projectRoot, direction);
  return document;
}

async function loadApprovedCreativeDirectionSet(projectRoot, projectId, version) {
  const { directory } = await ensureCreativeDirectory(projectRoot, safeSlug(projectId, 'projectId'));
  const relativePath = directionArtifactPath(projectId, version, 'approved');
  const destination = path.join(directory, path.basename(relativePath));
  const stat = await fs.lstat(destination);
  if (stat.isSymbolicLink() || !stat.isFile()) throw new Error('approved creative direction must be a regular file, not a symlink');
  const document = JSON.parse(await fs.readFile(destination, 'utf8'));
  await verifyBusinessVisualDNAArtifact(projectRoot, document);
  const validation = validateCreativeDirectionSet(document);
  if (!validation.approved) throw new Error('stored approved creative direction is invalid: ' + [...validation.errors, ...validation.readinessGaps].join('; '));
  for (const direction of document.directions) await verifyPreviewArtifact(projectRoot, direction);
  return document;
}

function comparableProposalSnapshot(document) {
  const snapshot = clone(document);
  delete snapshot.status;
  delete snapshot.updatedAt;
  delete snapshot.selectedDirectionId;
  delete snapshot.approval;
  delete snapshot.frozenHash;
  return snapshot;
}

async function saveApprovedCreativeDirectionSet(projectRoot, document) {
  const validation = validateCreativeDirectionSet(document);
  if (!validation.approved) throw new Error('only a valid approved direction set can be persisted');
  const { root, directory } = await ensureCreativeDirectory(projectRoot, document.projectId);
  const proposalRelativePath = directionArtifactPath(document.projectId, document.version, 'proposal');
  const proposalPath = path.join(directory, path.basename(proposalRelativePath));
  const proposalStat = await fs.lstat(proposalPath);
  if (proposalStat.isSymbolicLink() || !proposalStat.isFile()) throw new Error('approved direction requires its persisted proposal file');
  const proposalContents = await fs.readFile(proposalPath, 'utf8');
  const proposalDigest = sha256(proposalContents);
  if (proposalDigest !== document.approval.proposalSha256) throw new Error('approved direction does not match the exact persisted proposal digest');
  let presentedProposal;
  try { presentedProposal = JSON.parse(proposalContents); }
  catch (error) { throw new Error('persisted creative direction proposal is corrupt: ' + error.message); }
  if (!isObject(presentedProposal) || presentedProposal.status !== 'presented' ||
      canonical(comparableProposalSnapshot(presentedProposal)) !== canonical(comparableProposalSnapshot(document))) {
    throw new Error('approved direction content differs from the exact proposal that was presented to the owner');
  }
  await verifyBusinessVisualDNAArtifact(root, document);
  for (const direction of document.directions) await verifyPreviewArtifact(root, direction);
  const relativePath = directionArtifactPath(document.projectId, document.version, 'approved');
  const destination = path.resolve(root, relativePath);
  if (!destination.startsWith(root + path.sep)) throw new Error('creative direction path escaped the project root');
  let current = root;
  for (const segment of path.dirname(relativePath).split(path.sep)) {
    current = path.join(current, segment);
    try {
      const stat = await fs.lstat(current);
      if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error('creative direction path contains a symlink or non-directory');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      await fs.mkdir(current);
    }
  }
  const contents = JSON.stringify(document, null, 2) + '\n';
  const handle = await fs.open(destination, 'wx');
  try {
    await handle.writeFile(contents, 'utf8');
  } finally {
    await handle.close();
  }
  return {
    path: relativePath.split(path.sep).join('/'),
    sha256: sha256(contents),
    bytes: Buffer.byteLength(contents)
  };
}

module.exports = {
  STATUSES,
  RENDERING_MODES,
  createCreativeDirectionSet,
  validateCreativeDirectionSet,
  presentCreativeDirectionSet,
  approveCreativeDirectionSet,
  createRevisedCreativeDirectionSet,
  saveApprovedCreativeDirectionSet,
  savePresentedCreativeDirectionSet,
  loadPresentedCreativeDirectionSet,
  loadApprovedCreativeDirectionSet,
  verifyPreviewArtifact,
  readReadyBusinessVisualDNAArtifact,
  verifyBusinessVisualDNAArtifact,
  canonicalCreativeDirectionHash: sha256
};
