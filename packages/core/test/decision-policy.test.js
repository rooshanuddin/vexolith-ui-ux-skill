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
