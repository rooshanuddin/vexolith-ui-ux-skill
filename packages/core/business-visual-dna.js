'use strict';

const fs=require('node:fs');
const path=require('node:path');

const matrix=require('../../knowledge/business-visual-dna/vertical-matrix.json');
const archetypes=require('../../knowledge/business-visual-dna/experience-archetypes.json');
const BUSINESS_VISUAL_DNA_SCHEMA_VERSION=1;
const DNA_STATUSES=Object.freeze(['draft','research','ready','approved']);
const SOURCE_ROLES=Object.freeze(['business','competitor','visual-example','technical']);
const ACCESS_STATUSES=Object.freeze(['reachable','gated','robots-blocked','incomplete','unavailable','not-captured']);
const EVIDENCE_CLASSIFICATIONS=Object.freeze(['observed','inferred','unknown','owner-confirmation-required']);
const EVIDENCE_CONFIDENCE=Object.freeze(['high','medium','low','unverified']);
const VERTICAL_IDS=new Set([...matrix.verticals.map(x=>x.id),'agency','freelancer','saas','paas','developer-tool','fashion','restaurant','real-estate','custom']);
const ARCHETYPE_IDS=new Set(archetypes.archetypes.map(x=>x.id));
const isObject=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const isText=x=>typeof x==='string'&&x.trim().length>0;
const validDate=x=>x===null||x===undefined||(isText(x)&&Number.isFinite(Date.parse(x)));
const httpUrl=x=>{if(!isText(x))return false;try{const u=new URL(x);return u.protocol==='http:'||u.protocol==='https:';}catch{return false;}};
const hostOf=x=>{try{return new URL(x).hostname.toLowerCase().replace(/^www\./,'');}catch{return null;}};
const safePath=x=>isText(x)&&!x.startsWith('/')&&!/^[a-z]:/i.test(x)&&!x.includes('\\')&&x.split('/').every(p=>p&&p!=='.'&&p!=='..');
const clone=x=>JSON.parse(JSON.stringify(x));
function verifyProjectArtifact(projectRoot,relativePath,label,err,gap){
  if(!safePath(relativePath)){err(label+' must be a safe project-relative file path');return;}
  let rootReal;
  try{rootReal=fs.realpathSync(projectRoot);}catch(error){gap('Project root cannot be resolved to verify evidence files: '+error.message);return;}
  let current=rootReal;
  const segments=relativePath.split('/');
  for(let index=0;index<segments.length;index+=1){
    current=path.join(current,segments[index]);
    let stat;
    try{stat=fs.lstatSync(current);}catch(error){
      if(error.code==='ENOENT'){gap(label+' does not exist on disk: '+relativePath);return;}
      err(label+' could not be inspected: '+relativePath+' ('+error.message+')');return;
    }
    if(stat.isSymbolicLink()){err(label+' must not resolve through a symbolic link: '+relativePath);return;}
    const leaf=index===segments.length-1;
    if(!leaf&&!stat.isDirectory()){err(label+' contains a non-directory path component: '+relativePath);return;}
    if(leaf&&!stat.isFile()){err(label+' must resolve to a regular file: '+relativePath);return;}
  }
  const real=fs.realpathSync(current);
  const relative=path.relative(rootReal,real);
  if(!relative||relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative))err(label+' resolves outside the project root: '+relativePath);
}
const LEGACY_VERTICAL_ALIASES=Object.freeze({agency:'agency-professional-services',freelancer:'agency-professional-services',saas:'saas-software',paas:'developer-tools','developer-tool':'developer-tools',fashion:'fashion-luxury',restaurant:'food-beverage'});
const SUBVERTICAL_ALIASES=Object.freeze({bakery:'bakery / patisserie',patisserie:'bakery / patisserie','quick service restaurant':'quick service / QSR',qsr:'quick service / QSR','d2c food':'D2C packaged food / beverage','d2c packaged food':'D2C packaged food / beverage',api:'API platform',devops:'cloud / DevOps','ev charging':'EV charging'});
const normalizeTaxonomyLabel=value=>String(value||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
function resolveBusinessTaxonomy(input={}){
  const requestedVertical=normalizeTaxonomyLabel(input.vertical);
  const aliasKey=requestedVertical.replace(/ /g,'-');
  const canonicalVertical=LEGACY_VERTICAL_ALIASES[aliasKey]||aliasKey;
  const vertical=matrix.verticals.find(item=>item.id===canonicalVertical);
  if(!vertical)return {status:canonicalVertical==='custom'?'custom':'unresolved',vertical:canonicalVertical||null,subvertical:null,matched:false,reason:'Vertical is not in the research registry; keep it custom or add an evidence-backed profile.'};
  const requestedSub=normalizeTaxonomyLabel(SUBVERTICAL_ALIASES[normalizeTaxonomyLabel(input.subvertical)]||input.subvertical);
  const match=vertical.subverticals.find(item=>normalizeTaxonomyLabel(item)===requestedSub);
  return {status:match?'matched':'needs-research',vertical:vertical.id,subvertical:match||null,matched:!!match,reason:match?null:'Subvertical is not an exact registry match; research the business model and record a justified custom subvertical.'};
}

function merge(defaults,supplied){
  const out=clone(defaults);
  if(!isObject(supplied))return out;
  for(const [key,value] of Object.entries(supplied)){
    out[key]=isObject(value)&&isObject(out[key])?merge(out[key],value):clone(value);
  }
  return out;
}

function createBusinessVisualDNA(input={},options={}){
  if(!isObject(input))throw new TypeError('business visual DNA input must be an object');
  const now=(options.now||(()=>new Date().toISOString()))();
  return merge({
    schemaVersion:BUSINESS_VISUAL_DNA_SCHEMA_VERSION,projectId:null,status:'draft',createdAt:now,updatedAt:now,
    businessContext:{name:null,vertical:null,subvertical:null,businessModel:null,market:null,audience:null,positioning:null,offer:null,primaryConversion:null,secondaryConversions:[],verifiedFacts:[],assumptions:[],unresolvedQuestions:[]},
    researchSet:{sources:[],methodology:null},
    competitiveMap:{competitors:[],competitorsUnavailableReason:null,competitorPatterns:[],categorySameness:[],gaps:[],opportunity:null},
    experienceModel:{primaryArchetype:null,supportingArchetypes:[],visitorJobs:[],journey:[],conversionPath:[]},
    visualThesis:{concept:null,emotionalRegister:null,visualMetaphor:null,signatureMoment:null,differentiation:null},
    visualLanguage:{typography:null,typeScale:null,paletteRoles:null,composition:null,grid:null,surfaces:null,depth:null,materials:null,lighting:null,imageTreatment:null,artDirection:null},
    contentModel:{sections:[]},assetPlan:{assets:[]},
    visualMedium:null,
    threeDScene:{purpose:null,frameworkAdapter:null,renderer:null,sceneGraph:null,geometryMaterialStrategy:null,cameraPath:null,lights:null,interactionModel:null,assetPolicy:null,renderBudget:{startupMs:null,gpuMemoryMB:null,maxDpr:null,drawCalls:null,assetWeightMB:null},fallback:null},
    motionScore:{triggers:[],states:{initial:null,intermediate:null,final:null},timingEasingStagger:null,scrollMapping:null,interruption:null,reducedMotion:null},
    responsiveContract:{desktop:null,tablet:null,mobile:null,touchAlternative:null},
    domContract:{essentialContentInDom:false,controlsInDom:false,formsInDom:false,ctasInDom:false,canvasBoundary:null},
    qualityBudgets:{startupMs:null,gpuMemoryMB:null,maxDpr:null,drawCalls:null,assetWeightMB:null,mainThreadMs:null},
    rightsAndRisk:{softwareLicenses:[],assetRights:[],consent:[],privacy:[],claimsToVerify:[]},
    acceptanceCriteria:[]
  },input);
}

function validateBusinessVisualDNA(doc,options={}){
  const errors=[],warnings=[],readinessGaps=[];
  const err=x=>errors.push(x),gap=x=>readinessGaps.push(x);
  const obj=(x,n)=>{if(!isObject(x)){err(n+' must be an object');return false;}return true;};
  const arr=(x,n)=>{if(!Array.isArray(x)){err(n+' must be an array');return false;}return true;};
  const req=(x,n)=>{if(!isText(x))gap(n+' is missing');};
  if(!obj(doc,'business visual DNA'))return {valid:false,ready:false,errors,warnings,readinessGaps:['A document object is required.']};
  if(doc.schemaVersion!==1)err('schemaVersion must be 1');
  if(!DNA_STATUSES.includes(doc.status))err('status must be one of: '+DNA_STATUSES.join(', '));
  if(doc.projectId!==null&&doc.projectId!==undefined&&(typeof doc.projectId!=='string'||!/^[a-z0-9][a-z0-9-]{0,62}$/.test(doc.projectId)))err('projectId must be a safe lowercase project slug or null');
  if(!isText(doc.createdAt)||!Number.isFinite(Date.parse(doc.createdAt))||!isText(doc.updatedAt)||!Number.isFinite(Date.parse(doc.updatedAt)))err('createdAt and updatedAt must be valid timestamps');

  const b=doc.businessContext;
  if(obj(b,'businessContext')){
    for(const k of ['secondaryConversions','verifiedFacts','assumptions','unresolvedQuestions'])arr(b[k],'businessContext.'+k);
    if(b.vertical!=null&&!VERTICAL_IDS.has(b.vertical))err('businessContext.vertical is not a supported business vertical');
    if(isText(b.vertical)&&isText(b.subvertical)){
      const taxonomy=resolveBusinessTaxonomy({vertical:b.vertical,subvertical:b.subvertical});
      if(taxonomy.status==='needs-research'){
        warnings.push('businessContext.subvertical is not a registered match for '+taxonomy.vertical+'; verify the niche and document why it is a custom subvertical.');
        gap('Confirm the unlisted subvertical against business evidence or add an evidence-backed registry entry.');
      }
    }
    for(const [i,f] of (Array.isArray(b.verifiedFacts)?b.verifiedFacts:[]).entries())if(!isObject(f)||!isText(f.fact)||!Array.isArray(f.sourceUrls)||!f.sourceUrls.length||!f.sourceUrls.every(httpUrl))err('businessContext.verifiedFacts['+i+'] requires a fact and HTTP(S) sourceUrls');
    for(const [i,a] of (Array.isArray(b.assumptions)?b.assumptions:[]).entries())if(!isObject(a)||!isText(a.statement))err('businessContext.assumptions['+i+'] requires a statement');
    for(const [i,q] of (Array.isArray(b.unresolvedQuestions)?b.unresolvedQuestions:[]).entries())if(!isText(q))err('businessContext.unresolvedQuestions['+i+'] must be a non-empty string');
    for(const k of ['name','vertical','subvertical','businessModel','market','audience','positioning','offer','primaryConversion'])req(b[k],'businessContext.'+k);
  }

  const research=doc.researchSet;
  if(obj(research,'researchSet')){
    if(arr(research.sources,'researchSet.sources')){
      for(const [i,s] of research.sources.entries()){
        const label='researchSet.sources['+i+']';
        if(!obj(s,label))continue;
        if(!httpUrl(s.url))err(label+'.url must be an HTTP(S) URL');
        if(!SOURCE_ROLES.includes(s.role))err(label+'.role is invalid');
        if(!ACCESS_STATUSES.includes(s.accessStatus))err(label+'.accessStatus is invalid');
        if(!EVIDENCE_CONFIDENCE.includes(s.evidenceConfidence))err(label+'.evidenceConfidence is invalid');
        if(!validDate(s.capturedAt))err(label+'.capturedAt must be a valid timestamp or null');
        if(['business','competitor','visual-example'].includes(s.role)&&s.accessStatus==='reachable'){
          if(!isText(s.capturedAt))gap(label+'.capturedAt is required for reachable visual evidence.');
          if(!isObject(s.viewport))gap(label+'.viewport with width and height is required for reachable visual evidence.');
          else {
            for(const dimension of ['width','height'])if(!Number.isFinite(s.viewport[dimension])||s.viewport[dimension]<=0)err(label+'.viewport.'+dimension+' must be a positive number');
            if(s.viewport.device!=null&&!['desktop','tablet','mobile','other'].includes(s.viewport.device))err(label+'.viewport.device must be desktop, tablet, mobile or other');
          }
        }
        if(!arr(s.artifactPaths,label+'.artifactPaths')){}else if(!s.artifactPaths.every(safePath))err(label+'.artifactPaths contains an unsafe project-relative path');
        arr(s.testedInteractions,label+'.testedInteractions');
        if(arr(s.observations,label+'.observations'))for(const [j,o] of s.observations.entries()){
          if(!isObject(o)||!isText(o.statement)||!EVIDENCE_CLASSIFICATIONS.includes(o.classification))err(label+'.observations['+j+'] requires a statement and valid classification');
          else if(o.classification==='observed'&&(!Array.isArray(o.artifactPaths)||!o.artifactPaths.length||!o.artifactPaths.every(safePath)))err(label+'.observations['+j+'] observed evidence requires artifactPaths');
        }
      }
    }
  }

  const sources=research&&Array.isArray(research.sources)?research.sources:[];
  const evidencePathOwners=new Map();
  for(const source of sources){
    if(!source||!['business','competitor','visual-example'].includes(source.role))continue;
    const owner=hostOf(source.finalUrl||source.url);
    if(!owner)continue;
    const paths=new Set([
      ...(Array.isArray(source.artifactPaths)?source.artifactPaths:[]),
      ...(Array.isArray(source.observations)?source.observations.flatMap(observation=>Array.isArray(observation&&observation.artifactPaths)?observation.artifactPaths:[]):[])]);
    for(const relativePath of paths){
      const prior=evidencePathOwners.get(relativePath);
      if(prior&&prior!==owner)err('Research evidence path '+relativePath+' is reused across distinct source domains '+prior+' and '+owner+'. Capture independent artifacts for each source.');
      else evidencePathOwners.set(relativePath,owner);
    }
  }

  const businessSources=sources.filter(s=>s&&s.role==='business'&&s.accessStatus==='reachable'&&Array.isArray(s.artifactPaths)&&s.artifactPaths.length>0&&Array.isArray(s.observations)&&s.observations.some(o=>o&&o.classification==='observed'&&Array.isArray(o.artifactPaths)&&o.artifactPaths.length>0));
  if(businessSources.length<1)gap('Capture at least one reachable official business source with artifact-backed observations.');
  if(b&&Array.isArray(b.verifiedFacts)){
    for(const [i,f] of b.verifiedFacts.entries()){
      if(!isObject(f)||!Array.isArray(f.sourceUrls))continue;
      const hasBusinessSource=f.sourceUrls.some(url=>businessSources.some(source=>hostOf(source.url)===hostOf(url)||hostOf(source.finalUrl)===hostOf(url)));
      if(!hasBusinessSource)err('businessContext.verifiedFacts['+i+'] sourceUrls must match a reachable business source captured in researchSet.');
    }
  }
  const c=doc.competitiveMap;
  if(obj(c,'competitiveMap')){
    for(const k of ['competitors','competitorPatterns','categorySameness','gaps'])arr(c[k],'competitiveMap.'+k);
    for(const [i,item] of (Array.isArray(c.competitors)?c.competitors:[]).entries())if(!isObject(item)||!isText(item.name)||!httpUrl(item.url))err('competitiveMap.competitors['+i+'] requires name and HTTP(S) url');
    if((c.competitors||[]).length<2&&!isText(c.competitorsUnavailableReason))gap('Review at least two direct competitors or record why none are available.');
    if(Array.isArray(c.competitorPatterns)&&!c.competitorPatterns.length)gap('Record the observed competitor patterns and category table stakes.');
    if(Array.isArray(c.categorySameness)&&!c.categorySameness.length)gap('Record the category sameness that the design should avoid.');
    if(Array.isArray(c.gaps)&&!c.gaps.length)gap('Record competitor or category experience gaps.');
    const declaredCompetitorHosts=(Array.isArray(c.competitors)?c.competitors:[]).map(item=>hostOf(item&&item.url)).filter(Boolean);
    if(new Set(declaredCompetitorHosts).size!==declaredCompetitorHosts.length)err('competitiveMap.competitors must represent distinct source domains; the same domain cannot count as two competitors.');
    const mappedCompetitorHosts=new Set();
    for(const item of Array.isArray(c.competitors)?c.competitors:[]){
      if(!isObject(item))continue;
      const host=hostOf(item.url);
      const hasEvidence=host&&sources.some(source=>source&&source.role==='competitor'&&source.accessStatus==='reachable'&&
        hostOf(source.finalUrl||source.url)===host&&Array.isArray(source.artifactPaths)&&source.artifactPaths.length>0&&
        Array.isArray(source.observations)&&source.observations.some(observation=>observation&&observation.classification==='observed'&&Array.isArray(observation.artifactPaths)&&observation.artifactPaths.length>0));
      if(hasEvidence)mappedCompetitorHosts.add(host);
    }
    if(mappedCompetitorHosts.size<2&&!isText(c.competitorsUnavailableReason))gap('Capture artifact-backed observations for at least two distinct direct competitor domains and map them to competitiveMap.competitors.');
    else if(mappedCompetitorHosts.size<2)warnings.push('Direct competitor evidence is unavailable by documented reason; do not present the competitor gap analysis as comprehensive.');    req(c.opportunity,'competitiveMap.opportunity');
  }

  const e=doc.experienceModel;
  if(obj(e,'experienceModel')){
    if(e.primaryArchetype!=null&&!ARCHETYPE_IDS.has(e.primaryArchetype))err('experienceModel.primaryArchetype is not a registered archetype');
    if(!Array.isArray(e.supportingArchetypes)||e.supportingArchetypes.some(x=>!ARCHETYPE_IDS.has(x)))err('experienceModel.supportingArchetypes must contain registered archetype IDs');
    else {
      if(e.supportingArchetypes.length>2)err('experienceModel.supportingArchetypes may contain at most two archetypes');
      if(new Set(e.supportingArchetypes).size!==e.supportingArchetypes.length)err('experienceModel.supportingArchetypes must be unique');
      if(e.primaryArchetype&&e.supportingArchetypes.includes(e.primaryArchetype))err('experienceModel.primaryArchetype must not be repeated as a supporting archetype');
    }
    for(const k of ['visitorJobs','journey','conversionPath'])arr(e[k],'experienceModel.'+k);
    req(e.primaryArchetype,'experienceModel.primaryArchetype');
    if(!Array.isArray(e.visitorJobs)||!e.visitorJobs.length)gap('Document at least one visitor job.');
    if(!Array.isArray(e.conversionPath)||!e.conversionPath.length)gap('Document the primary conversion path.');
  }

  const v=doc.visualThesis;
  if(obj(v,'visualThesis'))for(const k of ['concept','emotionalRegister','visualMetaphor','signatureMoment','differentiation'])req(v[k],'visualThesis.'+k);
  const language=doc.visualLanguage;
  if(obj(language,'visualLanguage'))for(const k of ['typography','typeScale','paletteRoles','composition','grid','surfaces','depth','materials','lighting','imageTreatment','artDirection'])req(language[k],'visualLanguage.'+k);

  const content=doc.contentModel;
  if(obj(content,'contentModel')&&arr(content.sections,'contentModel.sections')){
    if(!content.sections.length)gap('Define content sections and their visitor questions, messages, evidence, media and actions.');
    for(const [i,s] of content.sections.entries())if(!isObject(s)||!isText(s.id)||!isText(s.visitorQuestion)||!isText(s.message)||!Array.isArray(s.evidence)||!isText(s.mediaRequirement)||!isText(s.action))err('contentModel.sections['+i+'] requires id, visitorQuestion, message, evidence[], mediaRequirement and action');
  }

  const assets=doc.assetPlan;
  if(obj(assets,'assetPlan')&&arr(assets.assets,'assetPlan.assets')){
    for(const [i,a] of assets.assets.entries()){
      if(!isObject(a)||!isText(a.kind)||!isText(a.description)||!isText(a.source)||!isText(a.owner)||!isText(a.license)||!isText(a.optimization)||!isText(a.fallback))err('assetPlan.assets['+i+'] requires kind, description, source, owner, license, optimization and fallback');
      if(a&&a.localPath!=null&&!safePath(a.localPath))err('assetPlan.assets['+i+'].localPath must be a safe project-relative path or null');
    }
    if(!assets.assets.length)gap('Create an asset plan with sources, ownership, licensing, optimization and fallback.');
  }

  const medium=doc.visualMedium;
  const mediumId=isObject(medium)?String(medium.id||''):'';
  const threeDSelected=mediumId==='live-3d';
  if((doc.status==='ready'||doc.status==='approved')&&!isText(mediumId))gap('Ready/approved Business Visual DNA must record the selected visual medium and its rationale.');
  if(medium!==undefined&&medium!==null){
    if(!obj(medium,'visualMedium')){}
    else{
      if(!isText(medium.id)||!['live-3d','pre-rendered-3d','webgl-shader','video','photography','svg-canvas','dom-css'].includes(medium.id))err('visualMedium.id must be a registered visual medium');
      for(const k of ['rationale','businessPurpose','signatureMoment','fallback','mobileAdaptation'])req(medium[k],'visualMedium.'+k);
      if(['live-3d','webgl-shader'].includes(medium.id)&&!isObject(medium.performanceBudget))gap('GPU-dependent visualMedium requires a measurable performanceBudget.');
    }
  }
  const scene=doc.threeDScene;
  if((doc.status==='ready'||doc.status==='approved')&&isText(mediumId)&&!threeDSelected&&(!isObject(scene)||scene.status!=='not_applicable'))gap('Ready/approved non-live-3D DNA must mark threeDScene.status not_applicable and record why a live Three.js scene does not improve the visitor task.');
  if(obj(scene,'threeDScene')){
    const budget=scene.renderBudget;
    const sceneConfigured=scene.status==='not_applicable'||['purpose','frameworkAdapter','renderer','sceneGraph','geometryMaterialStrategy','cameraPath','lights','interactionModel','assetPolicy','fallback'].some(k=>isText(scene[k]))||(isObject(budget)&&Object.values(budget).some(v=>v!==null&&v!==undefined));
    if(scene.status==='not_applicable'){
      if(threeDSelected)err('threeDScene cannot be not_applicable when visualMedium selects live-3d.');
      if(!medium||!isText(medium.id)||!isText(scene.notApplicableReason))gap('A non-Three.js medium requires visualMedium and a reason why live Three.js does not improve the visitor task.');
    }else if(sceneConfigured||threeDSelected){
      for(const k of ['purpose','frameworkAdapter','renderer','sceneGraph','geometryMaterialStrategy','cameraPath','lights','interactionModel','assetPolicy','fallback'])req(scene[k],'threeDScene.'+k);
      if(isText(scene.renderer)&&!/(three(?:\.js)?|@react-three\/fiber|react-three-fiber|threlte)/i.test(scene.renderer))err('threeDScene.renderer must identify Three.js or a supported Three.js adapter');
      if(isText(scene.frameworkAdapter)&&!/(three(?:\.js)?|@react-three\/fiber|react-three-fiber|threlte)/i.test(scene.frameworkAdapter))err('threeDScene.frameworkAdapter must identify Three.js or a supported framework adapter');
      if(!obj(scene.renderBudget,'threeDScene.renderBudget')){}else for(const k of ['startupMs','gpuMemoryMB','maxDpr','drawCalls','assetWeightMB']){
        const value=scene.renderBudget[k];
        if(value===null||value===undefined)gap('threeDScene.renderBudget.'+k+' is missing');
        else if(typeof value!=='number'||!Number.isFinite(value)||value<=0)err('threeDScene.renderBudget.'+k+' must be a positive number');
      }
    }
  }

  const motion=doc.motionScore;
  if(obj(motion,'motionScore')){
    arr(motion.triggers,'motionScore.triggers');
    if(Array.isArray(motion.triggers)&&!motion.triggers.length)gap('Document at least one motion trigger.');
    if(obj(motion.states,'motionScore.states'))for(const k of ['initial','intermediate','final'])req(motion.states[k],'motionScore.states.'+k);
    for(const k of ['timingEasingStagger','scrollMapping','interruption','reducedMotion'])req(motion[k],'motionScore.'+k);
  }
  const responsive=doc.responsiveContract;
  if(obj(responsive,'responsiveContract'))for(const k of ['desktop','tablet','mobile','touchAlternative'])req(responsive[k],'responsiveContract.'+k);
  const dom=doc.domContract;
  if(obj(dom,'domContract')){
    for(const k of ['essentialContentInDom','controlsInDom','formsInDom','ctasInDom']){
      if(typeof dom[k]!=='boolean')err('domContract.'+k+' must be a boolean');
      else if(!dom[k])gap('domContract.'+k+' must be true; essential UI cannot exist only in canvas.');
    }
    req(dom.canvasBoundary,'domContract.canvasBoundary');
  }
  const budgets=doc.qualityBudgets;
  if(obj(budgets,'qualityBudgets')){
    const selectedMedium=doc.visualMedium&&doc.visualMedium.id;
    const requiredBudgetKeys=['startupMs','assetWeightMB','mainThreadMs'];
    if(!selectedMedium||['live-3d','webgl-shader'].includes(selectedMedium))requiredBudgetKeys.push('gpuMemoryMB','maxDpr','drawCalls');
    for(const k of requiredBudgetKeys){
      const value=budgets[k];
      if(value===null||value===undefined)gap('qualityBudgets.'+k+' is missing');
      else if(typeof value!=='number'||!Number.isFinite(value)||value<=0)err('qualityBudgets.'+k+' must be a positive number');
    }
  }
  const risks=doc.rightsAndRisk;
  if(obj(risks,'rightsAndRisk')){
    for(const k of ['softwareLicenses','assetRights','consent','privacy','claimsToVerify'])arr(risks[k],'rightsAndRisk.'+k);
    if(!Array.isArray(risks.softwareLicenses)||!risks.softwareLicenses.length)gap('Record software/library licenses.');
    if(!Array.isArray(risks.assetRights)||!risks.assetRights.length)gap('Record asset ownership or license status.');
    if(!Array.isArray(risks.privacy)||!risks.privacy.length)gap('Record privacy and data-handling risks.');
  }
  if(!Array.isArray(doc.acceptanceCriteria))err('acceptanceCriteria must be an array');
  else if(doc.acceptanceCriteria.length<5)gap('Define at least five measurable acceptance criteria.');

  const visuals=sources.filter(s=>s&&s.role==='visual-example'&&s.accessStatus==='reachable'&&Array.isArray(s.observations)&&s.observations.some(o=>o&&o.classification==='observed'&&Array.isArray(o.artifactPaths)&&o.artifactPaths.length>0));
  const visualHosts=new Set(visuals.map(source=>hostOf(source.finalUrl||source.url)).filter(Boolean));
  const technical=sources.filter(s=>s&&s.role==='technical'&&s.accessStatus==='reachable'&&Array.isArray(s.artifactPaths)&&s.artifactPaths.length>0&&Array.isArray(s.observations)&&s.observations.some(o=>o&&o.classification==='observed'&&Array.isArray(o.artifactPaths)&&o.artifactPaths.length>0));
  if(visualHosts.size<2)gap('Inspect at least two relevant visual exemplars from distinct source domains and record observed mechanics.');
  if(technical.length<1)gap('Add at least one accessible first-party technical source with artifact-backed observations.');

  if(doc.status==='ready'||doc.status==='approved'){
    if(!isText(options.projectRoot))gap('A projectRoot is required to verify that ready/approved evidence files actually exist on disk.');
    else {
      const evidencePaths=new Set();
      for(const [i,source] of sources.entries()){
        if(!source||!isObject(source))continue;
        for(const value of Array.isArray(source.artifactPaths)?source.artifactPaths:[])evidencePaths.add('researchSet.sources['+i+'].artifactPaths: '+value+'|'+value);
        for(const [j,observation] of (Array.isArray(source.observations)?source.observations:[]).entries()){
          for(const value of Array.isArray(observation&&observation.artifactPaths)?observation.artifactPaths:[])evidencePaths.add('researchSet.sources['+i+'].observations['+j+'].artifactPaths: '+value+'|'+value);
        }
      }
      for(const [i,asset] of (Array.isArray(assets&&assets.assets)?assets.assets:[]).entries()){
        if(asset&&isText(asset.localPath))evidencePaths.add('assetPlan.assets['+i+'].localPath: '+asset.localPath+'|'+asset.localPath);
      }
      for(const item of evidencePaths){
        const split=item.indexOf('|');
        verifyProjectArtifact(options.projectRoot,item.slice(split+1),item.slice(0,split),err,gap);
      }
    }
  }
  const ready=errors.length===0&&readinessGaps.length===0;
  if((doc.status==='ready'||doc.status==='approved')&&!ready)err('status cannot be '+doc.status+' while readiness gaps remain');
  if(doc.status==='draft'&&readinessGaps.length)warnings.push('Draft is structurally valid but not ready for design sign-off.');
  if(doc.status==='research'&&readinessGaps.length)warnings.push('Research is incomplete; keep assumptions separate from verified facts.');
  return {
    valid:errors.length===0,ready,errors,warnings,readinessGaps,
    counts:{
      sources:sources.length,
      competitors:Array.isArray(doc.competitiveMap&&doc.competitiveMap.competitors)?doc.competitiveMap.competitors.length:0,
      visualExemplars:visuals.length,technicalSources:technical.length,
      acceptanceCriteria:Array.isArray(doc.acceptanceCriteria)?doc.acceptanceCriteria.length:0
    }
  };
}

module.exports={BUSINESS_VISUAL_DNA_SCHEMA_VERSION,DNA_STATUSES,createBusinessVisualDNA,resolveBusinessTaxonomy,validateBusinessVisualDNA};
