'use strict';

const targets = require('../../knowledge/marketplace/targets.json');

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function getDistributionTargets() {
  return clone(targets.targets);
}

function getDistributionTarget(id) {
  const target = targets.targets.find(item => item.id === id);
  if (!target) throw new TypeError('unknown distribution target: ' + id);
  return clone(target);
}

function evaluateDistributionReadiness(id, facts = {}) {
  const target = getDistributionTarget(id);
  const missing = [];
  const satisfied = [];

  for (const check of target.requiredChecks || []) {
    const value = facts[check.id];
    const complete = check.type === 'httpsUrl'
      ? typeof value === 'string' && /^https:\/\/[^\\s]+$/i.test(value)
      : check.type === 'nonEmpty'
        ? typeof value === 'string' && value.trim().length > 0
        : value === true;

    if (complete) satisfied.push(check.id);
    else missing.push({ id: check.id, label: check.label, type: check.type || 'boolean' });
  }

  return {
    targetId: target.id,
    targetName: target.name,
    routeType: target.routeType,
    readyToSubmit: missing.length === 0,
    status: missing.length === 0 ? 'ready' : 'blocked',
    satisfied,
    missing,
    nextAction: missing.length ? 'Complete the missing prerequisites before submitting.' : target.submissionAction
  };
}

module.exports = { getDistributionTargets, getDistributionTarget, evaluateDistributionReadiness };
