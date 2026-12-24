#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { RELEASE_GATES } = require('../packages/core');

const root = path.resolve(__dirname, '..');
const serverPath = path.join(root, 'mcp-server', 'index.js');
const projectRootPromise = fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-mcp-smoke-'));

async function main() {
  const projectRoot = await projectRootPromise;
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
    assert.equal(tools.length, 40, 'Expected 40 MCP tools');
    for (const name of [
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
      'vexolith.webgl.evaluate'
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

    const motionSystem = await callTool(33, 'vexolith.motion.system.recommend', {
      framework: 'react', vertical: 'developer-tool',
      purpose: 'explain the product and provide responsive interaction feedback',
      personality: ['precise','confident'], features: ['gesture'],
      intensity: 'balanced', reducedMotion: true,
      licensePolicy: 'permissive-only', productKind: 'agent-tool'
    });
    assert.equal(motionSystem.status, 'motion-system-blueprint-requires-design-review');
    assert.ok(motionSystem.tokens.durationMs.normal === 280);
    assert.equal(motionSystem.threeDRequirement.required, true);
    assert.ok(motionSystem.threeDStack.recommendations.some(item => item.id === 'three'));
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

    const threeStack = await callTool(34, 'vexolith.3d.stack.recommend', {
      framework: 'react', sceneIntent: 'product-showcase',
      complexity: 'moderate', assetType: 'procedural', features: []
    });
    assert.ok(threeStack.recommendations.some(item => item.id === 'three'));
    assert.ok(threeStack.recommendations.some(item => item.id === 'react-three-fiber'));
    assert.ok(threeStack.warnings.some(item => item.includes('native document scrolling')));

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
    const release = await callTool(23, 'vexolith.release.evaluate', { report: { gates } });
    assert.equal(release.release.productionReady, true);

    const nonVisualGates = { ...gates, threeDScene: {
      status: 'not_applicable',
      reason: 'This artifact is a local MCP server with no user-facing visual interface.'
    } };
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
    assert.ok(invalidVisualRelease.release.errors.some(error => error.includes('only when deliverableType is explicitly non_visual')));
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

    console.log('Vexolith MCP smoke test passed: 40 tools, persisted Business Visual DNA lifecycle, contextual palette, motion system and 3D stack recommendations, local visual audit registration, project listing/persistence, design contracts, release gates, distribution readiness, and local submission tracking.');
  } finally {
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
