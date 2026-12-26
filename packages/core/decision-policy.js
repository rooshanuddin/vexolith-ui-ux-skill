'use strict';

const { VERTICALS } = require('./contracts');
const BUSINESS_VERTICAL_MATRIX = require('../../knowledge/business-visual-dna/vertical-matrix.json');

const VERTICAL_POLICY = Object.freeze({
  agency: { motion: 'high', webgl: 'select-medium-from-business-task', primaryConversion: 'qualified-inquiry' },
  freelancer: { motion: 'medium', webgl: 'select-medium-from-business-task', primaryConversion: 'contact' },
  saas: { motion: 'medium', webgl: 'select-medium-from-business-task', primaryConversion: 'trial-or-demo' },
  paas: { motion: 'medium-high', webgl: 'select-medium-from-business-task', primaryConversion: 'start-building' },
  'developer-tool': { motion: 'medium-high', webgl: 'select-medium-from-business-task', primaryConversion: 'install-or-connect' },
  fashion: { motion: 'editorial', webgl: 'select-medium-from-business-task', primaryConversion: 'purchase' },
  restaurant: { motion: 'restrained', webgl: 'select-medium-from-business-task', primaryConversion: 'reservation-or-order' },
  'real-estate': { motion: 'cinematic', webgl: 'select-medium-from-business-task', primaryConversion: 'property-inquiry-or-viewing' },
  custom: { motion: 'brief-led', webgl: 'select-medium-from-business-task', primaryConversion: 'brief-led' }
});

const LEGACY_VERTICAL_CANONICAL=Object.freeze({agency:'agency-professional-services',freelancer:'agency-professional-services',saas:'saas-software',paas:'developer-tools','developer-tool':'developer-tools',fashion:'fashion-luxury',restaurant:'food-beverage'});

const REFERENCE_PRIORITY = Object.freeze([
  { id: 'openrouter-universe', priority: 1, url: 'https://openrouter.ai/openrouter-universe' },
  { id: 'awwwards', priority: 2, url: 'https://www.awwwards.com/' },
  { id: 'landing-love', priority: 3, url: 'https://www.landing.love/' }
]);

function getVerticalPolicy(vertical) {
  if (!VERTICALS.includes(vertical)) throw new TypeError('unsupported vertical: ' + vertical);
  const canonicalVertical = LEGACY_VERTICAL_CANONICAL[vertical] || vertical;
  const category = BUSINESS_VERTICAL_MATRIX.verticals.find(item => item.id === canonicalVertical);
  const legacy = VERTICAL_POLICY[vertical];
  if (!legacy && !category) throw new TypeError('unsupported vertical policy: ' + vertical);
  return {
    vertical,
    canonicalVertical,
    ...(legacy || { motion: 'business-led', webgl: 'select-medium-from-business-task', primaryConversion: category.primaryConversions[0] || 'derive-from-brief' }),
    threeDRequired: false,
    threeDPreferredWhenJustified: true,
    visualMediumPolicy: 'Select the medium from visitor task, story, verified assets, mobile constraints and measurable budgets.',
    ...(category ? { businessVisualDNA: {
      label: category.label,
      subverticals: category.subverticals,
      visitorQuestions: category.visitorQuestions,
      evidenceTargets: category.evidenceTargets,
      threeDSceneIntents: category.threeDSceneIntents,
      avoid: category.avoid
    } } : {})
  };
}

/**
 * Conservative WebGL gate. Scores are explicit inputs from the design brief,
 * not measurements or claims inferred by this helper.
 */
function evaluateWebGLNeed(input = {}) {
  const dimensions = ['storytellingValue', 'spatialValue', 'interactionValue', 'brandValue'];
  const values = {};
  for (const key of dimensions) {
    const value = input[key] === undefined ? 0 : Number(input[key]);
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new TypeError(key + ' must be a number from 0 to 1');
    }
    values[key] = value;
  }

  const score =
    values.storytellingValue * 0.30 +
    values.spatialValue * 0.30 +
    values.interactionValue * 0.20 +
    values.brandValue * 0.20;
  const budgetAvailable = input.performanceBudgetAvailable === true;
  const fallbackAvailable = input.fallbackAvailable === true;
  const justified = score >= 0.45;
  const sceneReady = !justified || (budgetAvailable && fallbackAvailable);
  return {
    required: false,
    recommended: justified,
    justified,
    ready: sceneReady,
    decision: justified ? 'threejs-eligible' : 'prefer-lighter-medium',
    score: Number(score.toFixed(2)),
    sceneComplexity: !justified ? 'not-applicable' : !budgetAvailable ? 'low' : score >= 0.78 ? 'rich' : 'moderate',
    policy: 'Select Three.js only when spatial storytelling, direct manipulation or business-specific scene value justifies its measured cost.',
    reasons: [
      !justified ? 'The supplied design-value scores do not justify a live Three.js renderer; compare photography, video, SVG/canvas or DOM-led alternatives.' : null,
      justified && !budgetAvailable ? 'A performance budget is missing; Three.js is not ready for approval.' : null,
      justified && !fallbackAvailable ? 'A meaningful static/reduced-motion fallback is required before approval.' : null
    ].filter(Boolean)
  };
}

function getReferencePriority() {
  return REFERENCE_PRIORITY.map(item => ({ ...item }));
}

module.exports = { VERTICAL_POLICY, REFERENCE_PRIORITY, getVerticalPolicy, evaluateWebGLNeed, getReferencePriority };
