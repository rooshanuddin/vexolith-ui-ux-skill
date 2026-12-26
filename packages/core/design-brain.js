'use strict';
const matrix=require('../../knowledge/business-visual-dna/vertical-matrix.json');
const archetypes=require('../../knowledge/business-visual-dna/experience-archetypes.json');
const library=require('../../knowledge/design-brain/vertical-playbooks.json');
const {resolveBusinessTaxonomy}=require('./business-visual-dna');
const VISUAL_MEDIA=Object.freeze(['live-3d','pre-rendered-3d','webgl-shader','video','photography','svg-canvas','dom-css']);
const GENERIC=['modern and clean','clean modern design','sleek and modern','visually appealing','engaging user experience','beautiful and intuitive','professional and attractive','make it pop','premium design','stunning design'];
const isObject=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const isText=x=>typeof x==='string'&&x.trim().length>0;
const norm=x=>String(x||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
const host=x=>{try{return new URL(x).hostname.toLowerCase().replace(/^www\./,'');}catch{return null;}};
const clone=x=>JSON.parse(JSON.stringify(x));

function getDesignPlaybook(input={}){
 const taxonomy=resolveBusinessTaxonomy({vertical:input.vertical,subvertical:input.subvertical});
 const vertical=library.playbooks[taxonomy.vertical];
 if(!vertical)return {taxonomy,playbookStatus:'research-required',playbook:null,subverticalProfile:null,researchQuestions:[
  'Define the actual business model, offer, audience and primary conversion.',
  'Inspect at least two competitors and two relevant visual exemplars.',
  'Identify visitor jobs, proof requirements and category-specific anti-patterns.',
  'Do not borrow a neighbouring vertical template without evidence.'
 ]};
 const profile=taxonomy.matched?library.subverticalProfiles[norm(taxonomy.subvertical)]:null;
 const specialized=!!profile;
 return {
  taxonomy,playbookStatus:specialized?'specialized':'parent-playbook',
  specializationStatus:specialized?'specialized-prior':'research-required',
  playbook:clone(vertical),subverticalProfile:profile?clone(profile):null,
  researchQuestions:specialized?[]:[
   'What business-model and visitor-journey differences make "'+(input.subvertical||'this subcategory')+'" distinct from its parent category?',
   'What are its customer decision criteria, pricing/availability facts and proof requirements?',
   'Which 2–3 direct competitors demonstrate subcategory table stakes?',
   'Which 2–4 visual references demonstrate relevant mechanics, and what was directly observed?',
   'Which conversion steps are distinctive on mobile?',
   'Which templates or visual clichés should be avoided for this actual brand?'
  ]
 };
}

function scoreMediums(input={}){
 const story=norm([input.storyType,input.visualStory,input.signatureMoment].filter(Boolean).join(' '));
 const interaction=norm([input.interactionType,input.primaryInteraction,input.visitorTask].filter(Boolean).join(' '));
 const assets=new Set((input.availableAssets||[]).map(norm));
 const constrained=input.deviceProfile==='constrained'||input.performanceProfile==='low-end-mobile';
 const scores=Object.fromEntries(VISUAL_MEDIA.map(id=>[id,{id,score:0,reasons:[],risks:[]}]));
 const add=(id,n,reason)=>{scores[id].score+=n;scores[id].reasons.push(reason);};
 const risk=(id,reason)=>scores[id].risks.push(reason);
 if(/assemble|explode|layer|rotate|inspect|configure|spatial|product model|3d object/.test(interaction+' '+story)){
  add('live-3d',5,'The visitor task benefits from direct spatial inspection or manipulation.');
  add('pre-rendered-3d',3,'A prepared 3D sequence can communicate the transformation with lower runtime cost.');
 }
 if(/scroll story|cinematic sequence|camera journey|reveal sequence|ingredient sequence|process sequence/.test(story+' '+interaction)){
  add('pre-rendered-3d',4,'A fixed visual sequence can deliver the story without real-time manipulation.');
  add('video',3,'A controlled video sequence can be more efficient when the story is temporal.');
 }
 if(/data flow|network|abstract system|ambient field|particle|shader/.test(story+' '+interaction)){
  add('webgl-shader',4,'A shader can express abstract structure without fabricating a physical model.');
  add('svg-canvas',2,'A vector/canvas diagram is lighter when precision matters more than depth.');
 }
 if(/data|diagram|map|relationship|architecture|workflow|chart|timeline/.test(interaction+' '+story)){
  add('svg-canvas',4,'The experience needs precise labelled relationships, diagrams or data states.');
  add('dom-css',2,'A semantic DOM layout can be clearer and more accessible for dense information.');
 }
 if(/ambience|atmosphere|kitchen|craft|performance|real footage|documentary|live action/.test(story)){
  add('video',4,'Real footage movement is part of the evidence or atmosphere being communicated.');
  add('photography',2,'Still photography is resilient when motion is not essential.');
 }
 if(/product|dish|food|fashion|interior|destination|property|portrait|collection/.test(story)){
  add('photography',4,'Real imagery can communicate the product or place more faithfully than fabricated geometry.');
  add('pre-rendered-3d',2,'Prepared renders/frames can add controlled depth without live rendering.');
 }
 if(/editorial|typography|brand story|content|services|explain|read|browse|menu|book|reserve|order|pricing|docs/.test(interaction+' '+story)){
  add('dom-css',4,'The primary task is best served by fast semantic responsive content and controls.');
 }
 if(['3d model','gltf','glb','verified 3d asset'].some(x=>assets.has(x))){
  add('live-3d',4,'A verified 3D asset is available for a meaningful interactive scene.');
  add('pre-rendered-3d',3,'A verified 3D source can also be rendered into prepared frames.');
 }else risk('live-3d','No verified 3D model is declared; procedural geometry needs a specific purpose and approval.');
 if(assets.has('video')||assets.has('verified video'))add('video',3,'Verified video is available.');
 else risk('video','No verified video is declared.');
 if(assets.has('photography')||assets.has('verified photography'))add('photography',3,'Verified photography is available.');
 else risk('photography','No verified photography is declared.');
 if(constrained){
  scores['live-3d'].score-=4;scores['webgl-shader'].score-=2;
  risk('live-3d','Low-end mobile performance is a stated constraint.');
  risk('webgl-shader','GPU effects need a strict budget and tested fallback.');
  add('photography',2,'Constrained devices favour efficient static imagery.');
  add('dom-css',2,'Constrained devices favour semantic DOM and browser-native motion.');
 }
 for(const id of VISUAL_MEDIA)if(id!=='live-3d')risk(id,'Verify this medium explains the signature moment and has a meaningful fallback.');
 return Object.values(scores).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).map(x=>({...x,score:Math.max(0,x.score),reasons:[...new Set(x.reasons)],risks:[...new Set(x.risks)]}));
}

function recommendVisualMedium(input={}){
 const ranking=scoreMediums(input);
 const proposed=isText(input.proposedMedium)?input.proposedMedium:null;
 if(proposed&&!VISUAL_MEDIA.includes(proposed))throw new TypeError('proposedMedium must be one of: '+VISUAL_MEDIA.join(', '));
 const selected=proposed||ranking[0].id;
 const chosen=ranking.find(x=>x.id===selected);
 const gaps=[];
 const rationale=isText(input.mediumRationale)?input.mediumRationale.trim():'';
 if(proposed&&rationale.length<35)gaps.push('A visual-medium override needs at least 35 characters explaining why it serves the visitor task better than the top-ranked alternative.');
 if(!isText(input.signatureMoment))gaps.push('Define the exact business-specific signature moment before locking a visual medium.');
 if(!isText(input.visitorTask))gaps.push('Define the primary visitor task supported by the selected medium.');
 if(!isText(input.fallback))gaps.push('Define a usable non-WebGL/non-motion fallback.');
 const gpu=['live-3d','webgl-shader'].includes(selected);
 if(gpu&&input.performanceBudgetAvailable!==true)gaps.push('Record a measurable GPU/rendering budget before approving a GPU-dependent medium.');
 if(selected==='live-3d'&&!((input.availableAssets||[]).some(x=>/3d model|gltf|glb|verified 3d asset|procedural geometry/i.test(x))))gaps.push('Live 3D requires a verified model or specifically described procedural geometry; do not insert a generic orb or particle field.');
 if(selected==='video'&&!((input.availableAssets||[]).some(x=>/video|verified video/i.test(x))))gaps.push('Video requires verified footage or an explicit original production plan.');
 if(selected==='photography'&&!((input.availableAssets||[]).some(x=>/photo|photography|image|verified imagery/i.test(x))))gaps.push('Photography requires real/licensed imagery or an explicit production plan.');
 if(chosen.score===0&&!rationale)gaps.push('The selected medium has no evidence-supported fit; justify it or choose a better-ranked option.');
 return {
  selected,selectionPolicy:'Choose the medium that explains the product and helps the visitor act. Three.js is a capability, not a universal deliverable.',
  rationale:rationale||chosen.reasons.join(' '),ranking,selectedScore:chosen.score,requiresThreeJs:selected==='live-3d',requiresGpu:gpu,
  requirements:{
   performanceBudget:gpu?'measured startup, GPU memory, DPR, draw calls, asset weight and mobile frame-time':'image/video weight, decoding and main-thread budget',
   reducedMotion:'Static or simplified state preserving the story',
   mobile:'Recomposed touch-first experience; no hover-only or scroll-hijacking behavior',
   semanticDom:'Headlines, menus, prices, navigation, forms and primary actions remain semantic DOM'
  },
  readiness:{ready:gaps.length===0,errors:[],gaps}
 };
}

function validateSpecificity(direction={}){
 const gaps=[];
 for(const [field,min] of [['visualThesis',45],['heroComposition',32],['signatureMoment',32],['differentiation',32]]){
  const value=direction[field];
  if(!isText(value)||value.trim().length<min){gaps.push(field+' must describe a concrete, business-specific decision rather than a mood adjective.');continue;}
  if(GENERIC.some(phrase=>norm(value).includes(norm(phrase))))gaps.push(field+' contains generic design language; describe the composition, object, material, action or story.');
 }
 if(!Array.isArray(direction.sections)||direction.sections.length<3)gaps.push('Provide at least three section decisions with visitor question, content job, composition and interaction.');
 else{
  const layouts=direction.sections.map(x=>norm(x.layout||x.composition||'unspecified'));
  const repeats=layouts.filter((x,i)=>i>0&&x===layouts[i-1]).length;
  if(repeats>=direction.sections.length-1)gaps.push('Section layouts repeat without a narrative reason; vary composition and content format.');
  direction.sections.forEach((section,i)=>['id','visitorQuestion','contentJob','layout','visualRole','interaction'].forEach(key=>{
   if(!isText(section[key]))gaps.push('sections['+i+'].'+key+' must be explicit.');
  }));
 }
 return {valid:true,errors:[],readinessGaps:[...new Set(gaps)]};
}


function validateSubverticalResearch(research = {}) {
 const gaps=[];
 if(!isObject(research))return ['Provide an evidence-backed subverticalResearch record for this category without a specialist profile.'];
 if(!isText(research.businessModelDifferentiation)||research.businessModelDifferentiation.trim().length<30)gaps.push('subverticalResearch.businessModelDifferentiation must explain what makes this business model distinct from the parent vertical.');
 if(!Array.isArray(research.decisionCriteria)||research.decisionCriteria.filter(isText).length<2)gaps.push('subverticalResearch.decisionCriteria must list at least two subcategory-specific customer decision criteria.');
 if(!Array.isArray(research.customerProof)||research.customerProof.filter(isText).length<2)gaps.push('subverticalResearch.customerProof must identify at least two trust/evidence requirements specific to this subcategory.');
 if(!isText(research.uniqueJourney)||research.uniqueJourney.trim().length<30)gaps.push('subverticalResearch.uniqueJourney must describe the subcategory-specific visitor journey.');
 if(!isText(research.conversionDifference)||research.conversionDifference.trim().length<30)gaps.push('subverticalResearch.conversionDifference must explain how the conversion path differs from the parent category.');
 if(!isText(research.mobileJourney)||research.mobileJourney.trim().length<25)gaps.push('subverticalResearch.mobileJourney must describe the mobile/touch decision journey.');
 if(!Array.isArray(research.antiPatterns)||research.antiPatterns.filter(isText).length<2)gaps.push('subverticalResearch.antiPatterns must identify at least two category-specific design mistakes to avoid.');
 const competitors=Array.isArray(research.competitorPatterns)?research.competitorPatterns:[];
 for(const [index,item] of competitors.entries()){
  if(!isObject(item)||item.evidenceStatus!=='observed'||!host(item.url)||!isText(item.artifactPath)||!/^[a-f0-9]{64}$/i.test(item.sha256||'')||!isText(item.observedMechanic)||!isText(item.visitorNeed)||!isText(item.transferablePattern)||!isText(item.originalAdaptation)){
   gaps.push('subverticalResearch.competitorPatterns['+index+'] must be an observed, artifact-backed competitor record with URL, SHA-256, mechanic, visitor need, transferable principle and original adaptation.');
  }
 }
 const observed=competitors.filter(item=>isObject(item)&&item.evidenceStatus==='observed'&&host(item.url)&&isText(item.artifactPath)&&/^[a-f0-9]{64}$/i.test(item.sha256||'')&&isText(item.observedMechanic)&&isText(item.visitorNeed)&&isText(item.transferablePattern)&&isText(item.originalAdaptation));
 const domains=new Set(observed.map(item=>host(item.url)));
 if(domains.size<2&&!isText(research.competitorsUnavailableReason))gaps.push('Record two distinct artifact-backed competitor observations or provide a specific competitorsUnavailableReason.');
 if(isText(research.competitorsUnavailableReason)&&research.competitorsUnavailableReason.trim().length<40)gaps.push('subverticalResearch.competitorsUnavailableReason must explain why competitor evidence is unavailable in at least 40 characters.');
 return [...new Set(gaps)];
}

function buildDesignBrainPlan(input={}){
 if(!isObject(input))throw new TypeError('design brain input must be an object');
 const business=isObject(input.business)?input.business:{};
 const direction=isObject(input.direction)?input.direction:{};
 const experience=isObject(input.experience)?input.experience:{};
 const mediumArgs=isObject(input.medium)?input.medium:{};
 const taxonomy=resolveBusinessTaxonomy({vertical:business.vertical,subvertical:business.subvertical});
 const playbook=getDesignPlaybook({vertical:business.vertical,subvertical:business.subvertical});
 const specificity=validateSpecificity(direction);
 const medium=recommendVisualMedium({...mediumArgs,signatureMoment:direction.signatureMoment||mediumArgs.signatureMoment,visitorTask:experience.primaryVisitorTask||business.primaryConversion||mediumArgs.visitorTask});
 const subverticalResearch=isObject(input.subverticalResearch)?clone(input.subverticalResearch):{};
 const requiresSubverticalResearch=playbook.specializationStatus==='research-required'&&playbook.playbookStatus!=='research-required';
 const subverticalResearchGaps=requiresSubverticalResearch?validateSubverticalResearch(subverticalResearch):[];
 const researchValidated=!requiresSubverticalResearch||subverticalResearchGaps.length===0;
 const resolvedTaxonomy=taxonomy.status==='matched'||(taxonomy.status==='needs-research'&&researchValidated);
 const gaps=[...specificity.readinessGaps,...medium.readiness.gaps,...subverticalResearchGaps];
 for(const field of ['name','businessModel','audience','offer','primaryConversion'])if(!isText(business[field]))gaps.push('business.'+field+' must be confirmed or explicitly labelled as a demo assumption.');
 if(taxonomy.status==='unresolved')gaps.push('Business vertical is unresolved; research the category rather than forcing a neighbouring template.');
 if(taxonomy.status==='needs-research'&&!researchValidated)gaps.push('Subvertical is not an exact taxonomy match; research and preserve its actual wording before approval.');
 if(!isText(experience.primaryArchetype)||!archetypes.archetypes.some(x=>x.id===experience.primaryArchetype))gaps.push('Select a registered experience archetype matched to a visitor job.');
 if(!Array.isArray(experience.visitorJobs)||!experience.visitorJobs.length)gaps.push('List visitor jobs before approving page architecture.');
 if(!Array.isArray(experience.conversionPath)||!experience.conversionPath.length)gaps.push('Specify the complete conversion path.');
 const refs=Array.isArray(input.references)?input.references:[];
 const observedDomains=new Set(refs.filter(x=>x&&x.evidenceStatus==='observed'&&isText(x.artifactPath)&&/^[a-f0-9]{64}$/i.test(x.sha256||'')&&isText(x.observedMechanic)&&isText(x.transferablePrinciple)&&isText(x.originalAdaptation)).map(x=>host(x.url)).filter(Boolean));
 if(observedDomains.size<2)gaps.push('Record two distinct artifact-backed visual references with observed mechanics, transferable principles and original adaptations.');
 if(!isObject(input.taste))gaps.push('Record project-scoped Taste (liked, disliked and rationale), even when lists are empty.');
 else for(const field of ['liked','disliked','rationale'])if(!Array.isArray(input.taste[field]))gaps.push('taste.'+field+' must be an array.');
 const tokens=isObject(direction.designTokens)?direction.designTokens:{};
 for(const field of ['displayFont','bodyFont','paletteRoles','grid','spacing','surfaceLanguage','imageTreatment'])if(!isText(tokens[field]))gaps.push('direction.designTokens.'+field+' must be specified.');
 if(!Array.isArray(input.assets)||!input.assets.length)gaps.push('Create an asset plan with source, owner/rights, purpose, optimized variant and fallback.');
 if(!isObject(input.motion)||!isText(input.motion.signatureSequence)||!isText(input.motion.reducedMotion))gaps.push('Specify one signature motion sequence and its reduced-motion equivalent.');
 if(!isObject(input.responsive))gaps.push('Define explicit responsive composition rules.');
 else for(const field of ['desktop','tablet','mobile','touchAlternative'])if(!isText(input.responsive[field]))gaps.push('responsive.'+field+' must be specified.');
 for(const field of ['concept','sectionNarrative','exclusions'])if(!isText(direction[field]))gaps.push('direction.'+field+' must be specified.');
 const allGaps=[...new Set(gaps)];
 const specializationStatus=playbook.specializationStatus==='specialized-prior'?'specialized-prior':researchValidated?'research-validated':'research-required';
 const ready=allGaps.length===0&&resolvedTaxonomy&&playbook.playbookStatus!=='research-required';
 const contract={
  schemaVersion:1,authority:'vexolith-design-brain',status:ready?'ready-for-direction-validation':'draft-blocked',
  business:clone(business),taxonomy,
  playbook:{verticalId:taxonomy.vertical,specializationStatus,parentRules:playbook.playbook,subverticalRules:playbook.subverticalProfile,subverticalResearch:clone(subverticalResearch)},
  experience:clone(experience),creativeDirection:clone(direction),references:clone(refs),taste:clone(input.taste||{liked:[],disliked:[],rationale:[]}),subverticalResearch,
  visualMedium:medium,assets:clone(input.assets||[]),motion:clone(input.motion||{}),responsive:clone(input.responsive||{}),
  implementationRules:[
   'The implementation agent follows this contract and does not create a parallel art direction.',
   'Keep essential content, navigation, prices, forms and conversion actions in semantic DOM.',
   'Adapt reference principles; do not copy identity, copy, exact layouts or protected assets.',
   'Implement the signature moment only after the primary user journey is clear.',
   'Recompose mobile layouts instead of scaling desktop.',
   'Do not add a dependency or medium unless it serves a named requirement.'
  ],
  acceptance:[
   'The first viewport communicates business, audience, offer, outcome and primary action.',
   'Every section has a visitor question, content job and distinct visual role.',
   'The thesis and signature moment are business-specific and traceable to evidence.',
   'The chosen medium has a justified purpose, budget and tested fallback.',
   'Menu/product/pricing/booking/checkout remain in semantic DOM.',
   'Desktop, tablet, mobile, touch and reduced-motion states are tested.',
   'An independent visual critic reviews browser captures and defects are repaired.'
  ]
 };
 return {ok:true,status:ready?'ready-for-direction-validation':'draft-blocked',taxonomy,playbook:{...playbook,specializationStatus},medium,specificity,subverticalResearch:{required:requiresSubverticalResearch,validated:researchValidated,gaps:subverticalResearchGaps},readiness:{ready,errors:[],gaps:allGaps},contract};
}
function listDesignBrainCatalog(){return {schemaVersion:library.schemaVersion,verticalCount:Object.keys(library.playbooks).length,subverticalProfileCount:Object.keys(library.subverticalProfiles).length,visualMedia:VISUAL_MEDIA,coverage:library.coverage,verticalIds:Object.keys(library.playbooks)};}
module.exports={VISUAL_MEDIA,getDesignPlaybook,scoreMediums,recommendVisualMedium,validateSpecificity,validateSubverticalResearch,buildDesignBrainPlan,listDesignBrainCatalog};
