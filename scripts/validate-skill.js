#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const errors = [];
const warnings = [];

function exists(relative) {
  const full = path.join(root, relative);
  const present = fs.existsSync(full);
  if (!present) errors.push('Missing required path: ' + relative);
  return present;
}

function read(relative) {
  const full = path.join(root, relative);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
}

function parseJson(relative) {
  try {
    return JSON.parse(read(relative));
  } catch (error) {
    errors.push('Invalid JSON at ' + relative + ': ' + error.message);
    return null;
  }
}

const skill = read('SKILL.md').replace(/\r\n/g, '\n');
if (!skill) errors.push('SKILL.md is missing');
if (!skill.startsWith('---\n')) errors.push('SKILL.md is missing YAML frontmatter');
const frontmatterEnd = skill.indexOf('\n---\n', 4);
if (frontmatterEnd < 0) {
  errors.push('SKILL.md frontmatter is not closed');
} else {
  const frontmatter = skill.slice(4, frontmatterEnd);
  for (const field of ['name', 'description', 'license']) {
    if (!new RegExp('^' + field + ':\\s*\\S', 'm').test(frontmatter)) {
      errors.push('SKILL.md frontmatter missing ' + field);
    }
  }
}

const headings = [
  '## Operating principles',
  '## Task routing',
  '## Workflow',
  '### 1. Brief and repository inspection',
  '### 2. Reference research',
  '### 3. Product strategy and positioning',
  '### 4. Creative direction and design system',
  '### 5. Information architecture and product architecture',
  '### 6. Motion and interaction design',
  '### 7. Implementation and engineering',
  '### 8. Verification and correction',
  '### 9. Production readiness',
  '### 10. Ecosystem and marketplace distribution — post-production only',
  '### 11. Handoff and resume',
  '## Quality gates'
];
for (const heading of headings) {
  if (!skill.includes(heading)) errors.push('SKILL.md missing required section: ' + heading);
}
const numberedWorkflowHeadings = [...skill.matchAll(/^### (\d+)\./gm)].map(match => Number(match[1]));
const expectedWorkflowNumbers = Array.from({ length: 11 }, (_, index) => index + 1);
if (JSON.stringify(numberedWorkflowHeadings) !== JSON.stringify(expectedWorkflowNumbers)) {
  errors.push('SKILL.md must contain exactly one numbered workflow heading for each phase 1–11 in order');
}

const requiredPaths = [
  'knowledge/reference-priority.yaml',
  'knowledge/verticals/agency.yaml',
  'knowledge/verticals/freelancer.yaml',
  'knowledge/verticals/saas.yaml',
  'knowledge/verticals/paas.yaml',
  'knowledge/verticals/developer-tool.yaml',
  'knowledge/verticals/fashion.yaml',
  'knowledge/verticals/restaurant.yaml',
  'knowledge/verticals/custom.yaml',
  'knowledge/verticals/real-estate.yaml',
  'knowledge/business-visual-dna/system.md',
  'knowledge/business-visual-dna/vertical-matrix.json',
  'knowledge/business-visual-dna/experience-archetypes.json',
  'knowledge/design-brain/vertical-playbooks.json',
  'packages/core/design-brain.js',
  'packages/core/visual-critic.js',
  'packages/core/test/design-brain.test.js',
  'packages/core/test/visual-critic.test.js',
  'benchmarks/briefs/vertical-design-suite.json',
  'knowledge/business-visual-dna/research-protocol.md',
  'knowledge/business-visual-dna/reference-cases/motionsites-food-and-property.md',
  'knowledge/design-workflow/benchmark-and-approval.md',
  'knowledge/design-workflow/reference-research.md',
  'packages/core/creative-directions.js',
  'packages/core/benchmark-runs.js',
  'packages/core/design-conformance.js',
  'packages/core/test/creative-directions.test.js',
  'packages/core/test/benchmark-runs.test.js',
  'packages/core/test/design-conformance.test.js',
  'benchmarks/runs/restaurant-website/run-001-glm-5.3-baseline/manifest.json',
  'benchmarks/runs/restaurant-website/run-001-glm-5.3-baseline/evidence/evidence-index.json',
  'knowledge/motion/patterns.yaml',
  'knowledge/motion/catalog.md',
  'knowledge/motion/implementation-recipes.md',
  'knowledge/motion/system.md',
  'knowledge/motion/research-and-inspiration.md',
  'knowledge/motion/library-registry.json',
  'knowledge/3d/scene-architecture.md',
  'knowledge/design-system/color-intelligence.md',
  'knowledge/design-system/visual-catalog.json',
  'knowledge/visual-craft/acceptance.md',
  'knowledge/marketplace/targets.json',
  'packages/core/design-contracts.js',
  'packages/core/visual-system.js',
  'packages/core/motion-architecture.js',
  'packages/core/test/motion-architecture.test.js',
  'packages/core/test/visual-system.test.js',
  'packages/core/distribution-policy.js',
  'packages/core/test/design-contracts.test.js',
  'packages/core/test/distribution-policy.test.js',
  'reference-engine/capture.js',
  'reference-engine/local-audit.js',
  'mcp-server/index.js',
  'scripts/mcp-smoke-test.js',
  'scripts/visual-audit-smoke-test.js'
];
for (const relative of requiredPaths) exists(relative);

for (const [label, marker] of [
  ['OpenRouter-first research', 'OpenRouter Universe'],
  ['Awwwards research', 'Awwwards'],
  ['Landing Love research', 'Landing Love'],
  ['evidence-backed production gate', 'vexolith.release.evaluate'],
  ['post-production marketplace route', 'vexolith.distribution.readiness'],
  ['owner discovery checkpoint', 'conduct a short owner-discovery checkpoint'],
  ['explicit creative-direction approval', 'I APPROVE VEXOLITH DIRECTION'],
  ['Design Brain plan compiler', 'vexolith.design-brain.plan'],
  ['independent evidence-backed visual critic', 'vexolith.visual-critic.evaluate'],
  ['task-selected visual medium', 'Three.js is a first-class'],
  ['isolated benchmark protocol', 'A benchmark run is a new experiment'],
  ['no fabricated official marketplace status', 'Never mark a submission as submitted, approved, or published']
]) {
  if (!skill.includes(marker)) errors.push('SKILL.md missing ' + label);
}

const targets = parseJson('knowledge/marketplace/targets.json');
if (targets) {
  if (!Array.isArray(targets.targets) || targets.targets.length < 10) {
    errors.push('Marketplace registry must contain at least 10 distribution targets');
  } else {
    const ids = new Set();
    for (const target of targets.targets) {
      if (!target.id || ids.has(target.id)) errors.push('Marketplace target IDs must be unique');
      ids.add(target.id);
      if (!target.name || !target.routeType || !target.routeSummary || !Array.isArray(target.requiredChecks)) {
        errors.push('Marketplace target is missing required metadata: ' + (target.id || 'unnamed'));
      }
      if (!/^https:\/\//.test(target.submissionUrl || '')) {
        errors.push('Marketplace submission URL must be HTTPS: ' + (target.id || 'unnamed'));
      }
    }
  }
}

const assetManifest = parseJson('assets/manifest.json');
if (assetManifest) {
  if (!Array.isArray(assetManifest.assets)) {
    errors.push('Asset manifest must contain an assets array');
  } else {
    for (const asset of assetManifest.assets) {
      if (!asset.path || !exists(asset.path)) errors.push('Asset manifest path is missing: ' + (asset.path || 'unnamed'));
    }
  }
}

const verticalMatrix = parseJson('knowledge/business-visual-dna/vertical-matrix.json');
if (verticalMatrix) {
  const entries = verticalMatrix.verticals;
  if (!Array.isArray(entries) || entries.length !== 20) {
    errors.push('Business Visual DNA matrix must contain exactly 20 vertical families');
  } else {
    const ids = new Set();
    for (const item of entries) {
      if (!item.id || ids.has(item.id)) errors.push('Business vertical IDs must be present and unique');
      ids.add(item.id);
      for (const field of ['subverticals', 'primaryConversions', 'visitorQuestions', 'evidenceTargets', 'threeDSceneIntents', 'avoid']) {
        if (!Array.isArray(item[field]) || item[field].length === 0) {
          errors.push('Business vertical ' + (item.id || 'unnamed') + ' must define a non-empty ' + field);
        }
      }
    }
  }
}
const designPlaybooks = parseJson('knowledge/design-brain/vertical-playbooks.json');
const verticalSuite = parseJson('benchmarks/briefs/vertical-design-suite.json');
if (verticalMatrix && designPlaybooks) {
  const matrixEntries = verticalMatrix.verticals || [];
  const expectedSubverticals = matrixEntries.reduce((sum, item) => sum + (Array.isArray(item.subverticals) ? item.subverticals.length : 0), 0);
  const playbookEntries = designPlaybooks.playbooks || {};
  if (Object.keys(playbookEntries).length !== matrixEntries.length) errors.push('Design Brain must provide one parent playbook for every registered vertical');
  for (const vertical of matrixEntries) {
    const playbook = playbookEntries[vertical.id];
    if (!playbook) { errors.push('Design Brain is missing parent playbook: ' + vertical.id); continue; }
    const requiredPlaybookFields = ['visitorPriorities','visualGrammar','narrative','interactions','conversion','trust','mobile','avoid','research'];
    for (const field of requiredPlaybookFields) {
      const entries = playbook[field];
      if (!Array.isArray(entries) || entries.length < 1 || entries.some(item => typeof item !== 'string' || !item.trim())) {
        errors.push('Design Brain playbook ' + vertical.id + ' needs a non-empty, readable ' + field + ' list');
      }
    }
    for (const field of ['visitorPriorities','conversion','research','avoid']) {
      if (Array.isArray(playbook[field]) && playbook[field].length < 2) {
        errors.push('Design Brain playbook ' + vertical.id + ' must provide at least two distinct ' + field + ' decisions');
      }
    }
  }
  if (!designPlaybooks.subverticalProfiles || Object.keys(designPlaybooks.subverticalProfiles).length !== 11) {
    errors.push('Design Brain must contain 11 specialised food-and-beverage subvertical profiles');
  }
  if (verticalSuite) {
    const cases = verticalSuite.cases || [];
    if (verticalSuite.verticalCount !== matrixEntries.length || verticalSuite.subverticalCount !== expectedSubverticals || cases.length !== expectedSubverticals) {
      errors.push('Vertical design benchmark must cover every registered subvertical (expected ' + expectedSubverticals + ')');
    }
    const keys = new Set();
    for (const item of cases) {
      const key = item.verticalId + '/' + item.subvertical;
      if (!item.id || keys.has(key)) errors.push('Vertical design benchmark IDs/subvertical pairs must be present and unique');
      keys.add(key);
      if (!matrixEntries.some(v => v.id === item.verticalId && v.subverticals.includes(item.subvertical))) errors.push('Benchmark case is not in the canonical vertical matrix: ' + key);
      for (const field of ['prompt','profileStatus','expectedVisitorPriorities','requiredEvidence']) {
        if (!item[field] || (Array.isArray(item[field]) && !item[field].length)) errors.push('Benchmark case ' + key + ' is missing ' + field);
      }
    }
  }
}
if (/Three\.js is mandatory for every|Three\.js scene is mandatory for every/.test(skill)) {
  errors.push('SKILL.md must not impose a universal Three.js renderer requirement');
}
const dnaSchema = parseJson('knowledge/business-visual-dna/schema.json');
if (dnaSchema) {
  const conditionText = JSON.stringify(dnaSchema.allOf || []);
  if (!conditionText.includes('"const":"live-3d"') ||
      !conditionText.includes('"const":"not_applicable"') ||
      !conditionText.includes('notApplicableReason') ||
      !conditionText.includes('performanceBudget')) {
    errors.push('Business Visual DNA JSON Schema must condition ready scene requirements on the selected visual medium');
  }
}
const archetypeRegistry = parseJson('knowledge/business-visual-dna/experience-archetypes.json');
if (archetypeRegistry) {
  const entries = archetypeRegistry.archetypes;
  if (!Array.isArray(entries) || entries.length !== 12) {
    errors.push('Experience archetype registry must contain exactly 12 archetypes');
  } else {
    const ids = new Set();
    for (const item of entries) {
      if (!item.id || ids.has(item.id)) errors.push('Experience archetype IDs must be present and unique');
      ids.add(item.id);
      for (const field of ['label', 'visitorJob']) {
        if (typeof item[field] !== 'string' || !item[field].trim()) errors.push('Archetype ' + (item.id || 'unnamed') + ' is missing ' + field);
      }
      for (const field of ['triggers', 'threeDGrammar', 'bestFor', 'conversionPatterns', 'risks']) {
        if (!Array.isArray(item[field]) || item[field].length === 0) errors.push('Archetype ' + (item.id || 'unnamed') + ' must define ' + field);
      }
    }
  }
}

const visualCatalog = parseJson('knowledge/design-system/visual-catalog.json');
const motionRegistry = parseJson('knowledge/motion/library-registry.json');
if (motionRegistry) {
  const verifiedDateParts = String(motionRegistry.verifiedOn || '').split('-');
  const verifiedDate = new Date(String(motionRegistry.verifiedOn || '') + 'T00:00:00.000Z');
  if (verifiedDateParts.length !== 3 || verifiedDateParts[0].length !== 4 || verifiedDateParts[1].length !== 2 || verifiedDateParts[2].length !== 2 || Number.isNaN(verifiedDate.getTime()) || verifiedDate.toISOString().slice(0, 10) !== motionRegistry.verifiedOn) errors.push('Motion library registry needs a verifiedOn ISO date');
  const libraryIds = new Set();
  for (const library of motionRegistry.libraries || []) {
    if (!library.id || libraryIds.has(library.id)) errors.push('Motion library IDs must be present and unique');
    libraryIds.add(library.id);
    for (const field of ['frameworks', 'capabilities']) {
      if (!Array.isArray(library[field]) || !library[field].length) errors.push('Motion library ' + (library.id || 'unnamed') + ' must define ' + field);
    }
    if (!Array.isArray(library.packages) || (!library.packages.length && library.distribution !== 'copy-source')) {
      errors.push('Motion library ' + (library.id || 'unnamed') + ' must define npm packages or an explicit copy-source distribution mode');
    }
    for (const field of ['homepage', 'repository', 'docs']) {
      if (!String(library[field] || '').startsWith('https://')) errors.push('Motion library ' + library.id + ' needs an HTTPS ' + field + ' URL');
    }
    if (!library.license || !library.license.id || !['permissive', 'custom-free-commercial', 'copyleft', 'restricted-commercial'].includes(library.license.class) || typeof library.license.freeCommercial !== 'boolean') {
      errors.push('Motion library ' + library.id + ' has an incomplete license decision');
    }
  }
  const sourceIds = new Set();
  for (const source of motionRegistry.inspirationSources || []) {
    if (!source.id || sourceIds.has(source.id)) errors.push('Motion inspiration source IDs must be present and unique');
    sourceIds.add(source.id);
    if (!String(source.url || '').startsWith('https://')) errors.push('Motion inspiration source ' + source.id + ' needs an HTTPS URL');
  }
  if (!Array.isArray(motionRegistry.libraries) || motionRegistry.libraries.length < 14) errors.push('Motion library registry must contain at least 14 entries');
  if (!Array.isArray(motionRegistry.inspirationSources) || motionRegistry.inspirationSources.length < 8) errors.push('Motion inspiration registry must contain at least 8 sources');
  const reactBits = motionRegistry.libraries.find(item => item.id === 'react-bits');
  if (!reactBits || reactBits.license?.class !== 'restricted-commercial') errors.push('React Bits Commons Clause restriction must be recorded');
  const gsap = motionRegistry.libraries.find(item => item.id === 'gsap');
  if (!gsap || gsap.license?.class !== 'custom-free-commercial') errors.push('GSAP custom license classification is missing');
}

if (visualCatalog) {
  if (!Array.isArray(visualCatalog.palettes) || visualCatalog.palettes.length < 10) errors.push('Visual catalog must contain at least 10 palette directions');
  if (!Array.isArray(visualCatalog.motion) || visualCatalog.motion.length < 80) errors.push('Visual catalog must contain at least 80 motion patterns');
  if (!Array.isArray(visualCatalog.easingFunctions) || visualCatalog.easingFunctions.length < 8) errors.push('Visual catalog must define easing functions');
  for (const [label, entries] of [['palette', visualCatalog.palettes], ['motion pattern', visualCatalog.motion], ['easing function', visualCatalog.easingFunctions]]) {
    const ids = (entries || []).map(item => item.id);
    if (ids.some(id => !id) || new Set(ids).size !== ids.length) errors.push('Visual catalog ' + label + ' IDs must be present and unique');
  }
  const supportedImplementations = new Set(['canvas', 'css', 'css-scroll-timeline', 'css-sticky', 'javascript', 'motion', 'svg', 'threejs', 'view-transitions', 'web-animations']);
  for (const pattern of visualCatalog.motion || []) {
    if (!Array.isArray(pattern.trigger) || !pattern.trigger.length || !Array.isArray(pattern.implementation) || !pattern.implementation.length) {
      errors.push('Motion pattern ' + (pattern.id || 'unnamed') + ' needs trigger and implementation arrays');
    }
    for (const implementation of pattern.implementation || []) {
      if (!supportedImplementations.has(implementation)) errors.push('Motion pattern ' + pattern.id + ' references unregistered implementation: ' + implementation);
    }
  }
}

for (const [label, marker] of [
  ['task-selected visual medium', 'Choose the visual medium from the business experience'],
  ['Design Brain vertical playbooks', 'knowledge/design-brain/vertical-playbooks.json'],
  ['Visual Critic', 'vexolith.visual-critic.evaluate'],
  ['business category inference', 'vertical-matrix.json'],
  ['experience archetype selection', 'experience-archetypes.json'],
  ['video decomposition protocol', 'video decomposition']
]) {
  if (!skill.includes(marker)) errors.push('SKILL.md missing ' + label);
}
const visualCraft = read('knowledge/visual-craft/acceptance.md');
const motionSystem = read('knowledge/motion/system.md');
const visualSystemCode = read('packages/core/visual-system.js');
if (!visualCraft.includes('Three.js is not universal')) {
  errors.push('Visual craft acceptance must make the selected-medium policy explicit');
}
const motionArchitecture = read('packages/core/motion-architecture.js');
const designBrain = read('packages/core/design-brain.js');
if (motionArchitecture.includes("input.visualMedium || (input.requires3D === true ? 'live-3d'")) {
  errors.push('Legacy requires3D input must not bypass the explicit visual-medium decision');
}
if (!visualSystemCode.includes('Select live Three.js only when spatial explanation')) {
  errors.push('Visual medium recommendation must be task-selected, not universally 3D');
}
if (!motionSystem.includes('Only include a live Three.js scene specification when the approved medium is live-3d')) {
  errors.push('Motion system must condition Three.js scene architecture on the approved visual medium');
}
const visualDna = read('knowledge/business-visual-dna/system.md');
if (!visualDna.includes('Evidence-led visual-medium principle')) errors.push('Business Visual DNA must define the task-selected visual-medium principle');
const sceneGuide = read('knowledge/3d/scene-architecture.md');
if (!sceneGuide.includes('only when the approved visual-medium decision selects live-3d')) {
  errors.push('3D scene architecture guide must apply only to approved live-3D work');
}

for (const [label, marker] of [
  ['creative direction comparison and explicit owner approval', 'vexolith.creative-direction.approve'],
  ['rendered design conformance review', 'vexolith.design-conformance.evaluate'],
  ['isolated benchmark run lifecycle', 'vexolith.benchmark.run.create'],
  ['independent reviewer rule', 'reviewer must'],
  ['fresh project per benchmark run', 'never copy the previous run']
]) {
  if (!skill.toLowerCase().includes(marker.toLowerCase())) errors.push('SKILL.md missing ' + label);
}

if (!skill.includes('business-visual-dna.json') || !skill.includes('MCP lifecycle') || !skill.includes('docs/vexolith/<projectId>/business-visual-dna.json')) {
  errors.push('Skill must require a persisted Business Visual DNA artifact and documented project-scoped lifecycle before implementation');
}

const coreContracts = require('../packages/core/contracts');
const expectedWorkflowPhases = ['brief', 'research', 'strategy', 'design', 'architecture', 'motion', 'implementation', 'verification', 'production', 'distribution', 'handoff'];
if (coreContracts.SCHEMA_VERSION !== 2) errors.push('Project contract schema must be version 2');
if (JSON.stringify(coreContracts.PHASES) !== JSON.stringify(expectedWorkflowPhases)) {
  errors.push('Core project phases must match the documented 11-phase workflow order');
}
if (typeof coreContracts.migrateProject !== 'function') errors.push('Project contract must migrate legacy v1 state');
const rootPackage = parseJson('package.json');
if (rootPackage && rootPackage.version !== '2.5.0-alpha.1') {
  errors.push('Root package version does not match the skill version');
}

for (const sourceManifestPath of [
  'distribution/templates/antigravity/.antigravity-plugin/plugin.json',
  'distribution/templates/claude/.claude-plugin/plugin.json',
  'distribution/templates/cursor/.cursor-plugin/plugin.json',
  'distribution/templates/gemini-cli/gemini-extension.json',
  'distribution/templates/openai-skills/plugin.json'
]) {
  const sourceManifest = parseJson(sourceManifestPath);
  if (rootPackage && sourceManifest && sourceManifest.version !== rootPackage.version) {
    errors.push(sourceManifestPath + ' version does not match the root package version');
  }
}

const apmManifest = read('apm.yml');
if (rootPackage && apmManifest) {
  const apmVersionLine = apmManifest.split(/\r?\n/).find(line => line.trim().startsWith('version:'));
  const apmVersion = apmVersionLine ? apmVersionLine.replace(/^version:\s*/, '').replace(/^["']|["']$/g, '') : null;
  if (apmVersion !== rootPackage.version) errors.push('apm.yml version does not match the root package version');
  const apmToolNames = [...apmManifest.matchAll(/^\s+- id:\s*(vexolith\.[\w.-]+)/gm)].map(match => match[1]);
  const mcpSource = read('mcp-server/index.js') || '';
  const mcpToolNames = [...mcpSource.matchAll(/name: '(vexolith\.[^']+)'/g)].map(match => match[1]);
  if (new Set(apmToolNames).size !== apmToolNames.length) errors.push('apm.yml contains duplicate MCP tool IDs');
  if (JSON.stringify(apmToolNames) !== JSON.stringify(mcpToolNames)) {
    errors.push('apm.yml MCP tool inventory must exactly match mcp-server/index.js in declared order');
  }
}

for (const manifestPath of ['.claude-plugin/plugin.json', '.claude-plugin/marketplace.json']) {
  const manifest = parseJson(manifestPath);
  if (rootPackage && manifest && manifest.version !== rootPackage.version) {
    errors.push(manifestPath + ' version does not match the root package version');
  }
  if (manifest && !Array.isArray(manifest.mcp?.tools)) {
    errors.push(manifestPath + ' must list its MCP tools');
  }
}
const opencodePackage = parseJson('distribution/templates/opencode/package.json');
if (rootPackage && opencodePackage && opencodePackage.version !== rootPackage.version) {
  errors.push('OpenCode plugin package version does not match the root package version');
}
const mcpPackage = parseJson('mcp-server/package.json');
const mcpLock = parseJson('mcp-server/package-lock.json');
if (rootPackage && mcpPackage && mcpPackage.version !== rootPackage.version) {
  errors.push('MCP package version does not match the root package version');
}
if (rootPackage && mcpLock && mcpLock.version !== rootPackage.version) {
  errors.push('MCP lockfile version does not match the root package version');
}

const agentSupport = parseJson('distribution/agent-support.json');
const installerAdapters = require('./installer-core').AGENTS;
if (agentSupport) {
  const registryIds = new Set((agentSupport.agents || []).map(agent => agent.id));
  const adapterIds = new Set(installerAdapters.map(agent => agent.id));
  for (const id of adapterIds) if (!registryIds.has(id)) errors.push('Agent support registry is missing implementation adapter: ' + id);
  for (const id of registryIds) if (!adapterIds.has(id)) errors.push('Agent support registry advertises an unimplemented adapter: ' + id);
  for (const adapter of installerAdapters) {
    const registry = (agentSupport.agents || []).find(agent => agent.id === adapter.id);
    if (!registry) continue;
    const registryPaths = (registry.skillPaths || []).map(value => (value.startsWith('~/') ? value.slice(2) : value));
    const implementationPaths = adapter.skillPaths || [];
    if (JSON.stringify(registryPaths) !== JSON.stringify(implementationPaths)) {
      errors.push('Agent skill paths disagree between registry and installer for ' + adapter.id);
    }
    const registryProjectPaths = (registry.projectSkillPaths || []).map(value => value.startsWith('./') ? value.slice(2) : value);
    const implementationProjectPaths = adapter.projectSkillPaths || [];
    if (JSON.stringify(registryProjectPaths) !== JSON.stringify(implementationProjectPaths)) {
      errors.push('Agent project skill paths disagree between registry and installer for ' + adapter.id);
    }
  }
  if (rootPackage && agentSupport.version !== rootPackage.version) {
    errors.push('Agent support registry version does not match the root package version');
  }
  if (!Array.isArray(agentSupport.agents) || agentSupport.agents.length < 8) {
    errors.push('Agent support registry must describe at least eight native adapters');
  }
  const agentIds = new Set((agentSupport.agents || []).map(agent => agent.id));
  for (const required of ['claude-code', 'codex', 'opencode', 'cursor', 'cline', 'qwen-code', 'antigravity', 'gemini-cli', 'vscode-copilot', 'windsurf']) {
    if (!agentIds.has(required)) errors.push('Agent support registry is missing adapter: ' + required);
  }
  if (!agentSupport.canonicalSkill?.globalPath || !agentSupport.genericFallback?.mcpConfigShape) {
    errors.push('Agent support registry must define canonical skill and generic MCP fallbacks');
  }
}
if (!rootPackage?.bin?.vexolith || rootPackage.bin.vexolith !== 'scripts/cli.js') {
  errors.push('Root package must expose the universal vexolith CLI binary');
}
for (const requiredFile of ['scripts/cli.js', 'scripts/installer-core.js', 'scripts/mcp-healthcheck.js']) {
  if (!rootPackage?.files?.some(entry => requiredFile.startsWith((entry.endsWith('/') ? entry.slice(0, -1) : entry) + '/') || entry === requiredFile)) {
    errors.push('Root package files allowlist is missing ' + requiredFile);
  }
}

const mcpSource = read('mcp-server/index.js');
const motionToolStart = mcpSource.indexOf("name: 'vexolith.motion.system.recommend'");
const motionToolEnd = mcpSource.indexOf("name: 'vexolith.3d.stack.recommend'", motionToolStart);
const motionToolSchema = motionToolStart >= 0 && motionToolEnd > motionToolStart
  ? mcpSource.slice(motionToolStart, motionToolEnd)
  : '';
if (!motionToolSchema.includes('hasVisualAnimationBuilder')) {
  errors.push('Motion system MCP input must declare the GSAP visual animation builder license context');
}
if (motionToolSchema.includes('framer-motion') || motionToolSchema.includes('react-spring')) {
  errors.push('Motion system MCP input must not advertise legacy/unregistered React motion engines');
}
const releaseToolStart = mcpSource.indexOf("name: 'vexolith.release.evaluate'");
const releaseToolEnd = mcpSource.indexOf("name: 'vexolith.distribution.targets'", releaseToolStart);
const releaseToolSchema = releaseToolStart >= 0 && releaseToolEnd > releaseToolStart
  ? mcpSource.slice(releaseToolStart, releaseToolEnd)
  : '';
for (const field of ['visualMedium', 'performanceBudget', 'startupMs', 'gpuMemoryMB', 'maxDpr', 'drawCalls', 'assetWeightMB']) {
  if (!releaseToolSchema.includes(field)) errors.push('Release MCP schema must expose the selected visual-medium and GPU-budget contract: ' + field);
}
const threeDToolStart = mcpSource.indexOf("name: 'vexolith.3d.stack.recommend'");
const threeDToolEnd = mcpSource.indexOf("name: 'vexolith.design.contrast'", threeDToolStart);
const threeDToolSchema = threeDToolStart >= 0 && threeDToolEnd > threeDToolStart
  ? mcpSource.slice(threeDToolStart, threeDToolEnd)
  : '';
for (const field of ['projectId', 'version', 'visualMedium']) {
  if (!threeDToolSchema.includes(field)) errors.push('Three.js stack recommendation must require approved-project visual-medium context: ' + field);
}
const criticCore = read('packages/core/visual-critic.js');
if (!criticCore.includes('viewportDimensionsMatch') || !criticCore.includes('do not match the required') || !criticCore.includes('zlib.inflateSync') || !criticCore.includes('actualCrc !== expectedCrc')) {
  errors.push('Visual critic must verify genuine PNG chunk CRCs, decoded scanlines and viewport dimensions');
}
if (!designBrain.includes('validateSubverticalResearch') || !designBrain.includes('research-validated')) {
  errors.push('Unprofiled subverticals must be able to reach research-validated through structured evidence');
}
if (!mcpSource.includes('verifyEvidenceFile(projectStore.projectRoot, record.artifactPath, record.sha256)')) {
  errors.push('Design Brain MCP must verify project-local evidence artifacts and SHA-256 before compiling a plan');
}
if (!mcpSource.includes('persisted ready Business Visual DNA does not select live-3d')) {
  errors.push('Three.js stack recommendation must verify the persisted ready Business Visual DNA medium');
}
const motionRecommendStart = mcpSource.indexOf("name: 'vexolith.motion.recommend'");
const motionRecommendEnd = mcpSource.indexOf("name: 'vexolith.design.catalog'", motionRecommendStart);
const motionRecommendSchema = motionRecommendStart >= 0 && motionRecommendEnd > motionRecommendStart
  ? mcpSource.slice(motionRecommendStart, motionRecommendEnd)
  : '';
if (motionRecommendSchema.includes('framer-motion') || motionRecommendSchema.includes('react-spring')) {
  errors.push('Motion pattern MCP input must not advertise removed React motion engine identifiers');
}

const toolCount = [...mcpSource.matchAll(/^\s*name: '(vexolith\.[^']+)'/gm)].length;
if (toolCount !== 49) errors.push('Expected 49 MCP tools, found ' + toolCount);
if (!mcpSource.includes('49 tools')) errors.push('MCP startup tool inventory message is stale');

if (skill.includes('Prime N Tech')) warnings.push('Legacy Prime N Tech benchmark text still appears in the skill');

if (errors.length) {
  console.error('Vexolith validation failed:');
  errors.forEach(error => console.error(' - ' + error));
  process.exit(1);
}
warnings.forEach(warning => console.warn('WARNING: ' + warning));
console.log('Vexolith skill, Business Visual DNA, 20 verticals, 12 archetypes, 49-tool MCP inventory, versioned plugin manifests, and marketplace registry validated.');
