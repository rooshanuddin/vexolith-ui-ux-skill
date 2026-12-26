'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const DIMENSIONS = Object.freeze([
  { id: 'businessFit', label: 'Business fit', critical: true },
  { id: 'originality', label: 'Originality', critical: true },
  { id: 'composition', label: 'Composition', critical: true },
  { id: 'typography', label: 'Typography', critical: false },
  { id: 'mediaQuality', label: 'Media quality', critical: false },
  { id: 'narrative', label: 'Narrative and section progression', critical: false },
  { id: 'interaction', label: 'Interaction quality', critical: true },
  { id: 'conversionUX', label: 'Conversion UX', critical: true },
  { id: 'responsiveCraft', label: 'Responsive craft', critical: true },
  { id: 'accessibilityPerformance', label: 'Accessibility and performance', critical: true }
]);
const SEVERITY_RANK = Object.freeze({ critical: 0, high: 1, medium: 2, low: 3 });
const REQUIRED_VIEWPORTS = Object.freeze(['desktop', 'tablet', 'mobile', 'reduced-motion']);
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value);
const isText = value => typeof value === 'string' && value.trim().length > 0;
const normalize = value => String(value || '').trim().toLowerCase();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function readPngDimensions(bytes) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!Buffer.isBuffer(bytes) || bytes.length < 45 || !bytes.subarray(0, 8).equals(signature)) return null;
  let offset = 8;
  let header = null;
  let ended = false;
  let idatEnded = false;
  const idat = [];
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    if (length > 128 * 1024 * 1024 || offset + 12 + length > bytes.length) return null;
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const expectedCrc = bytes.readUInt32BE(dataEnd);
    const actualCrc = crc32(bytes.subarray(offset + 4, dataEnd));
    if (actualCrc !== expectedCrc) return null;
    const data = bytes.subarray(dataStart, dataEnd);

    if (!header && type !== 'IHDR') return null;
    if (type === 'IHDR') {
      if (header || offset !== 8 || length !== 13) return null;
      header = {
        width: data.readUInt32BE(0),
        height: data.readUInt32BE(4),
        bitDepth: data[8],
        colorType: data[9],
        compression: data[10],
        filter: data[11],
        interlace: data[12]
      };
    } else if (type === 'IDAT') {
      if (idatEnded || ended || !header) return null;
      idat.push(data);
    } else if (type === 'IEND') {
      if (length !== 0 || ended || !idat.length) return null;
      ended = true;
      offset = dataEnd + 4;
      break;
    } else if (idat.length) {
      idatEnded = true;
    }
    offset = dataEnd + 4;
  }
  if (!header || !idat.length || !ended || offset !== bytes.length) return null;
  const { width, height, bitDepth, colorType, compression, filter, interlace } = header;
  if (!Number.isInteger(width) || !Number.isInteger(height) ||
      width < 1 || height < 1 || width > 16384 || height > 16384 ||
      width * height > 25000000 ||
      bitDepth !== 8 || ![2, 6].includes(colorType) ||
      compression !== 0 || filter !== 0 || interlace !== 0) return null;

  const channels = colorType === 6 ? 4 : 3;
  const expectedBytes = (width * channels + 1) * height;
  if (!Number.isSafeInteger(expectedBytes) || expectedBytes > 128 * 1024 * 1024) return null;
  let pixels;
  try {
    pixels = zlib.inflateSync(Buffer.concat(idat), { maxOutputLength: expectedBytes });
  } catch {
    return null;
  }
  if (pixels.length !== expectedBytes) return null;
  const stride = width * channels + 1;
  for (let y = 0; y < height; y += 1) {
    if (pixels[y * stride] > 4) return null;
  }
  return { width, height };
}

function viewportDimensionsMatch(viewport, dimensions) {
  if (!dimensions) return false;
  const { width, height } = dimensions;
  if (viewport === 'desktop' || viewport === 'reduced-motion') {
    return width >= 1200 && height >= 700;
  }
  if (viewport === 'tablet') return width >= 700 && width < 1200 && height >= 600;
  if (viewport === 'mobile') return width >= 320 && width < 700 && height >= 500;
  return false;
}

function verifyEvidenceFile(projectRoot, evidence, label, errors, viewport) {
  if (!isObject(evidence) || !isText(evidence.path) || !/^[a-f0-9]{64}$/i.test(evidence.sha256 || '')) {
    errors.push(label + ' must include a safe relative path and SHA-256 digest');
    return false;
  }
  const relative = evidence.path.replace(/\\/g, '/');
  if (relative.startsWith('/') || /^[a-z]:/i.test(relative) || relative.split('/').some(part => !part || part === '.' || part === '..')) {
    errors.push(label + ' path must be a safe project-relative path');
    return false;
  }
  let root;
  try { root = fs.realpathSync(projectRoot); }
  catch (error) { errors.push('Project root cannot be resolved: ' + error.message); return false; }
  let current = root;
  for (const part of relative.split('/')) {
    current = path.join(current, part);
    let stat;
    try { stat = fs.lstatSync(current); }
    catch (error) { errors.push(label + ' file is unavailable: ' + relative); return false; }
    if (stat.isSymbolicLink()) { errors.push(label + ' must not resolve through a symbolic link: ' + relative); return false; }
  }
  const real = fs.realpathSync(current);
  const within = path.relative(root, real);
  if (!within || within === '..' || within.startsWith('..' + path.sep) || path.isAbsolute(within)) {
    errors.push(label + ' resolves outside the project root: ' + relative);
    return false;
  }
  let stat;
  try { stat = fs.statSync(real); }
  catch { errors.push(label + ' cannot be read: ' + relative); return false; }
  if (!stat.isFile()) { errors.push(label + ' must be a regular file: ' + relative); return false; }
  if (stat.size <= 0 || stat.size > 50 * 1024 * 1024) {
    errors.push(label + ' screenshot must be between 1 byte and 50 MiB: ' + relative);
    return false;
  }
  const bytes = fs.readFileSync(real);
  const dimensions = readPngDimensions(bytes);
  if (path.extname(relative).toLowerCase() !== '.png' || !dimensions) {
    errors.push(label + ' must be a genuine PNG screenshot matching its filename: ' + relative);
    return false;
  }
  if (!viewportDimensionsMatch(viewport, dimensions)) {
    errors.push(label + ' dimensions ' + dimensions.width + '×' + dimensions.height + ' do not match the required ' + viewport + ' viewport profile');
    return false;
  }
  const actual = crypto.createHash('sha256').update(bytes).digest('hex');
  if (actual !== evidence.sha256.toLowerCase()) {
    errors.push(label + ' SHA-256 does not match the file contents: ' + relative);
    return false;
  }
  return true;
}

function evaluateVisualQuality(review, options = {}) {
  const errors = [];
  const warnings = [];
  const failures = [];
  const repairPlan = [];
  if (!isObject(review)) {
    return { valid: false, status: 'blocked', errors: ['review must be an object'], warnings, failures, repairPlan };
  }
  const projectRoot = options.projectRoot || process.cwd();
  for (const field of ['projectId', 'selectedDirectionId', 'implementationAgentId', 'reviewerId', 'approvedDirectionSha256']) {
    if (!isText(review[field])) errors.push(field + ' is required');
  }
  if (!Number.isInteger(review.version) || review.version < 1) errors.push('version must be a positive approved-direction version');
  if (isText(review.implementationAgentId) && isText(review.reviewerId) &&
      normalize(review.implementationAgentId) === normalize(review.reviewerId)) {
    errors.push('Visual quality reviewer must be independent from the implementation agent');
  }
  if (!/^[a-f0-9]{64}$/i.test(review.approvedDirectionSha256 || '')) {
    errors.push('approvedDirectionSha256 must be a SHA-256 digest of the frozen approved direction');
  }

  const screenshots = Array.isArray(review.screenshots) ? review.screenshots : [];
  const viewportCounts = new Map();
  const screenshotPaths = new Set();
  const verifiedScreenshotPaths = new Set();
  for (const screenshot of screenshots) {
    if (!screenshot || !isText(screenshot.viewport)) continue;
    viewportCounts.set(screenshot.viewport, (viewportCounts.get(screenshot.viewport) || 0) + 1);
    if (isText(screenshot.path)) {
      if (screenshotPaths.has(screenshot.path)) errors.push('Screenshot paths must be unique across viewports: ' + screenshot.path);
      screenshotPaths.add(screenshot.path);
    }
  }
  for (const viewport of REQUIRED_VIEWPORTS) {
    const matching = screenshots.filter(entry => entry && entry.viewport === viewport);
    if (matching.length !== 1) {
      errors.push(matching.length === 0
        ? 'A screenshot for the ' + viewport + ' viewport is required'
        : 'Exactly one screenshot for the ' + viewport + ' viewport is required');
      continue;
    }
    const item = matching[0];
    if (verifyEvidenceFile(projectRoot, item, 'screenshots.' + viewport, errors, viewport)) verifiedScreenshotPaths.add(item.path);
  }
  for (const viewport of viewportCounts.keys()) {
    if (!REQUIRED_VIEWPORTS.includes(viewport)) warnings.push('Unrecognised screenshot viewport was ignored: ' + viewport);
  }
  const validScreenshotPaths = verifiedScreenshotPaths;

  if (!isObject(review.dimensions)) {
    errors.push('dimensions must contain the ten independent craft scores');
  } else {
    for (const dimension of DIMENSIONS) {
      const value = review.dimensions[dimension.id];
      if (!isObject(value)) {
        errors.push('dimensions.' + dimension.id + ' is required');
        continue;
      }
      if (typeof value.score !== 'number' || !Number.isFinite(value.score) || value.score < 0 || value.score > 5) {
        errors.push('dimensions.' + dimension.id + '.score must be between 0 and 5');
      }
      if (!isText(value.rationale) || value.rationale.trim().length < 25) {
        errors.push('dimensions.' + dimension.id + '.rationale must contain a specific evidence-based explanation');
      }
      if (!Array.isArray(value.evidencePaths) || !value.evidencePaths.some(item => validScreenshotPaths.has(item))) {
        errors.push('dimensions.' + dimension.id + ' must cite at least one captured screenshot path');
      }
      if (typeof value.score === 'number' && value.score < (dimension.critical ? 4 : 3.5)) {
        if (!isText(value.repairDirective) || value.repairDirective.trim().length < 20) {
          errors.push('dimensions.' + dimension.id + '.repairDirective is required below its quality threshold');
        } else {
          repairPlan.push({
            id: 'dimension-' + dimension.id,
            dimension: dimension.id,
            severity: dimension.critical && value.score < 3 ? 'high' : 'medium',
            score: value.score,
            problem: value.rationale,
            repair: value.repairDirective,
            acceptanceCriterion: isText(value.acceptanceCriterion) ? value.acceptanceCriterion : 'Re-capture the same viewport and demonstrate a clear improvement in ' + dimension.label.toLowerCase() + '.'
          });
        }
      }
    }
    for (const key of Object.keys(review.dimensions)) {
      if (!DIMENSIONS.some(item => item.id === key)) warnings.push('Unknown visual-quality dimension was ignored: ' + key);
    }
  }

  const defects = Array.isArray(review.defects) ? review.defects : [];
  if (!Array.isArray(review.defects)) errors.push('defects must be an array, even when empty');
  const defectIds = new Set();
  for (const [index, defect] of defects.entries()) {
    const label = 'defects[' + index + ']';
    if (!isObject(defect)) { errors.push(label + ' must be an object'); continue; }
    if (!isText(defect.id) || defectIds.has(defect.id)) errors.push(label + '.id must be present and unique');
    defectIds.add(defect.id);
    if (!Object.prototype.hasOwnProperty.call(SEVERITY_RANK, defect.severity)) errors.push(label + '.severity is invalid');
    if (!DIMENSIONS.some(item => item.id === defect.dimension)) errors.push(label + '.dimension is not a registered quality dimension');
    if (!REQUIRED_VIEWPORTS.includes(defect.viewport)) errors.push(label + '.viewport must identify a captured viewport');
    for (const field of ['location', 'problem', 'repair', 'acceptanceCriterion']) {
      if (!isText(defect[field])) errors.push(label + '.' + field + ' is required');
    }
    if (!isText(defect.evidencePath) || !validScreenshotPaths.has(defect.evidencePath)) {
      errors.push(label + '.evidencePath must point to a hash-verified captured screenshot');
    }
    if (Object.prototype.hasOwnProperty.call(SEVERITY_RANK, defect.severity) && isText(defect.repair) && isText(defect.acceptanceCriterion)) {
      repairPlan.push({
        id: defect.id, dimension: defect.dimension, severity: defect.severity,
        viewport: defect.viewport, location: defect.location,
        problem: defect.problem, repair: defect.repair,
        acceptanceCriterion: defect.acceptanceCriterion,
        evidencePath: defect.evidencePath || null
      });
    }
  }

  const dimensionScores = DIMENSIONS.map(dimension => ({
    id: dimension.id,
    label: dimension.label,
    critical: dimension.critical,
    score: isObject(review.dimensions?.[dimension.id]) ? review.dimensions[dimension.id].score : null
  }));
  const completeScores = dimensionScores.every(item => typeof item.score === 'number' && Number.isFinite(item.score));
  const overallScore = completeScores
    ? Math.round((dimensionScores.reduce((sum, item) => sum + item.score, 0) / DIMENSIONS.length) * 20)
    : null;
  const belowThreshold = dimensionScores.filter(item => typeof item.score === 'number' &&
    item.score < (item.critical ? 4 : 3.5));
  const severeDefects = defects.filter(item => item && ['critical', 'high'].includes(item.severity));
  if (severeDefects.length) failures.push('Critical/high-severity visual defects remain unresolved');
  if (belowThreshold.length) failures.push('One or more craft dimensions are below the required threshold');
  if (overallScore !== null && overallScore < 85) failures.push('Overall visual-craft score is below 85/100');

  repairPlan.sort((a, b) =>
    (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9) ||
    (a.score ?? 5) - (b.score ?? 5) ||
    String(a.id).localeCompare(String(b.id))
  );
  const valid = errors.length === 0;
  const status = !valid ? 'blocked' : failures.length || repairPlan.length ? 'repair_required' : 'pass';
  return {
    valid,
    status,
    overallScore,
    scoreScale: '0–100, arithmetic mean of ten 0–5 craft dimensions multiplied by 20',
    thresholds: { overall: 85, criticalDimension: 4, otherDimension: 3.5, unresolvedCriticalOrHighDefects: 0 },
    screenshots: screenshots.filter(item => item && verifiedScreenshotPaths.has(item.path)).map(item => ({ viewport: item.viewport, path: item.path })),
    dimensions: dimensionScores,
    belowThreshold: belowThreshold.map(item => item.id),
    defects: defects.length,
    repairPlan,
    errors,
    failures,
    warnings,
    reviewerTrustBoundary: 'Reviewer and implementation agent IDs are host-supplied assertions, not cryptographic identity. Evidence files are path- and hash-verified; reviewer judgement remains a human/model critique requiring independent calibration.'
  };
}

module.exports = { DIMENSIONS, REQUIRED_VIEWPORTS, evaluateVisualQuality };
