'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');

function crc32(buffer) {
 let crc=0xffffffff;
 for(const byte of buffer){
  crc^=byte;
  for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
 }
 return (crc^0xffffffff)>>>0;
}
function pngChunk(type,data) {
 const typeBytes=Buffer.from(type,'ascii');
 const length=Buffer.alloc(4);length.writeUInt32BE(data.length,0);
 const crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(Buffer.concat([typeBytes,data])),0);
 return Buffer.concat([length,typeBytes,data,crc]);
}
function createPng(width,height) {
 const ihdr=Buffer.alloc(13);
 ihdr.writeUInt32BE(width,0);ihdr.writeUInt32BE(height,4);
 ihdr[8]=8;ihdr[9]=6;ihdr[10]=0;ihdr[11]=0;ihdr[12]=0;
 const stride=1+width*4;
 const pixels=Buffer.alloc(stride*height,255);
 for(let y=0;y<height;y++)pixels[y*stride]=0;
 const signature=Buffer.from([137,80,78,71,13,10,26,10]);
 return Buffer.concat([
  signature,
  pngChunk('IHDR',ihdr),
  pngChunk('IDAT',require('node:zlib').deflateSync(pixels)),
  pngChunk('IEND',Buffer.alloc(0))
 ]);
}
function viewportSize(viewport) {
 if(viewport==='desktop'||viewport==='reduced-motion')return {width:1440,height:900};
 if(viewport==='tablet')return {width:768,height:1024};
 return {width:390,height:844};
}

const {DIMENSIONS,REQUIRED_VIEWPORTS,evaluateVisualQuality}=require('../visual-critic');

function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'vexolith-critic-'));
 const screenshots=REQUIRED_VIEWPORTS.map(viewport=>{
  const relative='evidence/'+viewport+'.png';const absolute=path.join(root,relative);
  fs.mkdirSync(path.dirname(absolute),{recursive:true});
  const size=viewportSize(viewport);
  const bytes=createPng(size.width,size.height);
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


test('visual critic rejects screenshots above the bounded evidence size',()=>{
 const f=fixture();
 const item=f.review.screenshots[0];
 const absolute=path.join(f.root,item.path);
 fs.writeFileSync(absolute,Buffer.alloc(50*1024*1024+1));
 item.sha256=crypto.createHash('sha256').update(fs.readFileSync(absolute)).digest('hex');
 const result=evaluateVisualQuality(f.review,{projectRoot:f.root});
 assert.equal(result.valid,false);
 assert.ok(result.errors.some(error=>error.includes('between 1 byte and 50 MiB')));
});

test('visual critic rejects a tiny PNG even when its hash is correct',()=>{
 const f=fixture();
 const tiny=createPng(1,1);
 for(const item of f.review.screenshots){
  fs.writeFileSync(path.join(f.root,item.path),tiny);
  item.sha256=crypto.createHash('sha256').update(tiny).digest('hex');
 }
 const result=evaluateVisualQuality(f.review,{projectRoot:f.root});
 assert.equal(result.valid,false);
 assert.ok(result.errors.some(x=>x.includes('do not match the required desktop viewport profile')));
});

test('visual critic rejects a PNG with a corrupted chunk CRC even when its hash is correct',()=>{
 const f=fixture();
 const invalid=createPng(1440,900);
 invalid[invalid.length-1]^=0xff;
 for(const item of f.review.screenshots){
  fs.writeFileSync(path.join(f.root,item.path),invalid);
  item.sha256=crypto.createHash('sha256').update(invalid).digest('hex');
 }
 const result=evaluateVisualQuality(f.review,{projectRoot:f.root});
 assert.equal(result.valid,false);
 assert.ok(result.errors.some(x=>x.includes('genuine PNG')));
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
