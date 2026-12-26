'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {BUSINESS_VISUAL_DNA_SCHEMA_VERSION,createBusinessVisualDNA,resolveBusinessTaxonomy,validateBusinessVisualDNA,ProjectStore}=require('../index');

async function writeEvidenceFiles(root,dna){
  const paths=new Set();
  for(const source of dna.researchSet.sources){
    for(const file of source.artifactPaths||[])paths.add(file);
    for(const observation of source.observations||[])for(const file of observation.artifactPaths||[])paths.add(file);
  }
  for(const asset of dna.assetPlan.assets||[])if(asset.localPath)paths.add(asset.localPath);
  for(const relative of paths){
    const destination=path.join(root,...relative.split('/'));
    await fs.mkdir(path.dirname(destination),{recursive:true});
    await fs.writeFile(destination,'evidence fixture','utf8');
  }
}
function readyDna(){
  const d=createBusinessVisualDNA({status:'ready',projectId:'northstar-cafe'});
  d.visualMedium={
    id:'live-3d',rationale:'Direct spatial inspection makes the pastry layers understandable before reservation.',
    businessPurpose:'Explain the signature pastry construction.',signatureMoment:'The pastry layers separate into an inspectable ingredient stack.',
    fallback:'Static labelled cutaway with the same ingredient information.',mobileAdaptation:'Replace orbit controls with tap-to-inspect ingredient rows.',
    performanceBudget:{startupMs:1200,gpuMemoryMB:96,maxDpr:1.5,drawCalls:80,assetWeightMB:2.5}
  };
  Object.assign(d.businessContext,{
    name:'Northstar Cafe',vertical:'food-beverage',subvertical:'bakery',businessModel:'local cafe',
    market:'Karachi, Pakistan',audience:'local coffee and dessert customers',positioning:'craft-led neighborhood cafe',
    offer:'coffee, pastries and table reservations',primaryConversion:'reserve',
    verifiedFacts:[{fact:'Weekend opening hours are published.',sourceUrls:['https://northstar.example/hours']}],
    assumptions:[{statement:'Customers value pre-order pickup.',confidence:'low'}]
  });
  const source=(url,role,interaction)=>{
    const artifactPath='research/'+new URL(url).hostname+'.png';
    return {
      url,role,accessStatus:'reachable',evidenceConfidence:'high',capturedAt:'2026-12-24T12:00:00.000Z',viewport:{width:1440,height:900,device:'desktop'},
      artifactPaths:[artifactPath],testedInteractions:interaction?[interaction]:[],
      observations:[{statement:'A concrete visible behavior was inspected.',classification:'observed',artifactPaths:[artifactPath]}]
    };
  };
  d.researchSet.sources=[
    source('https://northstar.example','business'),
    source('https://competitor-one.example','competitor'),
    source('https://competitor-two.example','competitor'),
    source('https://visual-one.example','visual-example','scroll'),
    source('https://visual-two.example','visual-example','drag'),
    source('https://threejs.org/docs/','technical')
  ];
  d.researchSet.methodology='Desktop and mobile evidence capture; observations separated from inference.';
  d.competitiveMap.competitors=[
    {name:'Competitor One',url:'https://competitor-one.example'},
    {name:'Competitor Two',url:'https://competitor-two.example'}
  ];
  d.competitiveMap.competitorPatterns=['Menu and reservation are visible'];
  d.competitiveMap.categorySameness=['Generic food photography hero'];
  d.competitiveMap.gaps=['No signature preparation story'];
  d.competitiveMap.opportunity='Show the signature pastry while keeping menu and reservation accessible.';
  Object.assign(d.experienceModel,{
    primaryArchetype:'reveal-transformation',supportingArchetypes:['book-reserve'],
    visitorJobs:['Understand the pastry','Reserve a table'],
    journey:[{step:'discover',question:'What is special?',action:'Inspect the signature pastry'}],
    conversionPath:['hero story','menu','reserve']
  });
  Object.assign(d.visualThesis,{
    concept:'An editorial portrait of the pastry craft.',emotionalRegister:'welcoming and tactile',
    visualMetaphor:'Layered dough opening into the finished pastry.',signatureMoment:'Ingredient-to-pastry reveal.',
    differentiation:'Feature the real signature item and cafe setting.'
  });
  for(const [key,value] of Object.entries({
    typography:'Display serif with legible sans body.',typeScale:'Fluid 16–72px scale.',
    paletteRoles:'Espresso ink, warm paper, pastry gold.',composition:'Editorial asymmetric layout.',
    grid:'12-column desktop grid.',surfaces:'Warm matte surfaces.',depth:'Shallow physical depth.',
    materials:'Procedural dough and ceramic.',lighting:'Soft warm key and fill.',
    imageTreatment:'Natural food photography.',artDirection:'Craft-led and brand-specific.'
  }))d.visualLanguage[key]=value;
  d.contentModel.sections=[{id:'signature',visitorQuestion:'What should I try?',message:'Meet the house pastry.',evidence:['approved menu'],mediaRequirement:'Real pastry photography.',action:'View menu'}];
  d.assetPlan.assets=[{kind:'photograph',description:'Signature pastry',source:'Owner-supplied file',owner:'Client',license:'Written permission',localPath:'assets/pastry.jpg',optimization:'AVIF variants',fallback:'Optimized JPEG'}];
  Object.assign(d.threeDScene,{
    purpose:'Explain pastry layers.',frameworkAdapter:'three.js',renderer:'three.js',
    sceneGraph:'Pastry root with dough, filling and finished states.',
    geometryMaterialStrategy:'Procedural pastry and ceramic materials.',cameraPath:'Slow push-in and shallow orbit.',
    lights:'Soft key, fill and environment.',interactionModel:'Scroll story with optional drag inspection.',
    assetPolicy:'Procedural geometry and licensed photography only.',
    renderBudget:{startupMs:1200,gpuMemoryMB:96,maxDpr:1.5,drawCalls:80,assetWeightMB:2.5},
    fallback:'Static labelled cutaway image and full DOM copy.'
  });
  Object.assign(d.motionScore,{
    triggers:['scroll','drag'],
    states:{initial:'Whole pastry',intermediate:'Ingredient layers separate',final:'Finished pastry and reservation CTA'},
    timingEasingStagger:'Measured 900ms ease-out.',scrollMapping:'Native scroll progress; no hijack.',
    interruption:'Pause while offscreen.',reducedMotion:'Use static labelled cutaway.'
  });
  Object.assign(d.responsiveContract,{
    desktop:'Large scene beside editorial content.',tablet:'Reduce camera range and materials.',
    mobile:'Static poster and concise stack.',touchAlternative:'Tap to inspect layers; keep native scrolling.'
  });
  Object.assign(d.domContract,{
    essentialContentInDom:true,controlsInDom:true,formsInDom:true,ctasInDom:true,
    canvasBoundary:'Canvas explains the product; all essential content and actions stay semantic DOM.'
  });
  Object.assign(d.qualityBudgets,{startupMs:1200,gpuMemoryMB:96,maxDpr:1.5,drawCalls:80,assetWeightMB:2.5,mainThreadMs:40});
  Object.assign(d.rightsAndRisk,{
    softwareLicenses:['Three.js MIT'],assetRights:['Owner-supplied photography licensed in writing.'],
    consent:['Written release for identifiable staff/guest images.'],
    privacy:['Reservation data is handled by the approved booking provider.'],claimsToVerify:[]
  });
  d.acceptanceCriteria=[
    'The signature item is accurately represented and owner-approved.',
    'Menu and reservation remain available without WebGL.',
    'Desktop, tablet and mobile pass visual review.',
    'Reduced-motion and offscreen pause behavior are verified.',
    'Fallback and performance budgets pass on a constrained device.'
  ];
  return d;
}

test('creates a complete-shape Business Visual DNA draft',()=>{
  const dna=createBusinessVisualDNA({projectId:'northstar-cafe',businessContext:{name:'Northstar Cafe',vertical:'food-beverage'}});
  assert.equal(dna.schemaVersion,BUSINESS_VISUAL_DNA_SCHEMA_VERSION);
  assert.equal(dna.status,'draft');
  assert.deepEqual(dna.researchSet.sources,[]);
  assert.equal(validateBusinessVisualDNA(dna).valid,true);
  assert.equal(validateBusinessVisualDNA(dna).ready,false);
});

test('resolves canonical and legacy vertical labels without forcing unknown subverticals into a template',()=>{
  assert.deepEqual(resolveBusinessTaxonomy({vertical:'restaurant',subvertical:'bakery'}),{status:'matched',vertical:'food-beverage',subvertical:'bakery / patisserie',matched:true,reason:null});
  const custom=resolveBusinessTaxonomy({vertical:'food-beverage',subvertical:'fermentation lab'});
  assert.equal(custom.status,'needs-research');
  assert.equal(custom.vertical,'food-beverage');
  assert.equal(custom.subvertical,null);
  assert.equal(custom.matched,false);
  assert.equal(resolveBusinessTaxonomy({vertical:'cryptocurrency',subvertical:'exchange'}).status,'unresolved');
  assert.equal(resolveBusinessTaxonomy({vertical:'custom',subvertical:'community project'}).status,'custom');
});

test('an unlisted subvertical remains valid for exploration but blocks ready status',()=>{
  const dna=readyDna();
  dna.status='draft';
  dna.businessContext.subvertical='fermentation lab';
  const result=validateBusinessVisualDNA(dna);
  assert.equal(result.valid,true);
  assert.equal(result.ready,false);
  dna.status='ready';
  assert.equal(validateBusinessVisualDNA(dna).valid,false);
  assert.ok(result.warnings.some(x=>x.includes('not a registered match')));
  assert.ok(result.readinessGaps.some(x=>x.includes('unlisted subvertical')));
});
test('rejects unsupported verticals, unknown archetypes and unsafe evidence paths',()=>{
  const dna=createBusinessVisualDNA();
  dna.businessContext.vertical='cryptocurrency';
  dna.experienceModel.primaryArchetype='immersive-whatever';
  dna.researchSet.sources.push({
    url:'https://example.com',role:'visual-example',accessStatus:'reachable',evidenceConfidence:'high',
    artifactPaths:['../../outside.png'],testedInteractions:[],observations:[]
  });
  const result=validateBusinessVisualDNA(dna);
  assert.equal(result.valid,false);
  assert.ok(result.errors.some(x=>x.includes('not a supported business vertical')));
  assert.ok(result.errors.some(x=>x.includes('registered archetype')));
  assert.ok(result.errors.some(x=>x.includes('unsafe project-relative path')));
});

test('enforces the one-primary/two-supporting archetype rule and a real Three.js renderer',()=>{
  const tooMany=createBusinessVisualDNA();
  tooMany.experienceModel.primaryArchetype='reveal-transformation';
  tooMany.experienceModel.supportingArchetypes=['book-reserve','discover-map','portfolio-proof'];
  tooMany.threeDScene.renderer='CSS gradients only';
  tooMany.threeDScene.frameworkAdapter='vanilla CSS';
  const result=validateBusinessVisualDNA(tooMany);
  assert.ok(result.errors.some(x=>x.includes('at most two archetypes')));
  assert.ok(result.errors.some(x=>x.includes('renderer must identify Three.js')));
  assert.ok(result.errors.some(x=>x.includes('frameworkAdapter must identify Three.js')));
});

test('rejects Windows drive-prefixed evidence paths',()=>{
  const dna=createBusinessVisualDNA();
  dna.researchSet.sources.push({
    url:'https://example.com',role:'business',accessStatus:'reachable',evidenceConfidence:'high',
    artifactPaths:['C:/Users/Public/evidence.png'],testedInteractions:[],observations:[]
  });
  const result=validateBusinessVisualDNA(dna);
  assert.ok(result.errors.some(x=>x.includes('unsafe project-relative path')));
});

test('observed reference mechanics require evidence artifacts',()=>{
  const dna=createBusinessVisualDNA();
  dna.researchSet.sources.push({
    url:'https://example.com/ref',role:'visual-example',accessStatus:'reachable',evidenceConfidence:'high',
    artifactPaths:[],testedInteractions:[],
    observations:[{statement:'Object moves on scroll.',classification:'observed',artifactPaths:[]}]
  });
  const result=validateBusinessVisualDNA(dna);
  assert.equal(result.valid,false);
  assert.ok(result.errors.some(x=>x.includes('observed evidence requires artifactPaths')));
});

test('documented competitor unavailability is a valid alternative to two direct competitors',async()=>{
  const dna=readyDna();
  dna.competitiveMap.competitors=[];
  dna.competitiveMap.competitorsUnavailableReason='No verifiable direct competitors were found in this narrow local niche during the documented research window.';
  dna.researchSet.sources=dna.researchSet.sources.filter(source=>source.role!=='competitor');
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'vexolith-no-competitors-'));
  try{
    await writeEvidenceFiles(root,dna);
    const result=validateBusinessVisualDNA(dna,{projectRoot:root});
    assert.deepEqual(result.errors,[],JSON.stringify({readinessGaps:result.readinessGaps,warnings:result.warnings},null,2));
    assert.deepEqual(result.readinessGaps,[],JSON.stringify(result.readinessGaps,null,2));
    assert.equal(result.ready,true);
    assert.ok(result.warnings.some(warning=>warning.includes('Direct competitor evidence is unavailable')));
  }finally{
    await fs.rm(root,{recursive:true,force:true});
  }
});
test('ready status requires artifact-backed official business and competitor evidence',()=>{
  const noBusiness=readyDna();
  noBusiness.researchSet.sources=noBusiness.researchSet.sources.filter(source=>source.role!=='business');
  const businessResult=validateBusinessVisualDNA(noBusiness);
  assert.equal(businessResult.ready,false);
  assert.ok(businessResult.readinessGaps.some(gap=>gap.includes('official business source')));

  const noCompetitors=readyDna();
  noCompetitors.researchSet.sources=noCompetitors.researchSet.sources.filter(source=>source.role!=='competitor');
  const competitorResult=validateBusinessVisualDNA(noCompetitors);
  assert.equal(competitorResult.ready,false);
  assert.ok(competitorResult.readinessGaps.some(gap=>gap.includes('artifact-backed observations for at least two distinct direct competitor domains')));

  const unsupportedFact=readyDna();
  unsupportedFact.businessContext.verifiedFacts[0].sourceUrls=['https://unrelated.example/fact'];
  const factResult=validateBusinessVisualDNA(unsupportedFact);
  assert.equal(factResult.valid,false);
  assert.ok(factResult.errors.some(error=>error.includes('must match a reachable business source')));
});

test('ready status requires capture date and viewport metadata for visible research sources',()=>{
  const dna=readyDna();
  delete dna.researchSet.sources.find(source=>source.role==='visual-example').viewport;
  const result=validateBusinessVisualDNA(dna);
  assert.equal(result.ready,false);
  assert.ok(result.readinessGaps.some(gap=>gap.includes('.viewport with width and height')));
});
test('ready status requires an evidence-backed technical reference',()=>{
  const dna=readyDna();
  const technical=dna.researchSet.sources.find(source=>source.role==='technical');
  technical.observations=[];
  const result=validateBusinessVisualDNA(dna);
  assert.equal(result.ready,false);
  assert.ok(result.readinessGaps.some(gap=>gap.includes('first-party technical source with artifact-backed observations')));
});
test('ready status is blocked until research and production contracts are complete',()=>{
  const result=validateBusinessVisualDNA(createBusinessVisualDNA({status:'ready'}));
  assert.equal(result.valid,false);
  assert.equal(result.ready,false);
  assert.ok(result.errors.some(x=>x.includes('status cannot be ready')));
  assert.ok(result.readinessGaps.some(x=>x.includes('competitors')));
  assert.ok(result.readinessGaps.some(x=>x.includes('visual exemplars')));
  assert.ok(result.readinessGaps.some(x=>x.toLowerCase().includes('selected visual medium')));
});

test('ready status accepts a complete evidence-backed business and design contract',async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'vexolith-business-dna-ready-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const dna=readyDna();
  await writeEvidenceFiles(root,dna);
  const result=validateBusinessVisualDNA(dna,{projectRoot:root});
  assert.deepEqual(result.errors,[]);
  assert.deepEqual(result.readinessGaps,[]);
  assert.equal(result.ready,true);
});

test('ready status is blocked when evidence paths are merely listed but files are missing',()=>{
  const result=validateBusinessVisualDNA(readyDna(),{projectRoot:process.cwd()});
  assert.equal(result.valid,false);
  assert.equal(result.ready,false);
  assert.ok(result.readinessGaps.some(gap=>gap.includes('does not exist on disk')));
});

test('ready status refuses evidence files reached through a symlink',async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'vexolith-business-dna-evidence-link-'));
  const outside=await fs.mkdtemp(path.join(os.tmpdir(),'vexolith-business-dna-evidence-outside-'));
  t.after(async()=>{await fs.rm(root,{recursive:true,force:true});await fs.rm(outside,{recursive:true,force:true});});
  const dna=readyDna();
  await writeEvidenceFiles(root,dna);
  const businessSource=dna.researchSet.sources.find(source=>source.role==='business');
  assert.ok(businessSource && businessSource.artifactPaths.length>0,'Business source fixture must provide an evidence artifact.');
  const target=path.join(root,...businessSource.artifactPaths[0].split('/'));
  const external=path.join(outside,'evidence.png');
  await fs.writeFile(external,'outside evidence','utf8');
  await fs.rm(target);
  try{await fs.symlink(external,target,process.platform==='win32'?'file':undefined);}catch(error){if(['EPERM','EACCES','ENOTSUP'].includes(error.code)){t.skip('File symlinks are unavailable in this environment');return;}throw error;}
  const result=validateBusinessVisualDNA(dna,{projectRoot:root});
  assert.equal(result.ready,false);
  assert.ok(result.errors.some(error=>error.includes('symbolic link')));
});
test('ProjectStore persists the DNA artifact and exposes it to a new store instance',async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'vexolith-business-dna-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const store=new ProjectStore(root);
  await store.create({name:'Northstar Cafe',vertical:'food-beverage',objective:'Drive reservations'});
  const dna=createBusinessVisualDNA({projectId:'northstar-cafe',businessContext:{vertical:'food-beverage'}});
  await store.saveBusinessVisualDNA('northstar-cafe',dna);
  const artifact=path.join(root,'docs','vexolith','northstar-cafe','business-visual-dna.json');
  assert.equal(JSON.parse(await fs.readFile(artifact,'utf8')).projectId,'northstar-cafe');
  const reloaded=await new ProjectStore(root).getBusinessVisualDNA('northstar-cafe');
  assert.equal(reloaded.projectId,'northstar-cafe');
  assert.equal(reloaded.businessContext.vertical,'food-beverage');
  const project=await store.get('northstar-cafe');
  assert.equal(project.artifacts.businessVisualDNA,'docs/vexolith/northstar-cafe/business-visual-dna.json');
});

test('ProjectStore refuses symlinked artifact directories that escape the project root',async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'vexolith-business-dna-symlink-dir-'));
  const outside=await fs.mkdtemp(path.join(os.tmpdir(),'vexolith-business-dna-outside-'));
  t.after(async()=>{await fs.rm(root,{recursive:true,force:true});await fs.rm(outside,{recursive:true,force:true});});
  const store=new ProjectStore(root);
  await store.create({name:'Northstar Cafe',vertical:'food-beverage',objective:'Drive reservations'});
  try { await fs.symlink(outside,path.join(root,'docs'),process.platform==='win32'?'junction':'dir'); }
  catch(error) { if(['EPERM','EACCES','ENOTSUP'].includes(error.code)){t.skip('Directory symlinks are unavailable in this environment');return;} throw error; }
  await assert.rejects(store.saveBusinessVisualDNA('northstar-cafe',createBusinessVisualDNA({projectId:'northstar-cafe'})),/symlink|outside the project root/);
  assert.deepEqual(await fs.readdir(outside),[],'No artifact data may be written through the symlink');
});

test('ProjectStore refuses a symlinked DNA artifact file when reading',async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'vexolith-business-dna-symlink-file-'));
  const outside=await fs.mkdtemp(path.join(os.tmpdir(),'vexolith-business-dna-file-outside-'));
  t.after(async()=>{await fs.rm(root,{recursive:true,force:true});await fs.rm(outside,{recursive:true,force:true});});
  const store=new ProjectStore(root);
  await store.create({name:'Northstar Cafe',vertical:'food-beverage',objective:'Drive reservations'});
  await store.saveBusinessVisualDNA('northstar-cafe',createBusinessVisualDNA({projectId:'northstar-cafe'}));
  const artifact=path.join(root,'docs','vexolith','northstar-cafe','business-visual-dna.json');
  const outsideFile=path.join(outside,'outside.json');
  await fs.copyFile(artifact,outsideFile);
  await fs.rm(artifact);
  try { await fs.symlink(outsideFile,artifact,process.platform==='win32'?'file':undefined); }
  catch(error) { if(['EPERM','EACCES','ENOTSUP'].includes(error.code)){t.skip('File symlinks are unavailable in this environment');return;} throw error; }
  await assert.rejects(store.getBusinessVisualDNA('northstar-cafe'),/symlink or directory/);
});
test('ProjectStore refuses a DNA artifact belonging to a different project',async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'vexolith-business-dna-owner-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const store=new ProjectStore(root);
  await store.create({name:'Northstar Cafe',vertical:'food-beverage',objective:'Drive reservations'});
  await assert.rejects(
    store.saveBusinessVisualDNA('northstar-cafe',createBusinessVisualDNA({projectId:'another-project'})),
    /does not match project/
  );
});


test('legacy draft Business Visual DNA remains structurally valid without a visual-medium decision',()=>{
  const draft=createBusinessVisualDNA();
  const result=validateBusinessVisualDNA(draft);
  assert.equal(result.valid,true);
  assert.equal(draft.visualMedium,null);
});

test('ready Business Visual DNA cannot omit its selected visual medium',()=>{
  const draft=readyDna();
  draft.visualMedium=null;
  const result=validateBusinessVisualDNA(draft,{projectRoot:undefined});
  assert.equal(result.valid,false);
  assert.ok(result.errors.some(error=>error.includes('status cannot be ready')));
});

test('non-3D Business Visual DNA records a medium and permits an empty Three.js scene',()=>{
  const draft=createBusinessVisualDNA();
  draft.visualMedium={
    id:'photography',
    rationale:'Real imagery communicates the signature dish and preserves low-end mobile performance.',
    businessPurpose:'Show food accurately and help guests choose a menu item.',
    signatureMoment:'A signature burger portrait transitions into the live menu.',
    fallback:'Optimised responsive still photography.',
    mobileAdaptation:'Single-column menu with direct order actions.'
  };
  const result=validateBusinessVisualDNA(draft);
  assert.equal(result.valid,true,JSON.stringify(result));
  assert.ok(!result.readinessGaps.some(gap=>gap.includes('threeDScene')));
});


test('ready non-live-3D Business Visual DNA must explicitly close the Three.js scene gate',async t=>{
  const draft=readyDna();
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'vexolith-ready-photography-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  await writeEvidenceFiles(root,draft);
  draft.visualMedium={
    id:'photography',
    rationale:'Real product photography explains the pastry with less runtime cost and better mobile fidelity.',
    businessPurpose:'Show the authentic pastry appearance before the menu and reservation flow.',
    signatureMoment:'The real pastry portrait leads into the live menu.',
    fallback:'Optimised responsive still photography with descriptive alt text.',
    mobileAdaptation:'Single-column image and menu layout with direct reservation action.'
  };
  draft.threeDScene={status:'not_applicable',notApplicableReason:'A live spatial model does not help visitors inspect or choose a real pastry more accurately than authentic photography.'};
  const result=validateBusinessVisualDNA(draft,{projectRoot:root});
  assert.equal(result.ready,true,JSON.stringify(result));
  assert.deepEqual(result.readinessGaps,[]);
  draft.threeDScene={};
  const missingReason=validateBusinessVisualDNA(draft,{projectRoot:root});
  assert.equal(missingReason.ready,false);
  assert.ok(missingReason.readinessGaps.some(gap=>gap.includes('threeDScene.status not_applicable')));
  draft.threeDScene={status:'not_applicable'};
  const noReason=validateBusinessVisualDNA(draft,{projectRoot:root});
  assert.equal(noReason.ready,false);
  assert.ok(noReason.readinessGaps.some(gap=>gap.includes('reason why live Three.js does not improve')));
});
