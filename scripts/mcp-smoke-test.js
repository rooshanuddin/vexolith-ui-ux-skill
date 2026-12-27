#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const http = require('node:http');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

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

const { RELEASE_GATES, DIMENSIONS: VISUAL_QUALITY_DIMENSIONS, REQUIRED_VIEWPORTS: VISUAL_QUALITY_VIEWPORTS, createBusinessVisualDNA, createCreativeDirectionSet } = require('../packages/core');

const root = path.resolve(__dirname, '..');
const serverPath = path.join(root, 'mcp-server', 'index.js');
const projectRootPromise = fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-mcp-smoke-'));


function createReadyBusinessVisualDNA(projectId) {
  const dna = createBusinessVisualDNA({ status: 'ready', projectId });
  dna.visualMedium = {
    id: 'live-3d',
    rationale: 'A spatial cutaway makes the signature pastry layers understandable before reservation.',
    businessPurpose: 'Explain the layered pastry craft accurately.',
    signatureMoment: 'The pastry separates into inspectable layers and returns to the finished dish.',
    fallback: 'Static labelled cutaway and complete semantic DOM content.',
    mobileAdaptation: 'Tap ingredient rows with the menu and reservation action retained in DOM.',
    performanceBudget: { startupMs: 1200, gpuMemoryMB: 96, maxDpr: 1.5, drawCalls: 80, assetWeightMB: 2.5 }
  };
  Object.assign(dna.businessContext, {
    name: 'Northstar Cafe', vertical: 'food-beverage', subvertical: 'bakery',
    businessModel: 'local cafe', market: 'Karachi, Pakistan',
    audience: 'local coffee and dessert customers', positioning: 'craft-led neighborhood cafe',
    offer: 'coffee, pastries and table reservations', primaryConversion: 'reserve',
    verifiedFacts: [{ fact: 'Weekend opening hours are published.', sourceUrls: ['https://northstar.example/hours'] }],
    assumptions: [{ statement: 'Customers value pre-order pickup.', confidence: 'low' }]
  });
  const source = (url, role, interaction) => {
    const artifact = 'evidence/' + projectId + '/' + new URL(url).hostname + '.png';
    return {
      url, role, accessStatus: 'reachable', evidenceConfidence: 'high',
      capturedAt: '2026-12-24T12:00:00.000Z',
      viewport: { width: 1440, height: 900, device: 'desktop' },
      artifactPaths: [artifact], testedInteractions: interaction ? [interaction] : [],
      observations: [{
        statement: 'A concrete visible behavior was inspected.',
        classification: 'observed', artifactPaths: [artifact]
      }]
    };
  };
  dna.researchSet.sources = [
    source('https://northstar.example', 'business'),
    source('https://competitor-one.example', 'competitor'),
    source('https://competitor-two.example', 'competitor'),
    source('https://visual-one.example', 'visual-example', 'scroll'),
    source('https://visual-two.example', 'visual-example', 'drag'),
    source('https://threejs.org/docs/', 'technical')
  ];
  dna.researchSet.methodology = 'Desktop and mobile evidence capture; observations separated from inference.';
  Object.assign(dna.competitiveMap, {
    competitors: [
      { name: 'Competitor One', url: 'https://competitor-one.example' },
      { name: 'Competitor Two', url: 'https://competitor-two.example' }
    ],
    competitorPatterns: ['Menu and reservation are visible'],
    categorySameness: ['Generic food photography hero'],
    gaps: ['No signature preparation story'],
    opportunity: 'Show the signature pastry while keeping menu and reservation accessible.'
  });
  Object.assign(dna.experienceModel, {
    primaryArchetype: 'reveal-transformation', supportingArchetypes: ['book-reserve'],
    visitorJobs: ['Understand the pastry', 'Reserve a table'],
    journey: [{ step: 'discover', question: 'What is special?', action: 'Inspect the signature pastry' }],
    conversionPath: ['hero story', 'menu', 'reserve']
  });
  Object.assign(dna.visualThesis, {
    concept: 'An editorial portrait of the pastry craft.',
    emotionalRegister: 'welcoming and tactile',
    visualMetaphor: 'Layered dough opening into the finished pastry.',
    signatureMoment: 'Ingredient-to-pastry reveal.',
    differentiation: 'Feature the real signature item and cafe setting.'
  });
  Object.assign(dna.visualLanguage, {
    typography: 'Display serif with legible sans body.', typeScale: 'Fluid 16–72px scale.',
    paletteRoles: 'Espresso ink, warm paper, pastry gold.', composition: 'Editorial asymmetric layout.',
    grid: '12-column desktop grid.', surfaces: 'Warm matte surfaces.', depth: 'Shallow physical depth.',
    materials: 'Procedural dough and ceramic.', lighting: 'Soft warm key and fill.',
    imageTreatment: 'Natural food photography.', artDirection: 'Craft-led and brand-specific.'
  });
  dna.contentModel.sections = [{
    id: 'signature', visitorQuestion: 'What should I try?', message: 'Meet the house pastry.',
    evidence: ['approved menu'], mediaRequirement: 'Real pastry photography.', action: 'View menu'
  }];
  dna.assetPlan.assets = [{
    kind: 'photograph', description: 'Signature pastry', source: 'Owner-supplied file',
    owner: 'Client', license: 'Written permission',
    localPath: 'assets/' + projectId + '/pastry.jpg',
    optimization: 'AVIF variants', fallback: 'Optimized JPEG'
  }];
  Object.assign(dna.threeDScene, {
    purpose: 'Explain pastry layers.', frameworkAdapter: 'three.js', renderer: 'three.js',
    sceneGraph: 'Pastry root with dough, filling and finished states.',
    geometryMaterialStrategy: 'Procedural pastry and ceramic materials.',
    cameraPath: 'Slow push-in and shallow orbit.', lights: 'Soft key, fill and environment.',
    interactionModel: 'Scroll story with optional drag inspection.',
    assetPolicy: 'Procedural geometry and licensed photography only.',
    renderBudget: { startupMs: 1200, gpuMemoryMB: 96, maxDpr: 1.5, drawCalls: 80, assetWeightMB: 2.5 },
    fallback: 'Static labelled cutaway image and full DOM copy.'
  });
  Object.assign(dna.motionScore, {
    triggers: ['scroll', 'drag'],
    states: { initial: 'Whole pastry', intermediate: 'Ingredient layers separate', final: 'Finished pastry and reservation CTA' },
    timingEasingStagger: 'Measured 900ms ease-out.',
    scrollMapping: 'Native scroll progress; no hijack.',
    interruption: 'Pause while offscreen.',
    reducedMotion: 'Use static labelled cutaway.'
  });
  Object.assign(dna.responsiveContract, {
    desktop: 'Large scene beside editorial content.',
    tablet: 'Reduce camera range and materials.',
    mobile: 'Static poster and concise stack.',
    touchAlternative: 'Tap to inspect layers; keep native scrolling.'
  });
  Object.assign(dna.domContract, {
    essentialContentInDom: true, controlsInDom: true, formsInDom: true, ctasInDom: true,
    canvasBoundary: 'Canvas explains the product; all essential content and actions stay semantic DOM.'
  });
  Object.assign(dna.qualityBudgets, {
    startupMs: 1200, gpuMemoryMB: 96, maxDpr: 1.5, drawCalls: 80,
    assetWeightMB: 2.5, mainThreadMs: 40
  });
  Object.assign(dna.rightsAndRisk, {
    softwareLicenses: ['Three.js MIT'],
    assetRights: ['Owner-supplied photography licensed in writing.'],
    consent: ['Written release for identifiable staff/guest images.'],
    privacy: ['Reservation data is handled by the approved booking provider.'],
    claimsToVerify: []
  });
  dna.acceptanceCriteria = [
    'The signature item is accurately represented and owner-approved.',
    'Menu and reservation remain available without WebGL.',
    'Desktop, tablet and mobile pass visual review.',
    'Reduced-motion and offscreen pause behavior are verified.',
    'Fallback and performance budgets pass on a constrained device.'
  ];
  return dna;
}

async function writeBusinessVisualDNAEvidence(root, dna) {
  const paths = new Set();
  for (const source of dna.researchSet.sources) {
    for (const file of source.artifactPaths || []) paths.add(file);
    for (const observation of source.observations || []) {
      for (const file of observation.artifactPaths || []) paths.add(file);
    }
  }
  for (const asset of dna.assetPlan.assets || []) {
    if (asset.localPath) paths.add(asset.localPath);
  }
  for (const relative of paths) {
    const destination = path.join(root, ...relative.split('/'));
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.writeFile(destination, 'verified smoke-test evidence fixture', 'utf8');
  }
}

async function main() {
  const projectRoot = await projectRootPromise;
  const conformanceWebServer = http.createServer((request, response) => {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    response.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Vexolith conformance fixture</title><style>:root{--color-canvas:#f6efe5;--font-display:Georgia}body{margin:0;background:var(--color-canvas);font-family:Arial,sans-serif;color:#241c18}h1,h2{font-family:var(--font-display),serif}main{max-width:900px;margin:auto;padding:48px}section{min-height:220px;padding:24px}a{display:inline-block;padding:12px;background:#315c4e;color:white}</style></head><body><main><section id="hero"><h1>Northstar Bakery</h1><p>Handmade pastries for the neighborhood.</p><a href="#booking">Book a table</a></section><section id="menu"><h2>Our menu</h2><p>Fresh bread and seasonal pastries.</p></section><section id="booking"><h2>Visit us</h2><p>Choose a time and reserve a table.</p></section></main></body></html>`);
  });
  await new Promise((resolve, reject) => {
    conformanceWebServer.once('error', reject);
    conformanceWebServer.listen(0, '127.0.0.1', resolve);
  });
  const conformanceUrl = 'http://127.0.0.1:' + conformanceWebServer.address().port + '/';
  const child = spawn(process.execPath, [serverPath], {
    cwd: root,
    env: { ...process.env, VEXOLITH_PROJECT_ROOT: projectRoot },
    stdio: ['pipe', 'pipe', 'pipe']
  });

  let buffer = '';
  let stderr = '';
  const pending = new Map();

  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', chunk => {
    buffer += chunk;
    let newline;
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line) continue;
      let message;
      try {
        message = JSON.parse(line);
      } catch {
        continue;
      }
      if (message.id !== undefined && pending.has(message.id)) {
        const waiter = pending.get(message.id);
        pending.delete(message.id);
        waiter.resolve(message);
      }
    }
  });
  child.stderr.on('data', chunk => { stderr += chunk; });

  function request(id, method, params = {}) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error('Timed out waiting for MCP ' + method + '; stderr: ' + stderr));
      }, 12000);
      pending.set(id, {
        resolve: message => { clearTimeout(timer); resolve(message); }
      });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }

  function notify(method, params = {}) {
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
  }

  async function callTool(id, name, args) {
    const response = await request(id, 'tools/call', { name, arguments: args });
    if (response.error) throw new Error(name + ' failed: ' + JSON.stringify(response.error));
    if (response.result && response.result.isError) {
      throw new Error(name + ' returned isError: ' + JSON.stringify(response.result));
    }
    const textBlock = response.result && response.result.content &&
      response.result.content.find(item => item.type === 'text');
    if (!textBlock) throw new Error(name + ' returned no text result');
    return JSON.parse(textBlock.text);
  }

  try {
    const initialized = await request(1, 'initialize', {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'vexolith-ci-smoke', version: '1.0.0' }
    });
    assert.ok(initialized.result && initialized.result.serverInfo, 'MCP initialize handshake failed');
    notify('notifications/initialized');

    const listed = await request(2, 'tools/list', {});
    const tools = listed.result && listed.result.tools;
    assert.ok(Array.isArray(tools), 'MCP tools/list returned no tools');
    assert.equal(tools.length, 52, 'Expected 52 MCP tools');
    for (const name of ['vexolith.runtime.status', 'vexolith.evidence.verify', 'vexolith.intelligence.context']) {
      assert.ok(tools.some(tool => tool.name === name), 'Missing worker tool: ' + name);
    }

    const workerStatus = await callTool(50, 'vexolith.runtime.status', {});
    assert.equal(workerStatus.ok, true);
    assert.equal(workerStatus.workers.python.available, true, 'Python local-intelligence worker should answer health without separate model configuration.');
    assert.equal(workerStatus.workers.rust.configured, false, 'Rust worker is optional in the Node-only MCP smoke environment.');

    const intelligenceContext = await callTool(51, 'vexolith.intelligence.context', {
      query: 'professional services website trust and responsive navigation',
      vertical: 'professional-services',
      archetype: 'evaluation',
      topK: 4,
      inspectProject: true
    });
    assert.equal(intelligenceContext.ok, true, JSON.stringify(intelligenceContext.error || {}));
    assert.equal(intelligenceContext.context.agentBoundary.reasoningOwner, 'active-agent-harness');
    assert.equal(intelligenceContext.context.agentBoundary.modelInvocations, 0);
    assert.equal(intelligenceContext.context.agentBoundary.providerCalls, 0);
    assert.ok(intelligenceContext.context.retrieval.results.length > 0, 'Python should retrieve local Vexolith knowledge.');
    assert.ok(intelligenceContext.context.projectInspection, 'Python should return deterministic project facts when requested.');
    for (const name of [
      'vexolith.runtime.status',
      'vexolith.evidence.verify',
      'vexolith.intelligence.context',
      'vexolith.reference.capture',
      'vexolith.visual.audit',
      'vexolith.decision.add',
      'vexolith.project.list',
      'vexolith.design.palette.recommend',
      'vexolith.motion.recommend',
      'vexolith.design.catalog',
      'vexolith.motion.system.recommend',
      'vexolith.3d.stack.recommend',
      'vexolith.design.contrast',
      'vexolith.design.tokens.validate',
      'vexolith.architecture.validate',
      'vexolith.motion.validate',
      'vexolith.release.evaluate',
      'vexolith.distribution.targets',
      'vexolith.distribution.readiness',
      'vexolith.distribution.record',
      'vexolith.project.create',
      'vexolith.project.get',
      'vexolith.project.advance',
      'vexolith.reference.add',
      'vexolith.vertical.get',
      'vexolith.business-dna.create',
      'vexolith.business-dna.validate',
      'vexolith.business-dna.save',
      'vexolith.business-dna.get',
      'vexolith.webgl.evaluate',
      'vexolith.creative-direction.validate',
      'vexolith.creative-direction.present',
      'vexolith.creative-direction.approve',
      'vexolith.design-conformance.evaluate',
      'vexolith.benchmark.run.create',
      'vexolith.benchmark.run.append',
      'vexolith.benchmark.run.verify',
      'vexolith.design-brain.plan',
      'vexolith.visual-critic.evaluate'
    ]) {
      assert.ok(tools.some(tool => tool.name === name), 'Missing MCP tool: ' + name);
    }

    const created = await callTool(3, 'vexolith.project.create', {
      name: 'MCP Smoke Project',
      vertical: 'developer-tool',
      objective: 'Verify the shared-core MCP integration'
    });
    assert.equal(created.ok, true);
    assert.equal(created.project.id, 'mcp-smoke-project');

    const restaurantProject = await callTool(42, 'vexolith.project.create', {
      name: 'MCP Smoke Bakery',
      vertical: 'restaurant',
      objective: 'Build a restaurant landing page from a plain-language brief',
      audience: 'Local customers exploring bakery products and reservations'
    });
    assert.equal(restaurantProject.ok, true);
    const restaurantDna = await callTool(43, 'vexolith.business-dna.create', {
      projectId: 'mcp-smoke-bakery',
      businessContext: {
        subvertical: 'bakery',
        businessModel: 'neighborhood bakery cafe',
        market: 'Karachi, Pakistan (demo assumption)',
        positioning: 'A craft-led neighborhood bakery (fictional smoke-test business)',
        primaryConversion: 'view-menu-and-reserve',
        assumptions: [{ statement: 'A menu-first journey is suitable for the demo bakery.', confidence: 'low' }]
      }
    });
    assert.equal(restaurantDna.ok, true);
    assert.equal(restaurantDna.document.status, 'draft');
    assert.equal(restaurantDna.document.businessContext.vertical, 'food-beverage');
    assert.equal(restaurantDna.document.businessContext.subvertical, 'bakery / patisserie');
    assert.equal(restaurantDna.validation.valid, true);
    assert.equal(restaurantDna.validation.ready, false);
    const restaurantReload = await callTool(44, 'vexolith.business-dna.get', { projectId: 'mcp-smoke-bakery' });
    assert.equal(restaurantReload.document.businessContext.vertical, 'food-beverage');
    assert.equal(restaurantReload.document.businessContext.subvertical, 'bakery / patisserie');

    const dnaCreated = await callTool(38, 'vexolith.business-dna.create', {
      projectId: 'mcp-smoke-project',
      businessContext: {
        subvertical: 'developer productivity tool',
        businessModel: 'open-source agent tooling',
        market: 'global',
        positioning: 'evidence-led design engineering',
        primaryConversion: 'install-and-connect'
      }
    });
    assert.equal(dnaCreated.ok, true);
    assert.equal(dnaCreated.document.status, 'draft');
    assert.equal(dnaCreated.validation.valid, true);
    assert.equal(dnaCreated.validation.ready, false);
    assert.equal(dnaCreated.artifactPath, 'docs/vexolith/mcp-smoke-project/business-visual-dna.json');

    const dnaValidation = await callTool(39, 'vexolith.business-dna.validate', { document: dnaCreated.document });
    assert.equal(dnaValidation.validation.valid, true);
    assert.ok(dnaValidation.validation.readinessGaps.some(gap => gap.includes('visual exemplars')));

    const dnaSaved = await callTool(40, 'vexolith.business-dna.save', {
      projectId: 'mcp-smoke-project',
      document: {
        ...dnaCreated.document,
        visualThesis: { ...dnaCreated.document.visualThesis, concept: 'A precise visual system for developer workflow clarity.' }
      }
    });
    assert.equal(dnaSaved.ok, true);

    const dnaLoaded = await callTool(41, 'vexolith.business-dna.get', { projectId: 'mcp-smoke-project' });
    assert.equal(dnaLoaded.ok, true);
    assert.equal(dnaLoaded.document.visualThesis.concept, 'A precise visual system for developer workflow clarity.');
    const dnaFile = JSON.parse(await fs.readFile(path.join(projectRoot, 'docs', 'vexolith', 'mcp-smoke-project', 'business-visual-dna.json'), 'utf8'));
    assert.equal(dnaFile.projectId, 'mcp-smoke-project');

    const observed = await callTool(4, 'vexolith.reference.add', {
      id: 'mcp-smoke-project',
      reference: {
        url: 'https://example.com/public-demo',
        status: 'observed',
        observation: 'A sample evidence-backed capture record',
        evidence: {
          capturedAt: new Date().toISOString(),
          artifacts: ['captures/example-hero.png']
        }
      }
    });
    assert.equal(observed.ok, true);
    assert.equal(observed.project.references.length, 1);

    const advanced = await callTool(5, 'vexolith.project.advance', {
      id: 'mcp-smoke-project',
      nextPhase: 'research'
    });
    assert.equal(advanced.project.phase, 'research');

    const vertical = await callTool(6, 'vexolith.vertical.get', { vertical: 'restaurant', subvertical: 'bakery' });
    assert.equal(vertical.policy.primaryConversion, 'reservation-or-order');
    assert.equal(vertical.taxonomy.status, 'matched');
    assert.equal(vertical.taxonomy.vertical, 'food-beverage');
    assert.equal(vertical.taxonomy.subvertical, 'bakery / patisserie');
    const developerVertical = await callTool(27, 'vexolith.vertical.get', { vertical: 'developer-tool', subvertical: 'developer productivity' });
    assert.equal(developerVertical.policy.primaryConversion, 'install-or-connect');
    assert.equal(developerVertical.taxonomy.status, 'matched');
    assert.equal(developerVertical.taxonomy.vertical, 'developer-tools');

    const webgl = await callTool(7, 'vexolith.webgl.evaluate', {
      storytellingValue: 0.9,
      spatialValue: 0.9,
      interactionValue: 0.8,
      brandValue: 0.9,
      performanceBudgetAvailable: true,
      fallbackAvailable: true
    });
    assert.equal(webgl.decision.justified, true);

    const reloaded = await callTool(8, 'vexolith.project.get', { id: 'mcp-smoke-project' });
    assert.equal(reloaded.project.phase, 'research');
    assert.equal(reloaded.project.references.length, 1);

    const decision = await callTool(9, 'vexolith.decision.add', {
      projectId: 'mcp-smoke-project',
      decision: {
        id: 'hero-metaphor',
        summary: 'Use a modular developer-tool architecture as the product metaphor.',
        rationale: 'Make the system understandable before showing implementation details.',
        alternatives: ['Generic abstract 3D'],
        evidence: ['benchmarks/reference-outputs/vexolith/creative-direction.md']
      }
    });
    assert.equal(decision.project.decisions.length, 1);
    const afterDecision = await callTool(28, 'vexolith.project.get', { id: 'mcp-smoke-project' });
    assert.equal(afterDecision.project.decisions.length, 1);

    const listedProjects = await callTool(18, 'vexolith.project.list', { vertical: 'developer-tool' });
    assert.equal(listedProjects.projects.length, 1);

    const palette = await callTool(30, 'vexolith.design.palette.recommend', { vertical: 'restaurant', scheme: 'light', mood: ['warm','welcoming'], brandColors: { primary: '#9A452C', text: '#222222' } });
    assert.equal(palette.recommendations.length, 3);
    assert.ok(palette.recommendations[0].tokens['color.canvas']);
    assert.equal(palette.recommendations[0].colors.primary, '#9A452C');
    assert.ok(palette.recommendations[0].cssVariables.includes('--color-primary: #9A452C;'));

    const motionSuggestions = await callTool(31, 'vexolith.motion.recommend', { context: ['button','cta'], triggers: ['hover','focus'], framework: 'css', intensity: 'subtle' });
    assert.ok(motionSuggestions.recommendations.some(item => ['fill-sweep','button-lift'].includes(item.id)));

    const visualCatalog = await callTool(32, 'vexolith.design.catalog', {});
    assert.ok(visualCatalog.catalog.paletteCount >= 10);
    assert.ok(visualCatalog.catalog.motionPatternCount >= 80);
    assert.ok(visualCatalog.catalog.easingFunctions.length >= 8);
    assert.ok(visualCatalog.catalog.businessVisualDNA.verticals.length >= 20);
    assert.ok(visualCatalog.catalog.businessVisualDNA.experienceArchetypes.length >= 12);
    assert.equal(visualCatalog.catalog.designBrain.verticalCount, 20);
    assert.equal(visualCatalog.catalog.designBrain.subverticalProfileCount, 11);

    const qsrPlaybook = await callTool(100, 'vexolith.vertical.get', { vertical: 'food-beverage', subvertical: 'quick service / QSR' });
    assert.equal(qsrPlaybook.designPlaybook.playbookStatus, 'specialized');
    assert.match(qsrPlaybook.designPlaybook.subverticalProfile.visual, /Product-led hero/);

    const blockedBrainPlan = await callTool(101, 'vexolith.design-brain.plan', { input: { business: { vertical: 'food-beverage', subvertical: 'quick service / QSR' } } });
    assert.equal(blockedBrainPlan.status, 'draft-blocked');
    assert.equal(blockedBrainPlan.playbook.playbookStatus, 'specialized');
    assert.ok(blockedBrainPlan.readiness.gaps.length > 0);

    const designBrainReferenceBytes = Buffer.from('inspected reference evidence: signature product reveal');
    const designBrainReferences = [];
    for (const [index, url] of ['https://visual-one.example', 'https://visual-two.example'].entries()) {
      const artifactPath = 'evidence/design-brain/visual-reference-' + (index + 1) + '.bin';
      const absolutePath = path.join(projectRoot, artifactPath);
      await fs.mkdir(path.dirname(absolutePath), { recursive: true });
      await fs.writeFile(absolutePath, designBrainReferenceBytes);
      designBrainReferences.push({
        url,
        evidenceStatus: 'observed',
        artifactPath,
        sha256: crypto.createHash('sha256').update(designBrainReferenceBytes).digest('hex'),
        observedMechanic: 'A distinctive product narrative is visible in the captured reference.',
        transferablePrinciple: 'Make the business signature product the focal point.',
        originalAdaptation: 'Use a new composition and the actual product assets.'
      });
    }
    const verifiedBrainPlan = await callTool(104, 'vexolith.design-brain.plan', {
      input: {
        business: { name: 'Northstar QSR', vertical: 'food-beverage', subvertical: 'quick service / QSR', businessModel: 'quick service', audience: 'local burger customers', offer: 'signature burgers', primaryConversion: 'order' },
        references: designBrainReferences
      }
    });
    assert.equal(verifiedBrainPlan.evidenceVerification.valid, true);
    assert.equal(verifiedBrainPlan.evidenceVerification.verifiedCount, 2);
    assert.equal(verifiedBrainPlan.status, 'draft-blocked');
    await assert.rejects(
      callTool(105, 'vexolith.design-brain.plan', {
        input: {
          business: { vertical: 'food-beverage', subvertical: 'quick service / QSR' },
          references: [{ ...designBrainReferences[0], sha256: 'f'.repeat(64) }, designBrainReferences[1]]
        }
      }),
      /evidence SHA-256 mismatch/
    );

    const crmResearch = {
      businessModelDifferentiation: 'A vertical CRM models account hierarchies, sales pipelines and team permissions rather than a generic productivity dashboard.',
      decisionCriteria: ['Pipeline customisation and role permissions', 'Import quality and integrations'],
      customerProof: ['Verified CRM feature coverage', 'Security and data migration documentation'],
      uniqueJourney: 'A buyer compares sales workflows, tests pipeline configuration, imports data and checks team permissions before enabling a workspace.',
      conversionDifference: 'The conversion is a qualified trial or sales demo with workspace setup rather than a generic account signup.',
      mobileJourney: 'Mobile users scan accounts and activity and use quick communication actions; complex edits need touch-safe controls.',
      antiPatterns: ['Decorative dashboards without actual CRM workflows', 'Hidden seat limits and ambiguous permission behaviour'],
      competitorPatterns: []
    };
    for (const [index, url] of ['https://crm-one.example', 'https://crm-two.example'].entries()) {
      const bytes = Buffer.from('inspected CRM competitor evidence ' + index);
      const artifactPath = 'evidence/design-brain/crm-competitor-' + (index + 1) + '.bin';
      const absolutePath = path.join(projectRoot, artifactPath);
      await fs.mkdir(path.dirname(absolutePath), { recursive: true });
      await fs.writeFile(absolutePath, bytes);
      crmResearch.competitorPatterns.push({
        url,
        evidenceStatus: 'observed',
        artifactPath,
        sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
        observedMechanic: index === 0 ? 'Role-based pipeline selector.' : 'Account activity timeline.',
        visitorNeed: index === 0 ? 'Compare team permissions.' : 'Understand account history.',
        transferablePattern: index === 0 ? 'Expose role and scope.' : 'Make account history inspectable.',
        originalAdaptation: index === 0 ? 'Use actual product permissions.' : 'Use the real account event model.'
      });
    }
    const crmPlan = await callTool(106, 'vexolith.design-brain.plan', {
      input: {
        business: {
          name: 'Northstar CRM',
          vertical: 'saas-software',
          subvertical: 'Vertical CRM',
          businessModel: 'B2B subscription software',
          audience: 'sales operations teams',
          offer: 'account and pipeline management',
          primaryConversion: 'qualified trial'
        },
        subverticalResearch: crmResearch,
        references: designBrainReferences
      }
    });
    assert.equal(crmPlan.subverticalResearch.required, true);
    assert.equal(crmPlan.subverticalResearch.validated, true);
    assert.equal(crmPlan.playbook.specializationStatus, 'research-validated');
    assert.equal(crmPlan.evidenceVerification.valid, true);
    assert.equal(crmPlan.evidenceVerification.verifiedCount, 4);

    const invalidCrmResearch = structuredClone(crmResearch);
    invalidCrmResearch.competitorPatterns[0].sha256 = 'f'.repeat(64);
    await assert.rejects(
      callTool(107, 'vexolith.design-brain.plan', {
        input: {
          business: {
            name: 'Northstar CRM',
            vertical: 'saas-software',
            subvertical: 'Vertical CRM',
            businessModel: 'B2B subscription software',
            audience: 'sales operations teams',
            offer: 'account and pipeline management',
            primaryConversion: 'qualified trial'
          },
          subverticalResearch: invalidCrmResearch,
          references: designBrainReferences
        }
      }),
      /evidence SHA-256 mismatch/
    );


    const motionSystem = await callTool(33, 'vexolith.motion.system.recommend', {
      framework: 'react', vertical: 'developer-tool', visualMedium: 'dom-css',
      purpose: 'explain the product and provide responsive interaction feedback',
      personality: ['precise','confident'], features: ['gesture'],
      intensity: 'balanced', reducedMotion: true,
      licensePolicy: 'permissive-only', productKind: 'agent-tool'
    });
    assert.equal(motionSystem.status, 'motion-system-blueprint-requires-design-review');
    assert.ok(motionSystem.tokens.durationMs.normal === 280);
    assert.equal(motionSystem.threeDRequirement.required, false);
    assert.equal(motionSystem.threeDStack, null);
    assert.ok(motionSystem.accessibility.some(item => item.includes('prefers-reduced-motion')));
    assert.ok(!motionSystem.libraryStack.recommendations.some(item => item.id === 'react-bits'));

    const animationBuilderSystem = await callTool(35, 'vexolith.motion.system.recommend', {
      framework: 'vanilla',
      purpose: 'visual animation timeline builder',
      context: ['timeline editor', 'motion authoring'],
      features: ['timeline', 'scroll'],
      intensity: 'balanced',
      licensePolicy: 'free-commercial',
      productKind: 'agent-tool',
      hasVisualAnimationBuilder: true,
      sceneIntent: 'spatial-timeline-map',
      sceneComplexity: 'low',
      assetType: 'procedural'
    });
    assert.ok(animationBuilderSystem.libraryStack.rejected.some(item => item.id === 'gsap'));
    assert.ok(!animationBuilderSystem.libraryStack.recommendations.some(item => item.id === 'gsap'));

    await assert.rejects(
      callTool(34, 'vexolith.3d.stack.recommend', {
        framework: 'react', sceneIntent: 'product-showcase',
        complexity: 'moderate', assetType: 'procedural', features: []
      }),
      /require projectId and the approved creative-direction version/
    );

    const contrast = await callTool(19, 'vexolith.design.contrast', {
      foreground: '#000000', background: '#ffffff'
    });
    assert.equal(contrast.contrast.ratio, 21);

    const tokens = await callTool(20, 'vexolith.design.tokens.validate', {
      tokens: {
        colors: { ink: '#111111', paper: '#ffffff' },
        contrastPairs: [{ foreground: 'ink', background: 'paper', usage: 'normalText' }],
        typography: { body: { family: 'Inter', sizePx: 16, lineHeight: 1.5 } },
        spacing: { sm: 8, md: 16 },
        motion: { reducedMotion: 'static', staticFallback: true, durations: { short: 180 } }
      }
    });
    assert.equal(tokens.validation.valid, true);

    const architecture = await callTool(21, 'vexolith.architecture.validate', {
      architecture: {
        primaryConversion: 'start-project',
        sections: [
          { id: 'hero', type: 'hero', title: 'Build', visitorQuestion: 'What is Vexolith?', contentJob: 'Explain the product', rendering: 'mixed' },
          { id: 'contact', type: 'conversion', title: 'Start', visitorQuestion: 'How do I begin?', contentJob: 'Start a project', rendering: 'dom', actions: [{ id: 'start-project' }] }
        ],
        threeDScene: {
          sectionId: 'hero',
          businessPurpose: 'Make the product workflow spatially understandable',
          visualMetaphor: 'An interactive system map of the product workflow',
          businessSpecific: true,
          renderer: 'three.js',
          fallback: 'Static labelled workflow diagram',
          reducedMotion: 'static',
          performanceBudget: { maxDpr: 1.5 }
        }
      }
    });
    assert.equal(architecture.validation.valid, true);

    const motion = await callTool(22, 'vexolith.motion.validate', {
      plan: { sequences: [{
        id: 'hero-reveal', trigger: 'scroll', durationMs: 500,
        reducedMotion: 'static', fallback: 'Static hero still',
        mobileBehavior: 'Display still artwork', nativeScroll: true, scrollHijack: false
      }] }
    });
    assert.equal(motion.validation.valid, true);

    const gates = {};
    for (const gate of RELEASE_GATES) gates[gate] = { status: 'pass', evidence: ['reports/' + gate + '.json'] };
    const domMedium = {
      id: 'dom-css',
      rationale: 'A semantic interface is the clearest way to explain the developer workflow and keeps the primary task fast.',
      businessPurpose: 'Explain the workflow and direct users to the working quickstart.',
      signatureMoment: 'A guided DOM workflow reveals the product steps in a readable sequence.',
      fallback: 'The complete experience remains usable as static semantic HTML.',
      mobileAdaptation: 'A single-column responsive flow with all actions in DOM.'
    };
    const visualGates = { ...gates, threeDScene: { status: 'not_applicable', reason: 'The approved DOM-led experience does not gain visitor value from a live spatial renderer.' } };
    const release = await callTool(23, 'vexolith.release.evaluate', { report: { deliverableType: 'visual_website', visualMedium: domMedium, gates: visualGates } });
    assert.equal(release.release.productionReady, true);

    const nonVisualGates = { ...gates,
      visualMedium: { status: 'not_applicable', reason: 'This artifact has no user-facing visual medium.' },
      threeDScene: { status: 'not_applicable', reason: 'This artifact is a local MCP server with no user-facing visual interface.' }
    };
    const nonVisualRelease = await callTool(36, 'vexolith.release.evaluate', {
      report: {
        deliverableType: 'non_visual',
        nonVisualReason: 'This is a stdio MCP server and library package, not a website or visual product.',
        gates: nonVisualGates
      }
    });
    assert.equal(nonVisualRelease.release.productionReady, true);
    assert.ok(nonVisualRelease.release.notApplicable.includes('threeDScene'));

    const invalidVisualRelease = await callTool(37, 'vexolith.release.evaluate', {
      report: { deliverableType: 'visual_website', gates: nonVisualGates }
    });
    assert.equal(invalidVisualRelease.release.productionReady, false);
    assert.ok(invalidVisualRelease.release.errors.some(error => error.includes('visual-medium gate')) || invalidVisualRelease.release.errors.some(error => error.includes('non-live-3D medium')));
    assert.ok(invalidVisualRelease.release.blocked.includes('threeDScene'));

    const targets = await callTool(24, 'vexolith.distribution.targets', {});
    assert.ok(targets.targets.some(target => target.id === 'google-antigravity'));

    const readiness = await callTool(25, 'vexolith.distribution.readiness', {
      targetId: 'google-antigravity',
      facts: { productionReleasePassed: true }
    });
    assert.equal(readiness.readiness.readyToSubmit, false);

    const submission = await callTool(26, 'vexolith.distribution.record', {
      projectId: 'mcp-smoke-project',
      submission: { id: 'claude-directory', status: 'prepared', notes: 'Package checklist started.' }
    });
    assert.equal(submission.project.submissions.length, 1);
    await assert.rejects(
      callTool(29, 'vexolith.distribution.record', {
        projectId: 'mcp-smoke-project',
        submission: { id: 'openai-directory', status: 'submitted' }
      }),
      /External submission statuses require explicit confirmation/
    );

    const readyProject = await callTool(45, 'vexolith.project.create', {
      name: 'MCP Smoke Ready DNA',
      vertical: 'food-beverage',
      objective: 'Verify ready-state evidence checks through MCP'
    });
    assert.equal(readyProject.ok, true);
    assert.equal(readyProject.project.id, 'mcp-smoke-ready-dna');

    const readyDocument = createReadyBusinessVisualDNA('mcp-smoke-ready-dna');
    await writeBusinessVisualDNAEvidence(projectRoot, readyDocument);
    const readyValidation = await callTool(46, 'vexolith.business-dna.validate', { document: readyDocument });
    assert.equal(readyValidation.validation.valid, true, JSON.stringify(readyValidation.validation));
    assert.equal(readyValidation.validation.ready, true);
    assert.deepEqual(readyValidation.validation.readinessGaps, []);

    const readySaved = await callTool(47, 'vexolith.business-dna.save', {
      projectId: 'mcp-smoke-ready-dna',
      document: readyDocument
    });
    assert.equal(readySaved.ok, true);
    assert.equal(readySaved.validation.valid, true);
    assert.equal(readySaved.validation.ready, true);
    assert.deepEqual(readySaved.validation.readinessGaps, []);

    const readyReloaded = await callTool(48, 'vexolith.business-dna.get', { projectId: 'mcp-smoke-ready-dna' });
    assert.equal(readyReloaded.ok, true);
    assert.equal(readyReloaded.validation.valid, true);
    assert.equal(readyReloaded.validation.ready, true);
    assert.deepEqual(readyReloaded.validation.readinessGaps, []);

    const directionValidation = await callTool(50, 'vexolith.creative-direction.validate', { document: {} });
    assert.equal(directionValidation.ok, true);
    assert.equal(directionValidation.validation.valid, false);

    await assert.rejects(
      callTool(62, 'vexolith.creative-direction.present', {
        document: {
          projectId: 'mcp-smoke-bakery',
          basedOnBusinessVisualDNA: 'docs/vexolith/mcp-smoke-bakery/business-visual-dna.json'
        }
      }),
      /failed:.*requires ready Business Visual DNA/
    );

    const directions = [
      {
        id: 'editorial-bakery',
        title: 'Editorial bakery',
        concept: 'An editorial portrait of the bakery craft and its signature pastry.',
        visualThesis: 'The craft behind each pastry is the central visual story.',
        differentiation: 'Asymmetric editorial composition, detailed product imagery and restrained motion.',
        audienceFit: 'Guests who value handmade pastries and a calm neighborhood atmosphere.',
        heroComposition: 'Oversized serif heading on the left; product scene on the right.',
        typography: 'Expressive serif display paired with readable neutral sans-serif.',
        composition: 'Asymmetric magazine grid with intentional whitespace.',
        sectionNarrative: ['Bakery identity', 'Signature pastry', 'Menu', 'Visit and booking'],
        signatureInteraction: 'A controlled scroll reveal of pastry layers.',
        mobileAdaptation: 'Single-column layout with a static pastry cutaway.',
        exclusions: ['No floating decorative food', 'No repeated generic card grid'],
        previewPath: 'design/directions/editorial.html',
        previewType: 'html',
        previewSha256: '0'.repeat(64),
        paletteRoles: { canvas: '#f6efe5', ink: '#231c18', accent: '#9a442c' },
        designTokens: { '--color-canvas': '#f6efe5', '--font-display': 'Georgia' },
        requiredFonts: [],
        requiredSectionIds: ['hero', 'menu', 'booking'],
        requiredAssetPaths: [],
        requiredInteractionIds: [],
        requiredMotionSequenceIds: [],
        renderingApproach: { mode: 'threejs-with-pre-rendered-assets', rationale: 'The pastry layers are clearer as prepared assets within a Three.js composition.', fallback: 'Static cutaway image with DOM labels.' }
      },
      {
        id: 'night-counter',
        title: 'Night counter',
        concept: 'A lively bakery counter during evening service.',
        visualThesis: 'The social energy of the evening counter becomes the visitor journey.',
        differentiation: 'Bold condensed typography, cinematic counter photography and compact menu discovery.',
        audienceFit: 'Guests seeking a lively and informal evening bakery experience.',
        heroComposition: 'Strong vertical typography against a full-width counter visual.',
        typography: 'Condensed display paired with high-legibility sans-serif.',
        composition: 'Dense editorial bands alternating with full-bleed imagery.',
        sectionNarrative: ['Evening atmosphere', 'Popular pastries', 'Menu', 'Find and visit'],
        signatureInteraction: 'A tap-first featured pastry selector updates the menu story.',
        mobileAdaptation: 'Stacked photography with accessible tap selection.',
        exclusions: ['No muted luxury editorial palette', 'No forced cinematic scroll pinning'],
        previewPath: 'design/directions/night.html',
        previewType: 'html',
        previewSha256: '0'.repeat(64),
        paletteRoles: { canvas: '#211a16', ink: '#fff3e7', accent: '#e4a14b' },
        designTokens: { '--color-canvas': '#211a16', '--font-display': 'Condensed Display' },
        requiredFonts: ['Condensed Display'],
        requiredSectionIds: ['hero', 'featured', 'menu', 'visit'],
        requiredAssetPaths: ['assets/evening-counter.webp'],
        requiredInteractionIds: ['pastry-selector'],
        requiredMotionSequenceIds: ['counter-reveal'],
        renderingApproach: { mode: 'live-threejs', rationale: 'A modest counter scene communicates the layout and service setting.', fallback: 'Static counter poster with DOM content.' }
      }
    ];
    for (const direction of directions) {
      const destination = path.join(projectRoot, ...direction.previewPath.split('/'));
      await fs.mkdir(path.dirname(destination), { recursive: true });
      const preview = '<!doctype html><title>' + direction.title + '</title>';
      await fs.writeFile(destination, preview, 'utf8');
      direction.previewSha256 = crypto.createHash('sha256').update(preview).digest('hex');
    }
    const directionDocument = createCreativeDirectionSet({
      id: 'mcp-smoke-bakery-directions',
      projectId: 'mcp-smoke-ready-dna',
      basedOnBusinessVisualDNA: 'docs/vexolith/mcp-smoke-ready-dna/business-visual-dna.json',
      directions
    });
    const proposal = await callTool(58, 'vexolith.creative-direction.present', { document: directionDocument });
    assert.equal(proposal.ok, true);
    assert.equal(proposal.document.status, 'presented');
    const approved = await callTool(59, 'vexolith.creative-direction.approve', {
      projectId: 'mcp-smoke-ready-dna',
      version: 1,
      proposalSha256: proposal.artifact.sha256,
      directionId: 'editorial-bakery',
      approvedBy: 'smoke-test-owner',
      approvalText: 'I APPROVE VEXOLITH DIRECTION editorial-bakery VERSION 1',
      userMessageReference: 'mcp-smoke-user-approval'
    });
    assert.equal(approved.ok, true);
    assert.equal(approved.document.status, 'approved');
    assert.equal(approved.document.selectedDirectionId, 'editorial-bakery');

    const threeStack = await callTool(34, 'vexolith.3d.stack.recommend', {
      projectId: 'mcp-smoke-ready-dna',
      version: 1,
      visualMedium: 'live-3d',
      framework: 'react', sceneIntent: 'product-showcase',
      complexity: 'moderate', assetType: 'procedural', features: []
    });
    assert.ok(threeStack.recommendations.some(item => item.id === 'three'));
    assert.ok(threeStack.recommendations.some(item => item.id === 'react-three-fiber'));
    assert.ok(threeStack.warnings.some(item => item.includes('native document scrolling')));

    await assert.rejects(
      callTool(102, 'vexolith.visual-critic.evaluate', {
        review: {
          projectId: 'mcp-smoke-ready-dna', version: 1,
          selectedDirectionId: 'editorial-bakery',
          approvedDirectionSha256: 'b'.repeat(64)
        }
      }),
      /does not match the persisted frozen direction/
    );

    const visualCriticScreenshots = [];
    for (const viewport of VISUAL_QUALITY_VIEWPORTS) {
      const size = viewportSize(viewport);
      const visualCriticPng = createPng(size.width, size.height);
      const relative = 'evidence/visual-critic/' + viewport + '.png';
      const absolute = path.join(projectRoot, relative);
      await fs.mkdir(path.dirname(absolute), { recursive: true });
      await fs.writeFile(absolute, visualCriticPng);
      visualCriticScreenshots.push({
        viewport,
        path: relative,
        sha256: crypto.createHash('sha256').update(visualCriticPng).digest('hex')
      });
    }
    const visualCriticDimensions = Object.fromEntries(VISUAL_QUALITY_DIMENSIONS.map(dimension => [dimension.id, {
      score: 5,
      rationale: 'The captured viewports demonstrate deliberate business-specific composition, clear content hierarchy and usable conversion.',
      evidencePaths: ['evidence/visual-critic/desktop.png']
    }]));
    const visualCritic = await callTool(103, 'vexolith.visual-critic.evaluate', {
      review: {
        projectId: 'mcp-smoke-ready-dna',
        version: 1,
        selectedDirectionId: approved.document.selectedDirectionId,
        implementationAgentId: 'implementation-agent',
        reviewerId: 'independent-reviewer',
        approvedDirectionSha256: approved.document.frozenHash,
        screenshots: visualCriticScreenshots,
        dimensions: visualCriticDimensions,
        defects: []
      }
    });
    assert.equal(visualCritic.quality.status, 'pass', JSON.stringify(visualCritic.quality));
    assert.equal(visualCritic.quality.overallScore, 100);

    const conformance = await callTool(60, 'vexolith.design-conformance.evaluate', {
      projectId: 'mcp-smoke-ready-dna',
      version: 1,
      url: conformanceUrl,
      implementationAgentId: 'opencode-implementation',
      reviewer: {
        id: 'independent-reviewer',
        reviewedAt: '2026-12-25T12:00:00.000Z',
        decision: 'pass',
        summary: 'Browser smoke fixture reviewed; manual review evidence intentionally omitted in this protocol test.'
      },
      testedInteractions: [],
      testedMotionSequences: [],
      manualChecks: []
    });
    assert.equal(conformance.ok, true);
    assert.equal(conformance.contract.sha256, approved.document.frozenHash);
    assert.equal(conformance.conformance.passed, false);
    assert.equal(conformance.conformance.status, 'blocked');
    assert.ok(conformance.browserAudit.artifacts.some(item => item.includes('desktop.png')));
    assert.ok(conformance.browserAudit.artifacts.some(item => item.includes('scroll.webm')));
    assert.ok(conformance.conformance.blocked.some(item => item.includes('manual review')));

    const runManifest = {
      benchmarkId: 'mcp-smoke',
      runId: 'run-001',
      testDefinition: { briefId: 'smoke-brief', userPrompt: 'Build a restaurant website.', fixedInputs: { locale: 'en-PK' } },
      model: { provider: 'smoke-provider', name: 'smoke-model' },
      agent: { host: 'OpenCode', version: 'smoke-version' },
      toolchain: { vexolithRef: 'smoke-sha', skillVersion: '2.5.0-alpha.1', mcpVersion: '2.5.0-alpha.1', pluginVersion: '2.5.0-alpha.1' },
      repository: { runnerEnvironment: 'Node.js MCP smoke test' },
      isolation: { freshProject: true, basedOnRunId: null, copiedFromBaseline: false }
    };
    const runCreated = await callTool(52, 'vexolith.benchmark.run.create', { manifest: runManifest });
    assert.equal(runCreated.ok, true);
    assert.equal(runCreated.status, 'created');
    await callTool(53, 'vexolith.benchmark.run.append', {
      benchmarkId: 'mcp-smoke', runId: 'run-001',
      event: { type: 'run.prepared', actor: 'smoke-test', payload: { installersVerified: true } }
    });
    await callTool(54, 'vexolith.benchmark.run.append', {
      benchmarkId: 'mcp-smoke', runId: 'run-001',
      event: { type: 'run.started', actor: 'smoke-test', payload: { freshProjectCreated: true } }
    });

    const benchmarkEvidencePath = 'evidence/browser-audits/mcp-smoke.txt';
    const benchmarkEvidenceAbsolute = path.join(projectRoot, 'benchmarks/runs/mcp-smoke/run-001', ...benchmarkEvidencePath.split('/'));
    await fs.mkdir(path.dirname(benchmarkEvidenceAbsolute), { recursive: true });
    const benchmarkEvidenceBytes = Buffer.from('MCP smoke test browser evidence placeholder');
    await fs.writeFile(benchmarkEvidenceAbsolute, benchmarkEvidenceBytes);
    const benchmarkEvidenceSha256 = crypto.createHash('sha256').update(benchmarkEvidenceBytes).digest('hex');
    await callTool(61, 'vexolith.benchmark.run.append', {
      benchmarkId: 'mcp-smoke', runId: 'run-001',
      event: { type: 'evidence.recorded', actor: 'smoke-test', payload: {
        evidence: [{ path: benchmarkEvidencePath, sha256: benchmarkEvidenceSha256 }]
      } }
    });
    await callTool(55, 'vexolith.benchmark.run.append', {
      benchmarkId: 'mcp-smoke', runId: 'run-001',
      event: { type: 'run.evaluated', actor: 'smoke-test', payload: { reportPath: 'evaluation/report.json' } }
    });
    await callTool(56, 'vexolith.benchmark.run.append', {
      benchmarkId: 'mcp-smoke', runId: 'run-001',
      event: { type: 'run.sealed', actor: 'smoke-test', payload: { immutableEvidence: true } }
    });
    const runVerified = await callTool(57, 'vexolith.benchmark.run.verify', { benchmarkId: 'mcp-smoke', runId: 'run-001' });
    assert.equal(runVerified.valid, true);
    assert.equal(runVerified.status, 'sealed');

    console.log('Vexolith MCP smoke test passed: 52 tools, persisted creative direction proposal/approval, Business Visual DNA lifecycle, creative-direction validation/approval, rendered-design conformance, immutable benchmark runs, design and release gates, and local worker readiness.');
  } finally {
    await new Promise(resolve => conformanceWebServer.close(() => resolve()));
    child.kill('SIGTERM');
    await new Promise(resolve => {
      if (child.exitCode !== null || child.signalCode !== null) return resolve();
      child.once('close', resolve);
      setTimeout(() => {
        child.kill('SIGKILL');
        resolve();
      }, 2000);
    });
    await fs.rm(projectRoot, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
