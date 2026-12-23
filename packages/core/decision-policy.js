'use strict';

const { VERTICALS } = require('./contracts');

const VERTICAL_POLICY = Object.freeze({
  agency: { motion: 'high', webgl: 'selective', primaryConversion: 'qualified-inquiry' },
  freelancer: { motion: 'medium', webgl: 'optional', primaryConversion: 'contact' },
  saas: { motion: 'medium', webgl: 'optional', primaryConversion: 'trial-or-demo' },
  paas: { motion: 'medium-high', webgl: 'selective', primaryConversion: 'start-building' },
  'developer-tool': { motion: 'medium-high', webgl: 'selective', primaryConversion: 'install-or-connect' },
  fashion: { motion: 'editorial', webgl: 'optional', primaryConversion: 'purchase' },
  restaurant: { motion: 'restrained', webgl: 'rare', primaryConversion: 'reservation-or-order' },
  custom: { motion: 'brief-led', webgl: 'brief-led', primaryConversion: 'brief-led' }
});

const REFERENCE_PRIORITY = Object.freeze([
  { id: 'openrouter-universe', priority: 1, url: 'https://openrouter.ai/openrouter-universe' },
  { id: 'awwwards', priority: 2, url: 'https://www.awwwards.com/' },
  { id: 'landing-love', priority: 3, url: 'https://www.landing.love/' }
]);

function getVerticalPolicy(vertical) {
  if (!VERTICALS.includes(vertical)) throw new TypeError('unsupported vertical: ' + vertical);
  return { vertical, ...VERTICAL_POLICY[vertical] };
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
  const justified = score >= 0.65 && budgetAvailable && fallbackAvailable;

  return {
    justified,
    score: Number(score.toFixed(2)),
    threshold: 0.65,
    reasons: [
      score < 0.65 ? '3D value is not sufficiently demonstrated; prefer DOM, CSS, SVG, or media.' : null,
      !budgetAvailable ? 'No performance budget has been confirmed.' : null,
      !fallbackAvailable ? 'A static or reduced-motion fallback is required.' : null
    ].filter(Boolean)
  };
}

function getReferencePriority() {
  return REFERENCE_PRIORITY.map(item => ({ ...item }));
}

module.exports = { VERTICAL_POLICY, REFERENCE_PRIORITY, getVerticalPolicy, evaluateWebGLNeed, getReferencePriority };
