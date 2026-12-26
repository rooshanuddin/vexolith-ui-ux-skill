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

test('Three.js is a conditional medium and missing budgets keep eligible scenes low complexity', () => {
  const result = evaluateWebGLNeed({
    storytellingValue: 0.9, spatialValue: 0.9, interactionValue: 0.8, brandValue: 0.9
  });
  assert.equal(result.required, false);
  assert.equal(result.justified, true);
  assert.equal(result.ready, false);
  assert.equal(result.sceneComplexity, 'low');
  assert.ok(result.reasons.some(reason => reason.includes('performance budget')));
  assert.ok(result.reasons.some(reason => reason.includes('fallback')));

  const noSpatialValue = evaluateWebGLNeed({});
  assert.equal(noSpatialValue.required, false);
  assert.equal(noSpatialValue.justified, false);
  assert.equal(noSpatialValue.ready, true);
  assert.equal(noSpatialValue.sceneComplexity, 'not-applicable');
  assert.ok(noSpatialValue.policy.includes('Select Three.js only when'));
});

test('category matrix verticals receive a task-selected visual-medium policy', () => {
  const restaurant = getVerticalPolicy('restaurant');
  assert.equal(restaurant.threeDRequired, false);
  assert.equal(restaurant.threeDPreferredWhenJustified, true);
  assert.ok(restaurant.webgl.includes('select-medium-from-business-task'));
  const property = getVerticalPolicy('real-estate');
  assert.equal(property.threeDRequired, false);
  assert.equal(property.primaryConversion, 'property-inquiry-or-viewing');
  const food = getVerticalPolicy('food-beverage');
  assert.equal(food.threeDRequired, false);
  assert.ok(food.businessVisualDNA.threeDSceneIntents.length >= 2);
});

test('legacy vertical policies retain their conversion defaults and receive canonical Business Visual DNA',()=>{
  const restaurant=getVerticalPolicy('restaurant');
  assert.equal(restaurant.canonicalVertical,'food-beverage');
  assert.equal(restaurant.primaryConversion,'reservation-or-order');
  assert.ok(restaurant.businessVisualDNA.subverticals.includes('chef-led restaurant'));
  assert.ok(restaurant.businessVisualDNA.evidenceTargets.includes('real menu and prices'));
  const saas=getVerticalPolicy('saas');
  assert.equal(saas.canonicalVertical,'saas-software');
  assert.ok(saas.businessVisualDNA.threeDSceneIntents.length>0);
  const canonical=getVerticalPolicy('food-beverage');
  assert.equal(canonical.canonicalVertical,'food-beverage');
  assert.ok(canonical.businessVisualDNA.subverticals.length>0);
});
