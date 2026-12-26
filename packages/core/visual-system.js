'use strict';
const catalog = require('../../knowledge/design-system/visual-catalog.json');
const { evaluateContrast, parseHexColor } = require('./design-contracts');
const VALID_SCHEMES = new Set(['light','dark','auto']);
const VALID_INTENSITIES = new Set(['subtle','balanced','expressive']);
function words(value) { return (Array.isArray(value) ? value : [value]).flatMap(v => String(v || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)); }
function scoreTags(candidate, requested) {
  const available = new Set([...(candidate.tags || []), ...(candidate.verticals || []), ...(candidate.moods || [])].map(x => String(x).toLowerCase()));
  return requested.reduce((score, item) => score + (available.has(item) ? 3 : 0), 0);
}
function bestTextOn(background) {
  const black = evaluateContrast('#000000', background).ratio;
  const white = evaluateContrast('#FFFFFF', background).ratio;
  return black >= white ? '#000000' : '#FFFFFF';
}
function safeColor(value, role) {
  try { parseHexColor(value); return value.toUpperCase(); }
  catch { throw new TypeError('brandColors.' + role + ' must be a valid #RGB or #RRGGBB color'); }
}
function paletteResult(palette, brandColors = {}) {
  const colors = { ...palette.colors };
  const allowedBrandRoles = ['canvas','surface','elevated','text','textMuted','primary','secondary','accent','border','success','warning','danger'];
  for (const role of allowedBrandRoles) if (brandColors[role] !== undefined) colors[role] = safeColor(brandColors[role], role);
  const actionText = bestTextOn(colors.primary);
  const pairs = [
    { foreground:'text', background:'canvas', usage:'normalText' },
    { foreground:'text', background:'surface', usage:'normalText' },
    { foreground:'textMuted', background:'canvas', usage:'normalText' },
    { foreground:actionText, background:'primary', usage:'normalText' },
    { foreground:'primary', background:'canvas', usage:'nonText' }
  ].map(pair => ({ ...pair, ...evaluateContrast(colors[pair.foreground] || pair.foreground, colors[pair.background], pair.usage) }));
  const failed = pairs.filter(pair => !pair.passes);
  return {
    id:palette.id,name:palette.name,scheme:palette.scheme,tags:palette.tags,moods:palette.moods,
    rationale:'Designed around ' + (palette.moods || []).join(', ') + ' cues and the content contexts ' + (palette.tags || []).slice(0,5).join(', ') + '. Treat this as a starting direction and verify against the actual brand, imagery and interface states.',
    colors:{ ...colors, actionText },
    cssVariables:Object.entries({ ...colors, actionText }).map(([role,value]) => '--color-' + role.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase()) + ': ' + value + ';').join('\n'),
    tokens:Object.fromEntries(Object.entries(colors).map(([role,value])=>['color.'+role,value]).concat([['color.actionText',actionText]])),
    contrast:{checks:pairs,failures:failed.map(pair=>({foreground:pair.foreground,background:pair.background,ratio:pair.ratio,required:pair.required}))},
    warnings:failed.map(pair=>pair.foreground+' on '+pair.background+' fails the selected contrast threshold ('+pair.ratio+':1 < '+pair.required+':1). Adjust before implementation.')
  };
}
function recommendPalettes(input = {}) {
  const vertical=String(input.vertical||'custom').toLowerCase();
  const scheme=String(input.scheme||'auto').toLowerCase();
  if(!VALID_SCHEMES.has(scheme)) throw new TypeError('scheme must be light, dark, or auto');
  const requested=[...new Set([...words(input.mood),...words(input.audience),...words(input.product),...words(input.keywords)])];
  const candidates=catalog.palettes.filter(p=>scheme==='auto'||p.scheme===scheme).map(p=>({palette:p,score:(p.verticals.includes(vertical)?8:0)+scoreTags(p,requested)})).sort((a,b)=>b.score-a.score||a.palette.id.localeCompare(b.palette.id));
  return {status:'recommendations_require_brand_and_rendered-state_review',input:{vertical,scheme,mood:input.mood||[],audience:input.audience||'',product:input.product||''},selectionPolicy:'Contextual ranking only; never treat a vertical as a fixed color stereotype. Brand constraints and rendered contrast override a preset.',recommendations:candidates.slice(0,Math.min(3,candidates.length)).map(item=>({score:item.score,...paletteResult(item.palette,input.brandColors||{})})),usage:'Choose one direction, adapt semantic roles, validate all actual foreground/background states, then persist approved tokens.'};
}
function recommendMotion(input = {}) {
  const requested=[...new Set([...words(input.context),...words(input.purpose),...words(input.vertical),...words(input.tags)])];
  const triggers=new Set((input.triggers||[]).map(x=>String(x).toLowerCase()));
  const intensity=String(input.intensity||'balanced').toLowerCase();
  if(!VALID_INTENSITIES.has(intensity)) throw new TypeError('intensity must be subtle, balanced, or expressive');
  const framework=String(input.framework||'css').toLowerCase();
  const rank={subtle:0,balanced:1,expressive:2};
  const ranked=catalog.motion.map(pattern=>{const triggerMatch=!triggers.size||pattern.trigger.some(t=>triggers.has(t));const implementationMatch=pattern.implementation.includes(framework)||(framework==='auto'&&pattern.implementation.length>0);const score=scoreTags(pattern,requested)+(triggerMatch?2:-5)+(implementationMatch?2:0)+(rank[pattern.intensity]<=rank[intensity]?1:-2);return {pattern,score,triggerMatch,implementationMatch};}).filter(x=>x.triggerMatch&&x.implementationMatch).sort((a,b)=>b.score-a.score||a.pattern.id.localeCompare(b.pattern.id));
  const limit=Math.max(1,Math.min(Number(input.limit)||8,20));
  return {status:'task-aware-motion-shortlist',selectionPolicy:'Rank by interaction purpose, trigger, product context, implementation availability and requested intensity. This is a shortlist, not an instruction to use every pattern.',motionBudget:{defaultDurationMs:{micro:160,standard:280,reveal:520,scene:720},defaultEasing:'cubic-bezier(0.16, 1, 0.3, 1)',rules:['Prefer transform and opacity over layout properties.','Avoid perpetual motion unless it communicates live state or a real ambient concept.','Do not animate every section or every card.','Use one signature sequence and restrained supporting feedback.','Keep scroll native and interruptible.']},recommendations:ranked.slice(0,limit).map(({pattern,score})=>({...pattern,score,durationMs:Math.round((pattern.duration[0]+pattern.duration[1])/2),loop:pattern.trigger.includes('time')&&pattern.family!=='loading',selectedImplementation:framework==='auto'?pattern.implementation[0]:framework,reducedMotion:input.reducedMotion==='static'?'static':pattern.reduced})),omittedCount:Math.max(0,ranked.length-limit),implementationGuidance:{css:'Use @keyframes and transitions for simple effects; gate motion with prefers-reduced-motion.',scroll:'Prefer CSS scroll-driven animations where supported, otherwise IntersectionObserver or a tested library. Preserve native scroll.',react:'Use Motion from the motion package (motion/react) when React state, gestures, layout or orchestration justify it; otherwise prefer CSS and browser-native APIs.',routes:'Use the View Transitions API with a direct-navigation fallback; verify browser support.',threeD:'Select live Three.js only when spatial explanation, direct manipulation or a business-specific scene materially improves the visitor task and the performance budget supports it. Otherwise choose a justified alternative such as prepared 3D frames/video, photography, SVG/canvas or DOM/CSS. Keep essential content in semantic DOM and test the fallback.'}};
}
function listVisualCatalog() { return {paletteCount:catalog.palettes.length,motionPatternCount:catalog.motion.length,palettes:catalog.palettes.map(({id,name,scheme,tags,moods,verticals})=>({id,name,scheme,tags,moods,verticals})),paletteIds:catalog.palettes.map(p=>p.id),motionFamilies:[...new Set(catalog.motion.map(m=>m.family))],motionPatterns:catalog.motion.map(({id,name,family,trigger,purpose,cost})=>({id,name,family,trigger,purpose,cost})),easingFunctions:catalog.easingFunctions||[]}; }
module.exports={recommendPalettes,recommendMotion,listVisualCatalog};
