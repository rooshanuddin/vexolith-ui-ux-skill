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
  const brain = getVerticalPolicy('restaurant').restaurantDesignBrain;
  assert.equal(brain.id, 'restaurant-experience-brain');
  assert.equal(brain.canonicalVertical, 'food-beverage');
  assert.ok(brain.classifyBeforeDesign.some(rule => rule.subvertical === 'quick service / QSR'));
  assert.ok(brain.automaticVisualFailures.some(rule => rule.includes('Food visual overlaps')));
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
  assert.equal(getVerticalPolicy('food-beverage', 'D2C packaged food / beverage').restaurantDesignBrain, undefined);
  assert.ok(getVerticalPolicy('food-beverage', 'quick service / QSR').restaurantDesignBrain);
  assert.ok(getVerticalPolicy('food-beverage', 'burger shop').restaurantDesignBrain);
  assert.ok(getVerticalPolicy('food-beverage', 'restaurant').restaurantDesignBrain);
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
