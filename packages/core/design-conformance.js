'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const REQUIRED_VIEWPORTS = Object.freeze({
  desktop: { width: 1440, height: 900 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
  reducedMotion: { width: 1440, height: 900 }
});
const REQUIRED_MANUAL_CHECKS = Object.freeze([
  'composition',
  'brand-alignment',
  'content-hierarchy',
  'interaction-quality',
  'motion-quality',
  'accessibility',
  'performance',
  'visual-medium-justification',
  'asset-quality',
  'fallback-quality'
]);

function isObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function safeRelativePath(value) {
  return isText(value) && !path.isAbsolute(value) && !value.includes('\\') &&
    value.split('/').every(part => part && part !== '.' && part !== '..');
}

function normalize(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

async function verifyEvidenceFile(projectRoot, relativePath, expectedHash) {
  if (!safeRelativePath(relativePath)) return { valid: false, reason: 'unsafe project-relative path' };
  if (!isText(projectRoot)) return { valid: false, reason: 'projectRoot is required to verify evidence files' };
  const root = path.resolve(projectRoot);
  let rootReal;
  try { rootReal = await fs.realpath(root); }
  catch { return { valid: false, reason: 'project root does not exist' }; }
  let current = rootReal;
  for (const segment of relativePath.split('/')) {
    current = path.join(current, segment);
    let stat;
    try { stat = await fs.lstat(current); }
    catch { return { valid: false, reason: 'evidence file does not exist: ' + relativePath }; }
    if (stat.isSymbolicLink()) return { valid: false, reason: 'evidence path contains a symbolic link: ' + relativePath };
  }
  const stat = await fs.stat(current);
  if (!stat.isFile()) return { valid: false, reason: 'evidence path must resolve to a regular file: ' + relativePath };
  const relative = path.relative(rootReal, await fs.realpath(current));
  if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
    return { valid: false, reason: 'evidence path resolves outside project root: ' + relativePath };
  }
  const bytes = await fs.readFile(current);
  const actualHash = crypto.createHash('sha256').update(bytes).digest('hex');
  if (expectedHash && expectedHash !== actualHash) return { valid: false, reason: 'evidence SHA-256 mismatch: ' + relativePath, actualHash };
  return { valid: true, actualHash, bytes: bytes.length };
}

async function validateDesignConformance(report, options = {}) {
  const errors = [];
  const blocked = [];
  const failures = [];
  const checks = [];
  if (!isObject(report)) return { valid: false, passed: false, errors: ['conformance report must be an object'], blocked, failures, checks };
  if (report.schemaVersion !== 1) errors.push('schemaVersion must be 1');

  const contract = report.contract;
  if (!isObject(contract) || !isText(contract.id) || !Number.isInteger(contract.version) || contract.version < 1 ||
      !/^[a-f0-9]{64}$/.test(contract.sha256 || '')) {
    errors.push('contract must include id, positive version and SHA-256 of the frozen approved design contract');
  }
  const expected = options.expectedContract;
  if (!isObject(expected)) blocked.push('expected approved design contract was not supplied to the independent evaluator');
  else {
    if (contract?.id !== expected.id || contract?.version !== expected.version || contract?.sha256 !== expected.sha256) {
      errors.push('conformance report contract identity does not match the approved design contract');
    }
  }

  if (!isText(report.implementationAgentId)) errors.push('implementationAgentId is required');
  const reviewer = report.reviewer;
  if (!isObject(reviewer) || !isText(reviewer.id) || !isText(reviewer.reviewedAt) ||
      !Number.isFinite(Date.parse(reviewer.reviewedAt)) || !['pass', 'fail'].includes(reviewer.decision) ||
      !isText(reviewer.summary)) {
    errors.push('reviewer must provide an independent identity, timestamp, pass/fail decision and summary');
  } else if (reviewer.id === report.implementationAgentId) {
    errors.push('independent reviewer must not be the implementation agent');
  }

  const facts = report.renderedFacts;
  if (!isObject(facts)) {
    errors.push('renderedFacts must be an object');
    return { valid: false, passed: false, errors, blocked, failures, checks };
  }
  if (!isObject(facts.resolvedTokens)) errors.push('renderedFacts.resolvedTokens must contain measured computed token values');
  if (!Array.isArray(facts.loadedFonts)) errors.push('renderedFacts.loadedFonts must be an array');
  if (!Array.isArray(facts.computedFontFamilies)) errors.push('renderedFacts.computedFontFamilies must be an array');
  if (!isObject(report.browserAudit)) errors.push('browserAudit must contain facts captured by the local Playwright audit');
  if (!Array.isArray(facts.visibleSectionIds)) errors.push('renderedFacts.visibleSectionIds must be an array');
  if (!Array.isArray(facts.loadedAssetPaths)) errors.push('renderedFacts.loadedAssetPaths must be an array');
  if (!Array.isArray(facts.testedInteractions)) errors.push('renderedFacts.testedInteractions must be an array');
  if (!Array.isArray(facts.testedMotionSequences)) errors.push('renderedFacts.testedMotionSequences must be an array');

  const design = expected || {};
  if (design.requiredTokens !== undefined && !isObject(design.requiredTokens)) errors.push('expectedContract.requiredTokens must be an object');
  for (const field of ['requiredFonts', 'requiredSectionIds', 'requiredAssetPaths', 'requiredInteractionIds', 'requiredMotionSequenceIds']) {
    if (design[field] !== undefined && (!Array.isArray(design[field]) || !design[field].every(isText))) {
      errors.push('expectedContract.' + field + ' must be an array of non-empty strings');
    }
  }
  const tokenPairs = Object.entries(isObject(design.requiredTokens) ? design.requiredTokens : {});
  for (const [token, expectedValue] of tokenPairs) {
    const actualValue = facts.resolvedTokens?.[token];
    const pass = normalize(actualValue) === normalize(expectedValue);
    checks.push({ id: 'token:' + token, status: pass ? 'pass' : 'fail', expected: expectedValue, actual: actualValue ?? null });
    if (!pass) failures.push('Rendered token does not match approved value: ' + token);
  }
  for (const font of (Array.isArray(design.requiredFonts) ? design.requiredFonts : [])) {
    const pass = Array.isArray(facts.loadedFonts) && facts.loadedFonts.some(actual => normalize(actual) === normalize(font)) && Array.isArray(facts.computedFontFamilies) && facts.computedFontFamilies.some(actual => normalize(actual) === normalize(font));
    checks.push({ id: 'font:' + font, status: pass ? 'pass' : 'fail' });
    if (!pass) failures.push('Required font family is not used by the rendered composition: ' + font);
  }
  for (const sectionId of (Array.isArray(design.requiredSectionIds) ? design.requiredSectionIds : [])) {
    const pass = Array.isArray(facts.visibleSectionIds) && facts.visibleSectionIds.includes(sectionId);
    checks.push({ id: 'section:' + sectionId, status: pass ? 'pass' : 'fail' });
    if (!pass) failures.push('Required section is not present in the rendered page: ' + sectionId);
  }
  for (const assetPath of (Array.isArray(design.requiredAssetPaths) ? design.requiredAssetPaths : [])) {
    const pass = Array.isArray(facts.loadedAssetPaths) && facts.loadedAssetPaths.includes(assetPath);
    checks.push({ id: 'asset:' + assetPath, status: pass ? 'pass' : 'fail' });
    if (!pass) failures.push('Required design asset is missing or not loaded: ' + assetPath);
  }
  for (const interactionId of (Array.isArray(design.requiredInteractionIds) ? design.requiredInteractionIds : [])) {
    const interaction = Array.isArray(facts.testedInteractions) && facts.testedInteractions.find(item => item && item.id === interactionId);
    const pass = !!interaction && interaction.status === 'pass' && isText(interaction.evidencePath);
    checks.push({ id: 'interaction:' + interactionId, status: pass ? 'pass' : 'fail' });
    if (!pass) failures.push('Required interaction lacks a passing browser test and evidence: ' + interactionId);
  }
  for (const sequenceId of (Array.isArray(design.requiredMotionSequenceIds) ? design.requiredMotionSequenceIds : [])) {
    const sequence = Array.isArray(facts.testedMotionSequences) && facts.testedMotionSequences.find(item => item && item.id === sequenceId);
    const pass = !!sequence && sequence.status === 'pass' && isText(sequence.evidencePath);
    checks.push({ id: 'motion:' + sequenceId, status: pass ? 'pass' : 'fail' });
    if (!pass) failures.push('Required motion sequence lacks a passing browser test and evidence: ' + sequenceId);
  }
  if (facts.essentialContentAvailableWithoutCanvas !== true) failures.push('Essential content and conversion actions are not proven usable without canvas/WebGL.');

  const viewportEvidence = Array.isArray(report.viewportEvidence) ? report.viewportEvidence : [];
  const manualChecks = Array.isArray(report.manualChecks) ? report.manualChecks : [];
  for (const [id, dimensions] of Object.entries(REQUIRED_VIEWPORTS)) {
    const item = viewportEvidence.find(viewport => viewport && viewport.id === id);
    if (!item) {
      blocked.push('missing ' + id + ' viewport evidence');
      continue;
    }
    if (item.width !== dimensions.width || item.height !== dimensions.height) failures.push(id + ' viewport dimensions do not match the benchmark contract');
    if (!isText(item.path) || !/^[a-f0-9]{64}$/.test(item.sha256 || '')) blocked.push(id + ' viewport screenshot requires path and SHA-256');
  }
  if (!Array.isArray(report.manualChecks)) {
    errors.push('manualChecks must be an array with independent visual and interaction findings');
  } else {
    for (const checkId of REQUIRED_MANUAL_CHECKS) {
      const item = report.manualChecks.find(check => check && check.id === checkId);
      if (!item) {
        blocked.push('missing independent manual review: ' + checkId);
        continue;
      }
      if (!['pass', 'fail', 'blocked'].includes(item.status) || !isText(item.notes)) {
        errors.push('manual check ' + checkId + ' requires status and reviewer notes');
      } else if (item.status === 'fail') failures.push('independent manual review failed: ' + checkId);
      else if (item.status === 'blocked') blocked.push('manual review blocked: ' + checkId);
      if (!Array.isArray(item.evidencePaths) || item.evidencePaths.length === 0) blocked.push('manual check requires evidence paths: ' + checkId);
    }
  }

  const paths = new Map();
  for (const viewport of viewportEvidence) {
    if (viewport && isText(viewport.path)) paths.set(viewport.path, viewport.sha256);
  }
  for (const interaction of (Array.isArray(facts.testedInteractions) ? facts.testedInteractions : [])) {
    if (interaction && isText(interaction.evidencePath)) paths.set(interaction.evidencePath, interaction.sha256 || null);
  }
  for (const sequence of (Array.isArray(facts.testedMotionSequences) ? facts.testedMotionSequences : [])) {
    if (sequence && isText(sequence.evidencePath)) paths.set(sequence.evidencePath, sequence.sha256 || null);
  }
  for (const item of manualChecks) {
    for (const evidencePath of item?.evidencePaths || []) paths.set(evidencePath, null);
  }
  if (!isText(options.projectRoot)) {
    blocked.push('projectRoot is required to verify screenshots and review artifacts on disk');
  } else {
    for (const [relativePath, hash] of paths) {
      const result = await verifyEvidenceFile(options.projectRoot, relativePath, hash);
      if (!result.valid) blocked.push(result.reason);
    }
  }

  const browserAudit = report.browserAudit;
  if (isObject(browserAudit)) {
    for (const field of ['consoleErrors', 'failedRequests', 'blockedExternalRequests', 'viewports']) {
      if (field === 'viewports' ? !isObject(browserAudit[field]) : !Array.isArray(browserAudit[field])) {
        errors.push('browserAudit.' + field + ' has an invalid shape');
      }
    }
    if (Array.isArray(browserAudit.consoleErrors) && browserAudit.consoleErrors.length) {
      failures.push('browser console reported ' + browserAudit.consoleErrors.length + ' error(s)');
    }
    if (Array.isArray(browserAudit.failedRequests) && browserAudit.failedRequests.length) {
      failures.push('browser reported ' + browserAudit.failedRequests.length + ' failed request(s)');
    }
    if (Array.isArray(browserAudit.blockedExternalRequests) && browserAudit.blockedExternalRequests.length) {
      failures.push('local audit blocked ' + browserAudit.blockedExternalRequests.length + ' external request(s); keep benchmark assets available on the audited origin');
    }
    for (const viewportId of Object.keys(REQUIRED_VIEWPORTS)) {
      if (!Object.prototype.hasOwnProperty.call(browserAudit.viewports || {}, viewportId)) {
        blocked.push('browser audit is missing ' + viewportId + ' viewport metrics');
      }
    }
    for (const [viewportId, facts] of Object.entries(browserAudit.viewports || {})) {
      if (!isObject(facts)) {
        errors.push('browserAudit.viewports.' + viewportId + ' must be an object');
        continue;
      }
      if (facts.horizontalOverflow === true) failures.push(viewportId + ' viewport has horizontal overflow');
      if (Number(facts.failedImages) > 0) failures.push(viewportId + ' viewport has failed images');
      if (Number(facts.duplicateIds) > 0) failures.push(viewportId + ' viewport has duplicate element IDs');
      if (Number(facts.linksWithoutAccessibleName) > 0) failures.push(viewportId + ' viewport has links without accessible names');
      if (Number(facts.buttonsWithoutAccessibleName) > 0) failures.push(viewportId + ' viewport has buttons without accessible names');
    }
  }
  if (reviewer?.decision === 'fail') failures.push('independent reviewer rejected the rendered result');
  const valid = errors.length === 0;
  const passed = valid && blocked.length === 0 && failures.length === 0;
  return {
    valid,
    passed,
    status: passed ? 'passed' : failures.length ? 'failed' : 'blocked',
    errors,
    blocked,
    failures,
    checks,
    counts: {
      requiredTokens: tokenPairs.length,
      requiredFonts: Array.isArray(design.requiredFonts) ? design.requiredFonts.length : 0,
      requiredSections: Array.isArray(design.requiredSectionIds) ? design.requiredSectionIds.length : 0,
      viewportEvidence: viewportEvidence.length,
      manualChecks: Array.isArray(report.manualChecks) ? report.manualChecks.length : 0
    }
  };
}

module.exports = { REQUIRED_VIEWPORTS, REQUIRED_MANUAL_CHECKS, validateDesignConformance, verifyEvidenceFile };
