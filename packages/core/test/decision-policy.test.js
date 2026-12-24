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

test('WebGL policy keeps Three.js mandatory and reduces complexity when budgets are missing', () => {
  const result = evaluateWebGLNeed({});
  assert.equal(result.required, true);
  assert.equal(result.justified, true);
  assert.equal(result.ready, false);
  assert.equal(result.sceneComplexity, 'low');
  assert.equal(result.reasons.length, 3);
  assert.ok(result.policy.includes('mandatory'));
});

test('category matrix verticals receive a mandatory business-specific Three.js policy', () => {
  const restaurant = getVerticalPolicy('restaurant');
  assert.equal(restaurant.threeDRequired, true);
  assert.ok(restaurant.webgl.includes('mandatory'));
  const property = getVerticalPolicy('real-estate');
  assert.equal(property.threeDRequired, true);
  assert.equal(property.primaryConversion, 'property-inquiry-or-viewing');
  const food = getVerticalPolicy('food-beverage');
  assert.equal(food.threeDRequired, true);
  assert.ok(food.businessVisualDNA.threeDSceneIntents.length >= 2);
});
