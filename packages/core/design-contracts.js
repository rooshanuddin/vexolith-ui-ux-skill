'use strict';

const CONTRAST_THRESHOLDS = Object.freeze({
  normalText: 4.5,
  largeText: 3,
  nonText: 3
});

const SUPPORTED_VISUAL_MEDIA = Object.freeze(['live-3d','pre-rendered-3d','webgl-shader','video','photography','svg-canvas','dom-css']);
const isText = value => typeof value === 'string' && value.trim().length > 0;
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value);

const RELEASE_GATES = Object.freeze([
  'build',
  'runtime',
  'primaryConversion',
  'responsive',
  'keyboard',
  'accessibility',
  'reducedMotion',
  'security',
  'performance',
  'threeDScene',
  'visualMedium',
  'legal',
  'documentation',
  'support'
]);

function parseHexColor(value) {
  if (typeof value !== 'string') throw new TypeError('color must be a hex string');
  const match = value.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) throw new TypeError('invalid hex color: ' + value);
  let hex = match[1];
  if (hex.length === 3) hex = hex.split('').map(char => char + char).join('');
  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16)
  ];
}

function linearizeChannel(channel) {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
}

function relativeLuminance(color) {
  const [red, green, blue] = parseHexColor(color).map(linearizeChannel);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(foreground, background) {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  const light = Math.max(first, second);
  const dark = Math.min(first, second);
  return Number(((light + 0.05) / (dark + 0.05)).toFixed(2));
}

function evaluateContrast(foreground, background, usage = 'normalText') {
  if (!Object.hasOwn(CONTRAST_THRESHOLDS, usage)) {
    throw new TypeError('usage must be normalText, largeText, or nonText');
  }
  const ratio = contrastRatio(foreground, background);
  const required = CONTRAST_THRESHOLDS[usage];
  return { foreground, background, usage, ratio, required, passes: ratio >= required };
}

function validateTokenSystem(tokens) {
  const errors = [];
  const warnings = [];
  const contrastChecks = [];

  if (!tokens || typeof tokens !== 'object' || Array.isArray(tokens)) {
    return { valid: false, errors: ['tokens must be an object'], warnings, contrastChecks };
  }

  const colors = tokens.colors || {};
  if (!colors || typeof colors !== 'object' || Array.isArray(colors)) {
    errors.push('colors must be an object');
  } else {
    for (const [role, value] of Object.entries(colors)) {
      try {
        parseHexColor(value);
      } catch (error) {
        errors.push('colors.' + role + ': ' + error.message);
      }
    }
  }

  const pairs = Array.isArray(tokens.contrastPairs) ? tokens.contrastPairs : [];
  for (const pair of pairs) {
    if (!pair || typeof pair !== 'object') {
      errors.push('contrastPairs entries must be objects');
      continue;
    }
    const foreground = colors[pair.foreground];
    const background = colors[pair.background];
    if (!foreground || !background) {
      errors.push('contrast pair references an unknown color role');
      continue;
    }
    try {
      const result = evaluateContrast(foreground, background, pair.usage || 'normalText');
      contrastChecks.push({ ...result, roles: { foreground: pair.foreground, background: pair.background } });
      if (!result.passes) {
        errors.push(
          'contrast ' + pair.foreground + ' on ' + pair.background +
          ' is ' + result.ratio + ':1; requires ' + result.required + ':1 for ' + result.usage
        );
      }
    } catch (error) {
      errors.push(error.message);
    }
  }

  const typography = tokens.typography || {};
  if (!typography || typeof typography !== 'object' || Array.isArray(typography)) {
    errors.push('typography must be an object');
  } else if (!Object.keys(typography).length) {
    errors.push('typography must define at least one role');
  } else {
    for (const [role, spec] of Object.entries(typography)) {
      const size = Number(spec && spec.sizePx);
      if (!Number.isFinite(size) || size < 10 || size > 120) {
        errors.push('typography.' + role + '.sizePx must be between 10 and 120');
      }
      const lineHeight = Number(spec && spec.lineHeight);
      if (!Number.isFinite(lineHeight) || lineHeight < 1 || lineHeight > 2.2) {
        errors.push('typography.' + role + '.lineHeight must be between 1 and 2.2');
      }
      if (!spec || typeof spec.family !== 'string' || !spec.family.trim()) {
        errors.push('typography.' + role + '.family is required');
      }
    }
  }

  const spacing = tokens.spacing || {};
  if (!spacing || typeof spacing !== 'object' || Array.isArray(spacing)) {
    errors.push('spacing must be an object');
  } else if (!Object.keys(spacing).length) {
    errors.push('spacing scale must define at least one role');
  } else {
    for (const [role, raw] of Object.entries(spacing)) {
      const numeric = typeof raw === 'number' ? raw : Number(String(raw).replace(/px$/, ''));
      if (!Number.isFinite(numeric) || numeric <= 0 || numeric > 512) {
        errors.push('spacing.' + role + ' must be a positive px value up to 512');
      }
    }
  }

  const motion = tokens.motion || {};
  if (!motion || typeof motion !== 'object' || Array.isArray(motion)) {
    errors.push('motion must be an object');
  } else {
    if (motion.reducedMotion !== 'static' && motion.reducedMotion !== 'simplified') {
      errors.push('motion.reducedMotion must be static or simplified');
    }
    if (motion.staticFallback !== true) {
      errors.push('motion.staticFallback must be true');
    }
    if (!Object.keys(motion.durations || {}).length) errors.push('motion.durations must define at least one timing token');
    for (const [name, duration] of Object.entries(motion.durations || {})) {
      const value = Number(duration);
      if (!Number.isFinite(value) || value < 0 || value > 2000) {
        errors.push('motion.durations.' + name + ' must be between 0 and 2000ms');
      }
    }
  }

  if (!Object.keys(colors).length) errors.push('colors must define at least one semantic role');
  if (!pairs.length) errors.push('contrastPairs must include at least one real foreground/background pair');
  return { valid: errors.length === 0, errors, warnings, contrastChecks };
}

function validatePageArchitecture(architecture) {
  const errors = [];
  const warnings = [];
  if (!architecture || typeof architecture !== 'object' || Array.isArray(architecture)) {
    return { valid: false, errors: ['architecture must be an object'], warnings };
  }

  if (typeof architecture.primaryConversion !== 'string' || !architecture.primaryConversion.trim()) {
    errors.push('primaryConversion is required');
  }
  if (!Array.isArray(architecture.sections) || !architecture.sections.length) {
    errors.push('sections must be a non-empty array');
    return { valid: false, errors, warnings };
  }

  const ids = new Set();
  let hasHero = false;
  let conversionFound = false;
  let sceneSectionFound = false;
  for (const [index, section] of architecture.sections.entries()) {
    const prefix = 'sections[' + index + ']';
    if (!section || typeof section !== 'object') {
      errors.push(prefix + ' must be an object');
      continue;
    }
    if (!section.id || typeof section.id !== 'string') errors.push(prefix + '.id is required');
    else if (ids.has(section.id)) errors.push(prefix + '.id duplicates ' + section.id);
    else ids.add(section.id);

    if (!section.title || !String(section.title).trim()) errors.push(prefix + '.title is required');
    if (!section.visitorQuestion || !String(section.visitorQuestion).trim()) {
      errors.push(prefix + '.visitorQuestion is required');
    }
    if (!section.contentJob || !String(section.contentJob).trim()) {
      errors.push(prefix + '.contentJob is required');
    }
    if (!['dom', 'canvas', 'mixed'].includes(section.rendering)) {
      errors.push(prefix + '.rendering must be dom, canvas, or mixed');
    }
    if (section.type === 'hero') hasHero = true;
    if (section.type === '3d-scene' || section.rendering === 'canvas' || section.rendering === 'mixed') {
      sceneSectionFound = true;
    }
    if (section.type === 'conversion' && Array.isArray(section.actions) &&
        section.actions.some(action => action && action.id === architecture.primaryConversion)) {
      conversionFound = true;
    }
    if (section.essentialInformation === true && section.rendering === 'canvas') {
      errors.push(prefix + ' contains essential information only in canvas; provide an accessible DOM equivalent');
    }
    if (section.actions && !Array.isArray(section.actions)) errors.push(prefix + '.actions must be an array');
  }

  if (!hasHero) warnings.push('No section is designated as the hero');
  if (architecture.primaryConversion && !conversionFound) {
    errors.push('primaryConversion must match an action id in a conversion section');
  }

  const selectedMedium = architecture.visualMedium;
  const hasMediumContract = selectedMedium && typeof selectedMedium === 'object' && !Array.isArray(selectedMedium);
  const mediumId = hasMediumContract ? String(selectedMedium.id || '') : null;
  if (hasMediumContract) {
    if (!SUPPORTED_VISUAL_MEDIA.includes(mediumId)) errors.push('visualMedium.id must be a registered medium');
    for (const field of ['rationale','businessPurpose','fallback','mobileAdaptation']) {
      if (typeof selectedMedium[field] !== 'string' || !selectedMedium[field].trim()) errors.push('visualMedium.' + field + ' is required');
    }
    if (['live-3d','webgl-shader'].includes(mediumId) &&
        (!selectedMedium.performanceBudget || typeof selectedMedium.performanceBudget !== 'object')) {
      errors.push('GPU-dependent visualMedium requires a measurable performanceBudget');
    }
  }
  const scene = architecture.threeDScene;
  const sceneRequired = !hasMediumContract || mediumId === 'live-3d';
  if (!sceneRequired) {
    if (scene && scene.status !== 'not_applicable') warnings.push('Three.js is present although the approved medium does not require it; justify the extra renderer or remove it.');
    if (scene && scene.status === 'not_applicable' && !String(scene.notApplicableReason || '').trim()) errors.push('threeDScene.notApplicableReason is required when the selected visual medium does not use Three.js');
  } else if (!scene || typeof scene !== 'object' || Array.isArray(scene)) {
    errors.push('threeDScene is required when visualMedium selects live-3d (or when using the legacy architecture contract)');
  } else {
    for (const field of ['sectionId', 'businessPurpose', 'visualMetaphor', 'fallback']) {
      if (typeof scene[field] !== 'string' || !scene[field].trim()) {
        errors.push('threeDScene.' + field + ' is required');
      }
    }
    if (scene.businessSpecific !== true) errors.push('threeDScene.businessSpecific must be true');
    const renderer = String(scene.renderer || '').toLowerCase();
    if (!['three.js', 'react-three-fiber', 'threlte'].includes(renderer)) {
      errors.push('threeDScene.renderer must be three.js, react-three-fiber, or threlte');
    }
    if (!['static', 'simplified'].includes(scene.reducedMotion)) {
      errors.push('threeDScene.reducedMotion must be static or simplified');
    }
    if (!scene.performanceBudget || typeof scene.performanceBudget !== 'object' ||
        !Number.isFinite(Number(scene.performanceBudget.maxDpr)) ||
        Number(scene.performanceBudget.maxDpr) < 1 || Number(scene.performanceBudget.maxDpr) > 2) {
      errors.push('threeDScene.performanceBudget.maxDpr must be between 1 and 2');
    }
    const sceneSection = architecture.sections.find(section => section && section.id === scene.sectionId);
    if (!sceneSection || !['canvas', 'mixed'].includes(sceneSection.rendering)) {
      errors.push('threeDScene.sectionId must reference a canvas or mixed-rendering section');
    }
  }
  if (sceneRequired && !sceneSectionFound) errors.push('architecture must include a real Three.js scene section (canvas or mixed rendering)');
  return { valid: errors.length === 0, errors, warnings };
}

function validateMotionPlan(plan) {
  const errors = [];
  const warnings = [];
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) {
    return { valid: false, errors: ['motion plan must be an object'], warnings };
  }
  if (!Array.isArray(plan.sequences)) {
    return { valid: false, errors: ['sequences must be an array'], warnings };
  }
  if (plan.sequences.length === 0) errors.push('motion plan must define at least one purposeful interaction or state sequence');

  const ids = new Set();
  for (const [index, sequence] of plan.sequences.entries()) {
    const prefix = 'sequences[' + index + ']';
    if (!sequence || typeof sequence !== 'object') {
      errors.push(prefix + ' must be an object');
      continue;
    }
    if (!sequence.id || typeof sequence.id !== 'string') errors.push(prefix + '.id is required');
    else if (ids.has(sequence.id)) errors.push(prefix + '.id duplicates ' + sequence.id);
    else ids.add(sequence.id);

    if (!['load', 'scroll', 'hover', 'focus', 'click', 'press', 'pointer', 'drag', 'touch', 'time', 'state', 'route', 'visibility', 'resize'].includes(sequence.trigger)) {
      errors.push(prefix + '.trigger is invalid');
    }
    const duration = Number(sequence.durationMs);
    const maximumDuration = sequence.loop === true ? 60000 : 2000;
    if (!Number.isFinite(duration) || duration < 0 || duration > maximumDuration) {
      errors.push(prefix + '.durationMs must be between 0 and ' + maximumDuration + (sequence.loop === true ? ' for a loop cycle' : ' for a non-looping transition'));
    }
    if (sequence.loop !== undefined && typeof sequence.loop !== 'boolean') errors.push(prefix + '.loop must be a boolean when provided');
    if (sequence.easing !== undefined) {
      const easing = String(sequence.easing).trim();
      const named = ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'spring', 'bounce', 'steps', 'keyframes', 'scroll-linked'];
      const bezier = /^cubic-bezier\(\s*-?(?:\d+\.?\d*|\.\d+)\s*,\s*-?(?:\d+\.?\d*|\.\d+)\s*,\s*-?(?:\d+\.?\d*|\.\d+)\s*,\s*-?(?:\d+\.?\d*|\.\d+)\s*\)$/i;
      if (!named.includes(easing) && !bezier.test(easing)) errors.push(prefix + '.easing must be a supported named curve or cubic-bezier()');
    }
    if (!sequence.reducedMotion || !['static', 'simplified'].includes(sequence.reducedMotion)) {
      errors.push(prefix + '.reducedMotion must be static or simplified');
    }
    if (!sequence.fallback || !String(sequence.fallback).trim()) {
      errors.push(prefix + '.fallback is required');
    }
    if (!sequence.mobileBehavior || !String(sequence.mobileBehavior).trim()) {
      errors.push(prefix + '.mobileBehavior is required');
    }
    if (sequence.trigger === 'scroll') {
      if (sequence.nativeScroll !== true) errors.push(prefix + ' must preserve native scrolling');
      if (sequence.scrollHijack === true) errors.push(prefix + ' must not hijack scrolling');
    }
    if (sequence.essentialContentBlocked === true) {
      errors.push(prefix + ' blocks essential content during motion');
    }
    if (duration > 1200 && sequence.loop !== true) warnings.push(prefix + ' uses a long non-looping animation; justify the duration');
  }

  return { valid: errors.length === 0, errors, warnings };
}

function evaluateReleaseReadiness(report) {
  const errors = [];
  const blocked = [];
  const failures = [];
  const gates = report && report.gates;
  const deliverableType = report && report.deliverableType ? String(report.deliverableType) : 'visual_product';
  const validDeliverableTypes = ['visual_website', 'visual_product', 'non_visual'];
  if (!validDeliverableTypes.includes(deliverableType)) {
    errors.push('deliverableType must be visual_website, visual_product, or non_visual');
  }
  if (!gates || typeof gates !== 'object' || Array.isArray(gates)) {
    return {
      productionReady: false,
      status: 'blocked',
      errors: ['gates must be an object'],
      blocked: RELEASE_GATES.slice(),
      failures: []
    };
  }

  for (const id of RELEASE_GATES) {
    const gate = gates[id];
    if (!gate || typeof gate !== 'object') {
      blocked.push(id);
      continue;
    }
    if (!['pass', 'fail', 'blocked', 'not_applicable'].includes(gate.status)) {
      errors.push('gate ' + id + ' has invalid status');
      blocked.push(id);
      continue;
    }
    if (gate.status === 'pass' && (!Array.isArray(gate.evidence) || !gate.evidence.length)) {
      errors.push('gate ' + id + ' is marked pass without evidence');
      blocked.push(id);
      continue;
    }
    if (gate.status === 'not_applicable' && (!gate.reason || !String(gate.reason).trim())) {
      errors.push('gate ' + id + ' is not_applicable without a reason');
      blocked.push(id);
      continue;
    }
    if (id === 'visualMedium' && deliverableType === 'non_visual') {
      if (gate.status !== 'not_applicable') {
        errors.push('non-visual deliverables must mark the visual-medium gate not_applicable.');
        blocked.push(id);
        continue;
      }
      if (!report.nonVisualReason || !String(report.nonVisualReason).trim()) {
        errors.push('non-visual deliverables must include report.nonVisualReason before the visual-medium gate can be not_applicable');
        blocked.push(id);
        continue;
      }
    }
    if (id === 'visualMedium' && deliverableType !== 'non_visual' && gate.status !== 'pass') {
      errors.push('Visual deliverables require a passing visual-medium gate with an approved medium and rationale.');
      blocked.push(id);
      continue;
    }
    if (id === 'threeDScene' && deliverableType === 'non_visual' && gate.status !== 'not_applicable') {
      errors.push('Non-visual deliverables must mark the Three.js scene gate not_applicable.');
      blocked.push(id);
      continue;
    }
    if (id === 'threeDScene' && gate.status === 'not_applicable') {
      if (deliverableType === 'non_visual') {
        if (!report.nonVisualReason || !String(report.nonVisualReason).trim()) {
          errors.push('non-visual deliverables must include report.nonVisualReason before the Three.js gate can be not_applicable');
          blocked.push(id);
          continue;
        }
      } else {
        const medium = report.visualMedium;
        const mediumId = medium && String(medium.id || medium.mediumId || '');
        if (mediumId === 'live-3d') {
          errors.push('A live-3d visual medium cannot mark the Three.js scene not_applicable; a passing scene gate is required.');
          blocked.push(id);
          continue;
        }
        if (!SUPPORTED_VISUAL_MEDIA.includes(mediumId)) {
          errors.push('A visual deliverable may omit the Three.js scene only when a valid non-live-3D medium is recorded in report.visualMedium.');
          blocked.push(id);
          continue;
        }
        if (!isText(medium.rationale) || !isText(medium.fallback) || !isText(medium.businessPurpose)) {
          errors.push('A non-Three.js visual medium requires an evidence-backed rationale, businessPurpose and fallback.');
          blocked.push(id);
          continue;
        }
      }
    }
    if (id === 'visualMedium' && deliverableType !== 'non_visual' && gate.status === 'pass') {
      const medium = report.visualMedium;
      const mediumId = medium && String(medium.id || medium.mediumId || '');
      if (!SUPPORTED_VISUAL_MEDIA.includes(mediumId)) {
        errors.push('A visual deliverable must record a supported medium in report.visualMedium.');
        blocked.push(id);
        continue;
      }
      for (const field of ['rationale','businessPurpose','signatureMoment','fallback','mobileAdaptation']) {
        if (!isText(medium[field])) {
          errors.push('report.visualMedium.' + field + ' is required for visual deliverables.');
          blocked.push(id);
        }
      }
      if (['live-3d','webgl-shader'].includes(mediumId)) {
        if (!isObject(medium.performanceBudget)) {
          errors.push('GPU-dependent visual mediums require report.visualMedium.performanceBudget.');
          blocked.push(id);
        } else {
          for (const field of ['startupMs','gpuMemoryMB','maxDpr','drawCalls','assetWeightMB']) {
            const value = medium.performanceBudget[field];
            if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
              errors.push('report.visualMedium.performanceBudget.' + field + ' must be a positive finite number.');
              blocked.push(id);
            }
          }
        }
      }
    }
    if (id === 'threeDScene' && deliverableType !== 'non_visual' && report.visualMedium) {
      const selectedMedium = String(report.visualMedium.id || report.visualMedium.mediumId || '');
      if (selectedMedium === 'live-3d' && gate.status !== 'pass') {
        errors.push('A live-3d visual medium requires a passing Three.js scene gate.');
        blocked.push(id);
      } else if (selectedMedium && selectedMedium !== 'live-3d' && gate.status !== 'not_applicable') {
        errors.push('A non-live-3D visual medium must mark the Three.js scene gate not_applicable with a specific reason.');
        blocked.push(id);
      }
    }
    if (gate.status === 'fail') failures.push(id);
    if (gate.status === 'blocked') blocked.push(id);
  }

  const productionReady = errors.length === 0 && blocked.length === 0 && failures.length === 0;
  return {
    productionReady,
    status: productionReady ? 'ready' : failures.length ? 'failed' : 'blocked',
    errors,
    blocked,
    failures,
    passed: RELEASE_GATES.filter(id => gates[id] && gates[id].status === 'pass'),
    notApplicable: RELEASE_GATES.filter(id => gates[id] && gates[id].status === 'not_applicable')
  };
}

module.exports = {
  CONTRAST_THRESHOLDS,
  SUPPORTED_VISUAL_MEDIA,
  RELEASE_GATES,
  parseHexColor,
  relativeLuminance,
  contrastRatio,
  evaluateContrast,
  validateTokenSystem,
  validatePageArchitecture,
  validateMotionPlan,
  evaluateReleaseReadiness
};
