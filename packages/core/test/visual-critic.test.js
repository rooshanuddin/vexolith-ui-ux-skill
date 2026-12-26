'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const {DIMENSIONS,REQUIRED_VIEWPORTS,evaluateVisualQuality}=require('../visual-critic');

function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'vexolith-critic-'));
 const screenshots=REQUIRED_VIEWPORTS.map(viewport=>{
  const relative='evidence/'+viewport+'.png';const absolute=path.join(root,relative);
  fs.mkdirSync(path.dirname(absolute),{recursive:true});
  const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXc8AAAAASUVORK5CYII=','base64');
  fs.writeFileSync(absolute,bytes);
  return {viewport,path:relative,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
 });
 const evidencePaths=screenshots.map(item=>item.path);
 const dimensions=Object.fromEntries(DIMENSIONS.map(d=>[d.id,{
  score:5,rationale:'The captured viewport demonstrates a deliberate, business-specific treatment and clear hierarchy.',
  evidencePaths:[evidencePaths[0]]
 }]));
 return {root,review:{
  projectId:'critic-test',version:1,selectedDirectionId:'approved-direction',implementationAgentId:'builder-agent',reviewerId:'independent-reviewer',
  approvedDirectionSha256:'a'.repeat(64),screenshots,dimensions,defects:[]
 }};
}
test('visual critic accepts a complete high-quality review with hash-verified viewport evidence',()=>{
 const f=fixture();const result=evaluateVisualQuality(f.review,{projectRoot:f.root});
 assert.equal(result.valid,true,JSON.stringify(result));assert.equal(result.status,'pass');assert.equal(result.overallScore,100);
});
test('visual critic requires one genuine image per viewport and rejects hash tampering',()=>{
 const f=fixture();f.review.screenshots=f.review.screenshots.filter(item=>item.viewport!=='mobile');
 let result=evaluateVisualQuality(f.review,{projectRoot:f.root});
 assert.equal(result.valid,false);assert.ok(result.errors.some(x=>x.includes('mobile viewport')));
 const g=fixture();g.review.screenshots[0].sha256='b'.repeat(64);
 result=evaluateVisualQuality(g.review,{projectRoot:g.root});
 assert.equal(result.valid,false);assert.ok(result.errors.some(x=>x.includes('SHA-256')));
});
test('visual critic rejects self-review and requires repair directives for weak dimensions',()=>{
 const f=fixture();f.review.reviewerId=f.review.implementationAgentId;
 f.review.dimensions.originality={score:2.5,rationale:'The screenshots show the same familiar card layout without a distinctive business concept.',evidencePaths:['evidence/desktop.png'],repairDirective:'Replace the generic repeated cards with an original product-led visual thesis and clear section variation.',acceptanceCriterion:'A blinded reviewer can identify the unique business concept from the desktop and mobile captures.'};
 const result=evaluateVisualQuality(f.review,{projectRoot:f.root});
 assert.equal(result.valid,false);assert.ok(result.errors.some(x=>x.includes('independent')));
 assert.ok(result.errors.some(x=>x.includes('repairDirective'))===false);
});
test('visual critic returns prioritised repair work for high-severity and below-threshold findings',()=>{
 const f=fixture();f.review.dimensions.composition={score:3,rationale:'The hero focal point competes with the primary conversion action and collapses on mobile.',evidencePaths:['evidence/desktop.png'],repairDirective:'Rebalance the hero focal hierarchy and preserve a clear primary action at every breakpoint.',acceptanceCriterion:'The first viewport has one dominant visual focal point and one unambiguous primary action.'};
 f.review.defects=[{id:'mobile-cta-hidden',severity:'high',dimension:'conversionUX',viewport:'mobile',location:'Hero bottom-right',problem:'Primary order action is obscured by the floating media panel.',repair:'Move the primary action into the semantic mobile header and keep the media panel below it.',acceptanceCriterion:'A 390px viewport displays the primary action without scrolling or overlay collision.',evidencePath:'evidence/mobile.png'}];
 const result=evaluateVisualQuality(f.review,{projectRoot:f.root});
 assert.equal(result.status,'repair_required');assert.ok(result.repairPlan.length>=2);
 assert.equal(result.repairPlan[0].id,'mobile-cta-hidden');
});
