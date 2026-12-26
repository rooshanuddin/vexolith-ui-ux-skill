'use strict';

const { VERTICALS } = require('./contracts');
const BUSINESS_VERTICAL_MATRIX = require('../../knowledge/business-visual-dna/vertical-matrix.json');
const RESTAURANT_DESIGN_PROFILE = require('../../knowledge/business-visual-dna/restaurant-design-profile.json');
const { resolveBusinessTaxonomy } = require('./business-visual-dna');

const VERTICAL_POLICY = Object.freeze({
  agency: { motion: 'high', webgl: 'mandatory-business-specific-threejs-scene', primaryConversion: 'qualified-inquiry' },
  freelancer: { motion: 'medium', webgl: 'mandatory-business-specific-threejs-scene', primaryConversion: 'contact' },
  saas: { motion: 'medium', webgl: 'mandatory-business-specific-threejs-scene', primaryConversion: 'trial-or-demo' },
  paas: { motion: 'medium-high', webgl: 'mandatory-business-specific-threejs-scene', primaryConversion: 'start-building' },
  'developer-tool': { motion: 'medium-high', webgl: 'mandatory-business-specific-threejs-scene', primaryConversion: 'install-or-connect' },
  fashion: { motion: 'editorial', webgl: 'mandatory-business-specific-threejs-scene', primaryConversion: 'purchase' },
  restaurant: { motion: 'restrained', webgl: 'mandatory-business-specific-threejs-scene', primaryConversion: 'reservation-or-order' },
  'real-estate': { motion: 'cinematic', webgl: 'mandatory-business-specific-threejs-scene', primaryConversion: 'property-inquiry-or-viewing' },
  custom: { motion: 'brief-led', webgl: 'mandatory-business-specific-threejs-scene', primaryConversion: 'brief-led' }
});

const LEGACY_VERTICAL_CANONICAL=Object.freeze({agency:'agency-professional-services',freelancer:'agency-professional-services',saas:'saas-software',paas:'developer-tools','developer-tool':'developer-tools',fashion:'fashion-luxury',restaurant:'food-beverage'});

const REFERENCE_PRIORITY = Object.freeze([
  { id: 'openrouter-universe', priority: 1, url: 'https://openrouter.ai/openrouter-universe' },
  { id: 'awwwards', priority: 2, url: 'https://www.awwwards.com/' },
  { id: 'landing-love', priority: 3, url: 'https://www.landing.love/' }
]);

function getVerticalPolicy(vertical, subvertical = null) {
  if (!VERTICALS.includes(vertical)) throw new TypeError('unsupported vertical: ' + vertical);
  const canonicalVertical = LEGACY_VERTICAL_CANONICAL[vertical] || vertical;
  const category = BUSINESS_VERTICAL_MATRIX.verticals.find(item => item.id === canonicalVertical);
  const legacy = VERTICAL_POLICY[vertical];
  if (!legacy && !category) throw new TypeError('unsupported vertical policy: ' + vertical);
  const restaurantSubverticals = new Set(['chef-led restaurant','fine dining','casual dining','quick service / qsr','delivery-first kitchen','cafe','bakery / patisserie','bar / wine / tea house','food truck / pop-up']);
  const resolvedSubvertical = resolveBusinessTaxonomy({ vertical, subvertical }).subvertical;
  const requestedSubvertical = String(subvertical || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  const restaurantDesignApplies = vertical === 'restaurant' || (canonicalVertical === 'food-beverage' && (restaurantSubverticals.has(String(resolvedSubvertical || '').trim().toLowerCase()) || requestedSubvertical === 'restaurant'));
  return {
    vertical,
    canonicalVertical,
    ...(legacy || { motion: 'business-led', webgl: 'mandatory-business-specific-threejs-scene', primaryConversion: category.primaryConversions[0] || 'derive-from-brief' }),
    threeDRequired: true,
    ...(restaurantDesignApplies ? { restaurantDesignBrain: RESTAURANT_DESIGN_PROFILE } : {}),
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
  const sceneComplexity = score >= 0.78 && budgetAvailable ? 'rich'
    : score >= 0.45 && budgetAvailable ? 'moderate' : 'low';
  const ready = budgetAvailable && fallbackAvailable;

  return {
    required: true,
    justified: true,
    ready,
    score: Number(score.toFixed(2)),
    sceneComplexity,
    policy: 'Three.js is mandatory for every new visual website or product experience.',
    reasons: [
      score < 0.45 ? 'Choose a compact, business-specific procedural Three.js scene; low visual complexity does not remove the scene requirement.' : null,
      !budgetAvailable ? 'A performance budget is missing; keep the required scene low-complexity and block acceptance until the budget is recorded.' : null,
      !fallbackAvailable ? 'A static poster and reduced-motion fallback are required before acceptance.' : null
    ].filter(Boolean)
  };
}

function getReferencePriority() {
  return REFERENCE_PRIORITY.map(item => ({ ...item }));
}

module.exports = { VERTICAL_POLICY, REFERENCE_PRIORITY, getVerticalPolicy, evaluateWebGLNeed, getReferencePriority };
