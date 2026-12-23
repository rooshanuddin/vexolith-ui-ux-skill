'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateWebGLNeed, getVerticalPolicy } = require('../decision-policy');

test('WebGL score inputs are range checked', () => {
  assert.throws(() => evaluateWebGLNeed({ spatialValue: 2 }), /0 to 1/);
  assert.throws(() => evaluateWebGLNeed({ brandValue: NaN }), /0 to 1/);
});

test('restaurant profile defaults to restrained motion', () => {
  assert.equal(getVerticalPolicy('restaurant').motion, 'restrained');
});

test('WebGL gate explains every unmet condition', () => {
  const result = evaluateWebGLNeed({});
  assert.equal(result.justified, false);
  assert.equal(result.reasons.length, 3);
});
