'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const {getDesignPlaybook,recommendVisualMedium,validateSpecificity,validateSubverticalResearch,buildDesignBrainPlan,listDesignBrainCatalog}=require('../design-brain');

test('all registered business verticals resolve to their own design playbook',()=>{
 const c=listDesignBrainCatalog();assert.equal(c.verticalCount,20);assert.equal(c.subverticalProfileCount,11);
 for(const id of c.verticalIds){const p=getDesignPlaybook({vertical:id});assert.ok(p.playbook);assert.ok(p.playbook.visitorPriorities.length>=3);assert.ok(p.playbook.avoid.length>=2);}
});
test('food and beverage subverticals distinguish QSR, fine dining and delivery-first kitchens',()=>{
 const q=getDesignPlaybook({vertical:'food-beverage',subvertical:'quick service / QSR'});
 const f=getDesignPlaybook({vertical:'food-beverage',subvertical:'fine dining'});
 const d=getDesignPlaybook({vertical:'food-beverage',subvertical:'delivery-first kitchen'});
 assert.equal(q.playbookStatus,'specialized');assert.match(q.subverticalProfile.visual,/Product-led hero/);
 assert.match(f.subverticalProfile.visual,/Quiet editorial/);assert.match(d.subverticalProfile.conversion,/delivery coverage|coverage/);
});
test('a subcategory without a specialised profile keeps parent guidance and demands evidence',()=>{
 const p=getDesignPlaybook({vertical:'saas-software',subvertical:'Vertical CRM'});
 assert.equal(p.playbookStatus,'parent-playbook');assert.equal(p.specializationStatus,'research-required');assert.ok(p.researchQuestions.length>=5);
});

test('observed reference records without SHA-256 digests do not satisfy evidence coverage',()=>{
 const result=buildDesignBrainPlan({
  business:{name:'Example',vertical:'food-beverage',subvertical:'quick service / QSR',businessModel:'Quick service restaurant',audience:'local customers',offer:'burgers',primaryConversion:'online order'},
  references:[
   {url:'https://reference-one.example',evidenceStatus:'observed',artifactPath:'evidence/one.png',observedMechanic:'A product-led reveal shows the actual menu item.',transferablePrinciple:'Keep the product as the focal point.',originalAdaptation:'Use original photography and the new brand layout.'},
   {url:'https://reference-two.example',evidenceStatus:'observed',artifactPath:'evidence/two.png',observedMechanic:'A direct order control stays visible.',transferablePrinciple:'Keep the conversion path obvious.',originalAdaptation:'Use the restaurant actual order journey.'}
  ]
 });
 assert.ok(result.readiness.gaps.some(gap=>gap.includes('two distinct artifact-backed visual references')));
});

test('live 3D is selected for a real spatial product interaction with verified geometry and budget',()=>{
 const r=recommendVisualMedium({storyType:'assemble and inspect product layers',interactionType:'drag rotate inspect product model',signatureMoment:'Visitors separate and rotate the true product layers to inspect construction.',visitorTask:'Understand the product before purchase.',availableAssets:['verified 3d asset'],performanceBudgetAvailable:true,fallback:'A labelled exploded SVG and equivalent DOM description.'});
 assert.equal(r.selected,'live-3d');assert.equal(r.requiresThreeJs,true);assert.equal(r.readiness.ready,true);
});
test('editorial ordering on constrained mobile avoids mandatory live WebGL',()=>{
 const r=recommendVisualMedium({storyType:'editorial menu and brand story',interactionType:'browse menu order book read',signatureMoment:'The signature dish leads into immediate menu discovery.',visitorTask:'Find a dish and order quickly.',deviceProfile:'constrained',availableAssets:['photography'],fallback:'Complete semantic HTML menu and product imagery.'});
 assert.equal(r.selected,'photography');assert.equal(r.requiresThreeJs,false);assert.equal(r.requiresGpu,false);
});
test('manual medium override requires rationale and measurable GPU budget',()=>{
 const r=recommendVisualMedium({proposedMedium:'live-3d',signatureMoment:'Model separates into actual components.',visitorTask:'Inspect model.',availableAssets:['verified 3d asset'],fallback:'Static labelled diagram'});
 assert.ok(!r.readiness.ready);assert.ok(r.readiness.gaps.some(x=>x.includes('override')));assert.ok(r.readiness.gaps.some(x=>x.includes('GPU')));
});
test('generic art direction and repeated layouts are rejected',()=>{
 const r=validateSpecificity({visualThesis:'A modern and clean website that feels premium and professional.',heroComposition:'A big headline with attractive visuals and a call to action.',signatureMoment:'An engaging user experience that makes it pop.',differentiation:'A beautiful and intuitive design that stands apart.',sections:[{id:'1',visitorQuestion:'What?',contentJob:'Explain',layout:'three cards',visualRole:'feature',interaction:'hover'},{id:'2',visitorQuestion:'Why?',contentJob:'Explain',layout:'three cards',visualRole:'feature',interaction:'hover'},{id:'3',visitorQuestion:'How?',contentJob:'Explain',layout:'three cards',visualRole:'feature',interaction:'hover'}]});
 assert.ok(r.readinessGaps.some(x=>x.includes('generic design language')));assert.ok(r.readinessGaps.some(x=>x.includes('repeat')));
});

test('unprofiled subvertical research can validate category-specific needs and permit direction work',()=>{
 const research={
  businessModelDifferentiation:'A vertical CRM models account hierarchies, sales pipelines and team permissions rather than a generic productivity dashboard.',
  decisionCriteria:['Pipeline customisation and role permissions','Import quality and integrations'],
  customerProof:['Verified CRM feature coverage','Security and data migration documentation'],
  uniqueJourney:'A buyer compares sales workflows, tests pipeline configuration, imports data and checks team permissions before enabling a workspace.',
  conversionDifference:'The conversion is a qualified trial or sales demo with workspace setup rather than a generic account signup.',
  mobileJourney:'Mobile users scan accounts and activity and use quick communication actions; complex edits need touch-safe controls.',
  antiPatterns:['Decorative dashboard mockups without actual CRM workflows','Hidden seat limits and ambiguous permission behavior'],
  competitorPatterns:[
   {url:'https://crm-one.example',evidenceStatus:'observed',artifactPath:'research/crm-one.webp',sha256:'a'.repeat(64),observedMechanic:'Role-based pipeline selector.',visitorNeed:'Compare workflow permissions.',transferablePattern:'Make pipeline scope inspectable.',originalAdaptation:'Use the product actual permission model.'},
   {url:'https://crm-two.example',evidenceStatus:'observed',artifactPath:'research/crm-two.webp',sha256:'b'.repeat(64),observedMechanic:'Account activity timeline.',visitorNeed:'Understand account history.',transferablePattern:'Show a chronological activity view.',originalAdaptation:'Use real account events.'}
  ]
 };
 assert.deepEqual(validateSubverticalResearch(research),[]);
 assert.ok(validateSubverticalResearch({}).length>=7);
});
test('design brain marks an unprofiled but researched subvertical as research-validated',()=>{
 const result=buildDesignBrainPlan({
  business:{name:'Northstar CRM',vertical:'saas-software',subvertical:'Vertical CRM',businessModel:'B2B subscription software',audience:'sales operations teams',offer:'account and pipeline management',primaryConversion:'qualified trial'},
  subverticalResearch:{
   businessModelDifferentiation:'A vertical CRM models account hierarchies, pipelines and permissions rather than a generic productivity dashboard.',
   decisionCriteria:['Pipeline customisation','Import quality'],customerProof:['Feature evidence','Security documentation'],
   uniqueJourney:'A buyer compares workflows, tests pipeline configuration and imports data before workspace activation.',
   conversionDifference:'Conversion is a qualified trial or sales demo with workspace setup rather than a generic signup.',
   mobileJourney:'Mobile users scan accounts and activity and need fast follow-up actions.',
   antiPatterns:['Decorative screens without real workflows','Hidden plan limits'],
   competitorPatterns:[
    {url:'https://crm-one.example',evidenceStatus:'observed',artifactPath:'research/crm-one.webp',sha256:'a'.repeat(64),observedMechanic:'Role-based selector.',visitorNeed:'Inspect permissions.',transferablePattern:'Expose roles.',originalAdaptation:'Use actual product roles.'},
    {url:'https://crm-two.example',evidenceStatus:'observed',artifactPath:'research/crm-two.webp',sha256:'b'.repeat(64),observedMechanic:'Activity timeline.',visitorNeed:'Review history.',transferablePattern:'Chronological information.',originalAdaptation:'Use actual account events.'}
   ]
  }
 });
 assert.equal(result.subverticalResearch.required,true);
 assert.equal(result.subverticalResearch.validated,true);
 assert.equal(result.playbook.specializationStatus,'research-validated');
 assert.ok(!result.readiness.gaps.some(gap=>gap.startsWith('Subvertical research:')));
});

test('design brain compiles a complete evidenced restaurant design plan',()=>{
 const r=buildDesignBrainPlan({
  business:{name:'Noirgrid Demo',vertical:'food-beverage',subvertical:'quick service / QSR',businessModel:'quick service',audience:'urban burger customers',offer:'smash burgers',primaryConversion:'order'},
  experience:{primaryArchetype:'reveal-transformation',primaryVisitorTask:'inspect signature burger and order',visitorJobs:['inspect product','browse menu'],conversionPath:['hero','menu','cart','checkout']},
  direction:{concept:'The Night Shift: a layered product story for a charcoal-grill burger brand.',visualThesis:'A studio-lit exploded burger becomes a tactile product diagram before collapsing into the ready-to-order signature meal.',heroComposition:'A 60/40 split with the burger in the right focal third, condensed wordmark on the left and a visible order rail.',signatureMoment:'The stack separates into bun, sauce, patty and garnish on drag, linked to accurate menu ingredients.',differentiation:'The brand identity turns its actual signature burger construction into navigation between product story and menu.',sectionNarrative:'Product reveal, menu selection, sourcing proof, location and order.',exclusions:'No generic orb, fake grill sparks or hidden menu.',designTokens:{displayFont:'Archivo Black',bodyFont:'Inter',paletteRoles:'Ink, bone, ember, stainless steel',grid:'12-column asymmetric',spacing:'8px base and 24/48/96 rhythm',surfaceLanguage:'matte steel and charcoal paper',imageTreatment:'hard side-light food macro'},sections:[{id:'hero',visitorQuestion:'What is special?',contentJob:'Make the burger tangible.',layout:'asymmetric product stage',visualRole:'signature product',interaction:'drag ingredient layers'},{id:'menu',visitorQuestion:'What can I order?',contentJob:'Help choose quickly.',layout:'compact editorial menu rail',visualRole:'menu discovery',interaction:'filter and add to cart'},{id:'visit',visitorQuestion:'Where can I get it?',contentJob:'Resolve local logistics.',layout:'map and hours split',visualRole:'local logistics',interaction:'directions and pickup'}]},
  references:[{url:'https://noirgrid-burger.vercel.app',evidenceStatus:'observed',artifactPath:'research/noirgrid.webp',sha256:'c'.repeat(64),observedMechanic:'Layered burger reveal.',transferablePrinciple:'Make the product the primary visual.',originalAdaptation:'Use the new brand model and menu data.'},{url:'https://www.motionsites.ai/design/bakery-tour',evidenceStatus:'observed',artifactPath:'research/bakery.webp',sha256:'d'.repeat(64),observedMechanic:'Spatial frame sequence.',transferablePrinciple:'Specify initial/intermediate/final states.',originalAdaptation:'Apply a different story and asset pipeline.'}],
  taste:{liked:['product-led hero'],disliked:['generic card grid'],rationale:['Memorable product but fast order flow.']},
  medium:{storyType:'product layer assembly',interactionType:'drag rotate inspect product model',signatureMoment:'Separate the burger into accurate ingredients.',visitorTask:'Understand the signature burger.',availableAssets:['verified 3d asset'],proposedMedium:'live-3d',mediumRationale:'The signature interaction depends on direct manipulation of the real layered product model.',performanceBudgetAvailable:true,fallback:'Labelled static exploded view with every ingredient and order action in the DOM.'},
  assets:[{kind:'3d-model',source:'owner-approved model',rights:'documented',purpose:'signature scene',fallback:'labelled exploded SVG'}],
  motion:{signatureSequence:'Drag separates layers; scroll settles the product and reveals the menu.',reducedMotion:'Static labelled exploded view with full menu access.'},
  responsive:{desktop:'Full model stage beside headline.',tablet:'Reduce model size and labels.',mobile:'Static poster and tap-expand ingredient list.',touchAlternative:'Tap ingredient rows and preserve native scroll.'}
 });
 assert.equal(r.status,'ready-for-direction-validation',JSON.stringify(r.readiness));assert.equal(r.contract.authority,'vexolith-design-brain');
});
test('unknown verticals stay research-led rather than silently borrowing a template',()=>{
 const r=buildDesignBrainPlan({business:{vertical:'unlisted-niche'}});
 assert.equal(r.status,'draft-blocked');assert.equal(r.playbook.playbookStatus,'research-required');
});
