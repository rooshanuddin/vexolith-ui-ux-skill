'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {recommendPalettes,recommendMotion,listVisualCatalog}=require('../visual-system');
const visualCatalog=require('../../../knowledge/design-system/visual-catalog.json');
test('palette ranking is contextual and returns role tokens with contrast evidence',()=>{const r=recommendPalettes({vertical:'restaurant',product:'neighbourhood restaurant website',audience:'local diners',mood:['warm','welcoming'],scheme:'light'});assert.equal(r.recommendations.length,3);assert.ok(r.recommendations.some(x=>['sunset-hospitality','botanical-studio'].includes(x.id)));assert.ok(r.recommendations[0].tokens['color.canvas']);assert.ok(r.recommendations[0].contrast.checks.length>=5);});
test('palette scheme and owner brand colors are respected; invalid colors are rejected',()=>{const r=recommendPalettes({vertical:'developer-tool',scheme:'dark',brandColors:{primary:'#123456'}});assert.ok(r.recommendations.every(x=>x.scheme==='dark'));assert.equal(r.recommendations[0].colors.primary,'#123456');assert.throws(()=>recommendPalettes({brandColors:{primary:'cyan'}}),/valid #RGB or #RRGGBB/);});
test('motion shortlist filters by context, trigger, intensity and implementation',()=>{const r=recommendMotion({context:['button','cta','conversion'],triggers:['hover','focus'],framework:'css',intensity:'subtle'});assert.ok(r.recommendations.some(x=>['fill-sweep','button-lift'].includes(x.id)));assert.ok(r.recommendations.every(x=>x.implementation.includes('css')&&x.reducedMotion));});
test('scroll storytelling recommends native-scroll patterns with static alternatives',()=>{const r=recommendMotion({context:['storytelling','product-demo'],triggers:['scroll'],framework:'auto',intensity:'expressive',reducedMotion:'static'});assert.ok(r.recommendations.some(x=>['scroll-scrub','sticky-story'].includes(x.id)));assert.ok(r.recommendations.every(x=>x.reducedMotion==='static'));});
test('catalog covers all core motion families and a substantial palette set',()=>{const c=listVisualCatalog();for(const f of ['entrance','exit','attention','ambient','scroll','typography','hover','page','loading','timing'])assert.ok(c.motionFamilies.includes(f));assert.ok(c.paletteCount>=10);assert.ok(c.motionPatternCount>=80);assert.equal(c.easingFunctions.length,9);});

test('palette output preserves semantic brand roles and emits CSS variables',()=>{const r=recommendPalettes({vertical:'saas',scheme:'dark',brandColors:{canvas:'#101010',text:'#FDFDFD',primary:'#2468A0'}});const p=r.recommendations[0];assert.equal(p.colors.canvas,'#101010');assert.equal(p.colors.text,'#FDFDFD');assert.equal(p.colors.primary,'#2468A0');assert.ok(p.cssVariables.includes('--color-canvas: #101010;'));});

test('motion recommendations obey mandatory Three.js policy and use current Motion package identifiers',()=>{
 const guidance=recommendMotion({framework:'motion'}).implementationGuidance;
 assert.match(guidance.threeD,/Every new visual website or product experience must include/);
 assert.doesNotMatch(guidance.threeD,/only when spatial explanation is materially better/);
 assert.ok(guidance.react.includes('motion/react'));
 assert.doesNotMatch(guidance.react,/Framer Motion|React Spring/);
 assert.ok(visualCatalog.motion.every(pattern=>!pattern.implementation.includes('framer-motion')&&!pattern.implementation.includes('react-spring')));
});
