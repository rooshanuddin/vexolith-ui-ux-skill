/**
 * Vexolith MCP Server
 * Exposes Vexolith Spatial UI/UX design capabilities as MCP tools.
 * Compatible with Claude Desktop, OpenCode, Cursor, and any MCP-compatible host.
 *
 * UNIQUE FEATURES:
 * 1. Design Genome Engine — treats design tokens as evolvable genes
 * 2. Brand Kit Federation — every harness gets its own brand kit; genomes inherit brand colors
 * 3. Cross-harness federation — install once, federate everywhere
 */

const { Server } = require('@modelcontextprotocol/sdk/server');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const nodeFs = require('node:fs');
const nodePath = require('node:path');
const { JsonlWorkerClient } = require('../packages/core/worker-client');
const { createGene, createGenome, mutateGenome, breedGenomes, scoreFitness } = require('../design-genome/engine/genome');
const z = require('zod');
const { ProjectStore, transitionProject, addReference, recordSubmission, addDecision, createBusinessVisualDNA, resolveBusinessTaxonomy, validateBusinessVisualDNA, getVerticalPolicy, evaluateWebGLNeed, evaluateContrast, validateTokenSystem, validatePageArchitecture, validateMotionPlan, evaluateReleaseReadiness, getDistributionTargets, evaluateDistributionReadiness, verifyEvidenceFile, PHASES, VERTICALS, getDesignPlaybook, buildDesignBrainPlan, listDesignBrainCatalog, evaluateVisualQuality } = require('../packages/core');
const projectStore = new ProjectStore(process.env.VEXOLITH_PROJECT_ROOT || process.cwd());

const workerSystemEnvKeys = [
  'PATH', 'Path', 'PATHEXT', 'SystemRoot', 'WINDIR',
  'HOME', 'USERPROFILE', 'TMP', 'TEMP', 'ComSpec',
  'LD_LIBRARY_PATH', 'DYLD_LIBRARY_PATH',
  'SSL_CERT_FILE', 'SSL_CERT_DIR',
  'HTTPS_PROXY', 'HTTP_PROXY', 'NO_PROXY',
  'https_proxy', 'http_proxy', 'no_proxy',
  'LANG', 'LC_ALL', 'LC_CTYPE'
];
const workerSystemEnv = Object.fromEntries(
  workerSystemEnvKeys
    .filter(key => process.env[key] !== undefined)
    .map(key => [key, process.env[key]])
);
const providerEnv = Object.fromEntries(
  ['VEXOLITH_AI_API_KEY', 'VEXOLITH_AI_MODEL', 'VEXOLITH_AI_BASE_URL', 'VEXOLITH_AI_TIMEOUT_SECONDS']
    .filter(key => process.env[key] !== undefined)
    .map(key => [key, process.env[key]])
);

const rustBinaryName = process.platform === 'win32' ? 'vexolith-engine.exe' : 'vexolith-engine';
const rustBinaryCandidate = nodePath.join(__dirname, '..', 'rust', 'target', 'release', rustBinaryName);
const rustEngine = new JsonlWorkerClient({
  name: 'Vexolith Rust engine',
  command: process.env.VEXOLITH_RUST_ENGINE || (nodeFs.existsSync(rustBinaryCandidate) ? rustBinaryCandidate : null),
  cwd: projectStore.projectRoot,
  inheritEnv: false,
  env: { ...workerSystemEnv, VEXOLITH_PROJECT_ROOT: projectStore.projectRoot }
});
const pythonSourceRoot = nodePath.join(__dirname, '..', 'python', 'src');
const pythonEngine = new JsonlWorkerClient({
  name: 'Vexolith Python intelligence worker',
  command: process.env.VEXOLITH_PYTHON || (process.platform === 'win32' ? 'python' : 'python3'),
  args: ['-m', 'vexolith_intelligence'],
  cwd: projectStore.projectRoot,
  inheritEnv: false,
  env: {
    ...workerSystemEnv,
    ...providerEnv,
    VEXOLITH_PROJECT_ROOT: projectStore.projectRoot,
    VEXOLITH_CONTRACTS_DIR: nodePath.join(__dirname, '..', 'contracts', 'schemas'),
    PYTHONPATH: [pythonSourceRoot, process.env.PYTHONPATH].filter(Boolean).join(nodePath.delimiter)
  },
  timeoutMs: 120000
});
const { captureReference } = require('../reference-engine/capture');
const { auditLocalPage } = require('../reference-engine/local-audit');
const { recommendPalettes, recommendMotion, listVisualCatalog } = require('../packages/core/visual-system');
const { recommendMotionStack, recommend3DStack, recommendMotionSystem, listMotionLibraries } = require('../packages/core/motion-architecture');
const businessVerticalMatrix = require('../knowledge/business-visual-dna/vertical-matrix.json');
const experienceArchetypes = require('../knowledge/business-visual-dna/experience-archetypes.json');
const { BenchmarkRunStore } = require('../packages/core/benchmark-runs');
const { validateCreativeDirectionSet, approveCreativeDirectionSet, savePresentedCreativeDirectionSet, loadPresentedCreativeDirectionSet, loadApprovedCreativeDirectionSet, saveApprovedCreativeDirectionSet, readReadyBusinessVisualDNAArtifact } = require('../packages/core/creative-directions');
const { validateDesignConformance } = require('../packages/core/design-conformance');
const benchmarkRunStore = new BenchmarkRunStore(process.env.VEXOLITH_PROJECT_ROOT || process.cwd());

// ============================================================================
// Brand Kit Registry — every harness gets its own brand kit
// ============================================================================

const brandKitRegistry = new Map(); // harnessId -> BrandKit

const DEFAULT_BRAND_KIT = {
  primaryColor: '#00f2ff',
  secondaryColor: '#7000ff',
  accentColor: '#8300e9',
  bgColor: '#050507',
  surfaceColor: '#0f172a',
  textPrimary: '#ffffff',
  textSecondary: '#c8c8b3',
  fontDisplay: 'Space Grotesk',
  fontBody: 'Inter',
  radius: 16,
  motionDuration: 400,
};

function getBrandKit(harnessId) {
  if (!brandKitRegistry.has(harnessId)) {
    brandKitRegistry.set(harnessId, { ...DEFAULT_BRAND_KIT });
  }
  return brandKitRegistry.get(harnessId);
}

function setBrandKit(harnessId, brandKit) {
  const existing = brandKitRegistry.get(harnessId) || { ...DEFAULT_BRAND_KIT };
  brandKitRegistry.set(harnessId, { ...existing, ...brandKit });
  return brandKitRegistry.get(harnessId);
}

function brandKitToCSS(bk) {
  return `
:root {
  --bg-canvas: ${bk.bgColor};
  --bg-surface: ${bk.surfaceColor};
  --bg-elevated: rgba(20, 20, 28, 0.7);
  --glass: rgba(255, 255, 255, 0.03);
  --glass-border: rgba(255, 255, 255, 0.08);
  --text-primary: ${bk.textPrimary};
  --text-secondary: ${bk.textSecondary};
  --text-muted: #6b6b76;
  --accent-cta: ${bk.primaryColor};
  --accent-cta-hover: ${bk.secondaryColor};
  --accent-glow: rgba(${hexToRgb(bk.primaryColor).r}, ${hexToRgb(bk.primaryColor).g}, ${hexToRgb(bk.primaryColor).b}, 0.25);
  --gradient-start: ${bk.primaryColor};
  --gradient-mid: ${bk.secondaryColor};
  --gradient-end: ${bk.accentColor};
  --font-display: ${bk.fontDisplay};
  --font-body: ${bk.fontBody};
  --radius: ${bk.radius}px;
  --shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
  --transition: all ${bk.motionDuration}ms cubic-bezier(0.23, 1, 0.32, 1);
}`;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const padded = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  return {
    r: parseInt(padded.slice(0, 2), 16),
    g: parseInt(padded.slice(2, 4), 16),
    b: parseInt(padded.slice(4, 6), 16),
  };
}

// ============================================================================
// In-memory federation registry
// ============================================================================

const federationRegistry = {
  harnesses: new Map(),
  skills: new Map(),
  version: require('./package.json').version,
};

function registerHarness(harnessId, harnessName, version = '1.0.0') {
  if (!federationRegistry.harnesses.has(harnessId)) {
    federationRegistry.harnesses.set(harnessId, {
      id: harnessId,
      name: harnessName,
      version,
      installedAt: new Date().toISOString(),
      skills: new Set(),
      mcpTools: new Set(),
      brandKit: null,
    });
  }
  return federationRegistry.harnesses.get(harnessId);
}

function registerSkillUsage(skillId, skillName, harnessId) {
  let skill = federationRegistry.skills.get(skillId);
  if (!skill) {
    skill = { id: skillId, name: skillName, harnesses: new Set(), lastSync: new Date().toISOString() };
    federationRegistry.skills.set(skillId, skill);
  }
  skill.harnesses.add(harnessId);
  skill.lastSync = new Date().toISOString();
  const harness = federationRegistry.harnesses.get(harnessId);
  if (harness) harness.skills.add(skillId);
  return skill;
}

// ============================================================================
// Tool implementations
// ============================================================================

function vexolithStrategy(args) {
  const { product, audience, problem, objective, cta } = args;
  return {
    content: [{
      type: 'text',
      text: `# Vexolith Strategy\n\n## Product\n${product}\n\n## Audience\n${audience}\n\n## User Problem\n${problem}\n\n## Business Objective\n${objective}\n\n## Primary Conversion Action\n${cta}\n\n## Journey\nHook → Understand → Explore → Verify → Convert\n\n**Status:** Ready for Pattern Research stage.\n**Next:** vexolith.reference\n`
    }]
  };
}

function vexolithReference(args) {
  const { references } = args;
  const list = Array.isArray(references) ? references : [];
  const lines = list.map((r, i) => `- [${i + 1}] ${r.url} — ${r.mechanic} — Status: ${r.status || 'UNVERIFIED'}`).join('\n') || 'No references provided yet.';
  return {
    content: [{
      type: 'text',
      text: `# Vexolith Pattern Research\n\n## References (${list.length}/3–5)\n\n${lines}\n\n**Rule:** Inspect the actual page, video, or code. Record one specific observed mechanic per reference. Never infer from name or screenshot.\n\n**Next:** vexolith.architecture\n`
    }]
  };
}

function vexolithArchitecture(args) {
  const { sections, domCanvasBoundary, navigation } = args;
  return {
    content: [{
      type: 'text',
      text: `# Vexolith Architecture\n\n## Navigation\n${navigation || 'Not specified'}\n\n## DOM / Canvas Boundary\n${domCanvasBoundary || 'Not specified'}\n\n## Sections\n${Array.isArray(sections) ? sections.map(s => `- ${s.name}: ${s.contentJob} — Role: ${s.role}`).join('\n') : 'No sections defined.'}\n\n**Next:** vexolith.tokens\n`
    }]
  };
}

function vexolithTokens(args) {
  const { typography, color, spacing, motion, brandKit } = args;
  const bk = brandKit ? { ...DEFAULT_BRAND_KIT, ...brandKit } : DEFAULT_BRAND_KIT;
  return {
    content: [{
      type: 'text',
      text: `# Vexolith Tokens\n\n## Typography\n- Display: ${bk.fontDisplay}, fluid clamp(2rem, 5vw, 4rem)\n- Body: ${bk.fontBody}, fluid clamp(1rem, 1.5vw, 1.25rem)\n\n## Color\n- Primary: ${bk.primaryColor}\n- Secondary: ${bk.secondaryColor}\n- Accent: ${bk.accentColor}\n- BG Canvas: ${bk.bgColor}\n- BG Surface: ${bk.surfaceColor}\n- Text Primary: ${bk.textPrimary}\n- Text Secondary: ${bk.textSecondary}\n\n## Spacing\n- --space-xs: 0.5rem, --space-sm: 1rem, --space-md: 2rem, --space-lg: 4rem\n\n## Motion\n- Easing: cubic-bezier(0.16, 1, 0.3, 1)\n- Duration Fast: ${bk.motionDuration}ms\n- Duration Medium: ${bk.motionDuration * 1.5}ms\n- Duration Slow: ${bk.motionDuration * 2.25}ms\n\n## Radius\n- --radius: ${bk.radius}px\n\n**Rule:** Use clamp() fluid sizes, semantic color tokens, and named easing curves.\n\n**CSS Output:**\n\`\`\`css\n${brandKitToCSS(bk)}\n\`\`\`\n\n**Next:** vexolith.scene\n`
    }]
  };
}

function vexolithScene(args) {
  const { purpose, composition, camera, lighting, uniforms, assets, fallback, brandKit } = args;
  const bk = brandKit ? { ...DEFAULT_BRAND_KIT, ...brandKit } : DEFAULT_BRAND_KIT;
  return {
    content: [{
      type: 'text',
      text: `# Vexolith Scene Specification\n\n## Purpose & Placement\n${purpose || 'Not specified'}\n\n## Composition\n${composition || 'Not specified'}\n\n## Camera\n${camera || 'Not specified'}\n\n## Lighting\n${lighting || 'Not specified'}\n\n## Shader Uniforms\n${uniforms || 'Not specified'}\n\n## Assets\n${assets || 'Not specified'}\n\n## Static Fallback\n${fallback || 'Not specified'}\n\n## Brand Colors Applied\n- Primary: ${bk.primaryColor}\n- Secondary: ${bk.secondaryColor}\n- Accent: ${bk.accentColor}\n\n**Rule:** Compress geometry with Draco or Meshopt; textures with KTX2/Basis. Verify against installed Three.js version.\n\n**Next:** vexolith.audit\n`
    }]
  };
}

function vexolithAudit(args) {
  const { contrast, keyboard, reducedMotion, lcp, inp, cls } = args;
  return {
    content: [{
      type: 'text',
      text: `# Vexolith Accessibility & Performance Audit\n\n## WCAG 2.2 AA Checks\n- Contrast: ${contrast || 'BLOCKED — not measured'}\n- Keyboard navigation: ${keyboard || 'BLOCKED — not measured'}\n- Reduced motion: ${reducedMotion || 'BLOCKED — not measured'}\n\n## Web Vitals\n- LCP: ${lcp || 'BLOCKED — not measured'}\n- INP: ${inp || 'BLOCKED — not measured'}\n- CLS: ${cls || 'BLOCKED — not measured'}\n\n**Status:** PASS / FAIL / BLOCKED (based on measurements above)\n**Rule:** Do not claim a pass without evidence.\n`
    }]
  };
}

function vexolithRoleMap(args) {
  const { sections } = args;
  const lines = Array.isArray(sections) ? sections.map(s => `- ${s.name}: ${s.role} (${s.contentJob})`).join('\n') : 'No sections provided.';
  return {
    content: [{
      type: 'text',
      text: `# Vexolith Role Map\n\n## Per-Section Role\n\n${lines}\n\n**Roles:** DOM only / component / 3D\n\n**Next:** vexolith.tokens\n`
    }]
  };
}

// ============================================================================
// Design Genome Engine tools (UNIQUE to vexolith)
// ============================================================================

const genomeStore = new Map(); // genomeId -> Genome object

function vexolithGenomeCreate(args) {
  const { id, name, tokens, brandKit } = args;
  if (!id || !name || !tokens) {
    return {
      content: [{
        type: 'text',
        text: 'Error: vexolith.genome.create requires id, name, and tokens (object of design tokens).\nExample: { "id": "my-design", "name": "My Design System", "tokens": { "color.primary": "#54E1C1", "spacing.md": "1rem" } }'
      }]
    };
  }
  // Apply brand kit to tokens if provided
  const finalTokens = brandKit ? { ...tokens, ...brandKit } : tokens;
  const genome = createGenome(id, name, finalTokens);
  genomeStore.set(id, genome);
  return {
    content: [{
      type: 'text',
      text: `# Design Genome Created\n\n**ID:** ${genome.id}\n**Name:** ${genome.name}\n**Genes:** ${genome.genes.size}\n**Generation:** ${genome.generation}\n\nUse vexolith.genome.mutate or vexolith.genome.breed to evolve this design.\n`
    }]
  };
}

function vexolithGenomeMutate(args) {
  const { id, mutationRate } = args;
  const genome = genomeStore.get(id);
  if (!genome) {
    return {
      content: [{ type: 'text', text: `Error: Genome "${id}" not found. Create it first with vexolith.genome.create.` }]
    };
  }
  const opts = mutationRate !== undefined ? { mutationRate } : {};
  const evolved = mutateGenome(genome, opts);
  genomeStore.set(evolved.id, evolved);
  const fitness = scoreFitness(evolved);
  evolved.overallFitness = fitness.overall;
  genomeStore.set(evolved.id, evolved);

  const changed = [];
  for (const [gid, gene] of evolved.genes) {
    const original = genome.genes.get(gid);
    if (original && original.value !== gene.value) {
      changed.push(`- ${gid}: ${original.value} → ${gene.value}`);
    }
  }

  return {
    content: [{
      type: 'text',
      text: `# Design Genome Mutated\n\n**Parent:** ${genome.id}\n**Child:** ${evolved.id}\n**Generation:** ${evolved.generation}\n**Fitness:** ${fitness.overall} (${fitness.grade})\n\n## Changed Genes:\n${changed.length > 0 ? changed.join('\n') : 'No changes (mutation did not express)'}\n\n**Gene count:** ${evolved.genes.size}\nUse vexolith.genome.fitness on "${evolved.id}" to see detailed scoring.\n`
    }]
  };
}

function vexolithGenomeBreed(args) {
  const { parentA, parentB, childName, brandKit } = args;
  const gA = genomeStore.get(parentA);
  const gB = genomeStore.get(parentB);
  if (!gA || !gB) {
    return {
      content: [{ type: 'text', text: `Error: Both parent genomes must exist. Available: ${[...genomeStore.keys()].join(', ') || 'none'}` }]
    };
  }
  const child = breedGenomes(gA, gB, childName || `cross-${Date.now().toString(36)}`);
  // Apply brand kit to child if provided
  if (brandKit) {
    for (const [key, value] of Object.entries(brandKit)) {
      if (child.genes.has(key)) {
        const gene = child.genes.get(key);
        gene.value = value;
        gene.dominant = value;
        gene.recessive = value;
      }
    }
  }
  genomeStore.set(child.id, child);
  const fitness = scoreFitness(child);
  child.overallFitness = fitness.overall;
  genomeStore.set(child.id, child);

  return {
    content: [{
      type: 'text',
      text: `# Design Genome Bred\n\n**Parent A:** ${parentA}\n**Parent B:** ${parentB}\n**Child:** ${child.id} (${child.name})\n**Generation:** ${child.generation}\n**Fitness:** ${fitness.overall} (${fitness.grade})\n\n**Genes:** ${child.genes.size}\nUse vexolith.genome.fitness on "${child.id}" to see detailed scoring.\n`
    }]
  };
}

function vexolithGenomeFitness(args) {
  const { id } = args;
  const genome = genomeStore.get(id);
  if (!genome) {
    return {
      content: [{ type: 'text', text: `Error: Genome "${id}" not found.` }]
    };
  }
  const fitness = scoreFitness(genome);
  genome.overallFitness = fitness.overall;
  genomeStore.set(id, genome);

  const geneList = [...genome.genes.values()].map(g => `  - ${g.id}: ${g.value} (type: ${g.type}, dominance: ${g.dominance.toFixed(2)})`).join('\n');

  return {
    content: [{
      type: 'text',
      text: `# Design Genome Fitness\n\n**Genome:** ${genome.id} (${genome.name})\n**Generation:** ${genome.generation}\n**Overall Fitness:** ${fitness.overall}\n**Grade:** ${fitness.grade}\n\n## Breakdown:\n${Object.entries(fitness.breakdown).map(([k, v]) => `  - ${k}: ${(v * 100).toFixed(0)}%`).join('\n')}\n\n## Genes:\n${geneList}\n\n**Parents:** ${genome.parents.join(', ') || 'none'}\n**Sources:** ${[...new Set([...genome.genes.values()].flatMap(g => g.sources ?? []))].join(', ') || 'none'}\n`
    }]
  };
}

function vexolithGenomeList(args) {
  if (genomeStore.size === 0) {
    return {
      content: [{ type: 'text', text: 'No design genomes in store. Create one with vexolith.genome.create.' }]
    };
  }
  const lines = [...genomeStore.values()].map(g => {
    const fit = g.overallFitness ? `fitness=${g.overallFitness.toFixed(2)}` : 'fitness=not scored';
    return `- ${g.id} — ${g.name} (gen ${g.generation}, ${g.genes.size} genes, ${fit})`;
  }).join('\n');
  return {
    content: [{
      type: 'text',
      text: `# Design Genomes (${genomeStore.size})\n\n${lines}\n`
    }]
  };
}

function vexolithFederationStatus(args) {
  const harnessCount = federationRegistry.harnesses.size;
  const skillCount = federationRegistry.skills.size;
  const lines = [];
  for (const [id, h] of federationRegistry.harnesses) {
    lines.push(`- ${h.name} (${id}): ${h.skills.size} skills, ${h.mcpTools.size} MCP tools, installed ${h.installedAt}`);
    if (h.brandKit) {
      lines.push(`    Brand Kit: primary=${h.brandKit.primaryColor}, font=${h.brandKit.fontDisplay}`);
    }
  }
  return {
    content: [{
      type: 'text',
      text: `# Vexolith Federation Status\n\n**Version:** ${federationRegistry.version}\n**Harnesses registered:** ${harnessCount}\n**Skills federated:** ${skillCount}\n\n${lines.length > 0 ? lines.join('\n') : 'No harnesses registered yet.'}\n\n**Unique feature:** Install once, federate everywhere. The MCP server tracks which harnesses have the skill and can share design genomes across all of them.\n`
    }]
  };
}

// ============================================================================


// ============================================================================
// Shared-core project and decision tools
// ============================================================================

function vexolithCoreResult(value) {
  return { content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] };
}

async function vexolithRuntimeStatus() {
  const [rust, python] = await Promise.all([
    rustEngine.health().then(result => ({ available: true, configured: rustEngine.isConfigured, ...result }))
      .catch(error => ({ available: false, configured: rustEngine.isConfigured, error: { code: error.code || 'WORKER_ERROR', message: error.message } })),
    pythonEngine.health().then(result => ({ available: true, configured: pythonEngine.isConfigured, ...result }))
      .catch(error => ({ available: false, configured: pythonEngine.isConfigured, error: { code: error.code || 'WORKER_ERROR', message: error.message } }))
  ]);
  return vexolithCoreResult({ ok: true, protocolVersion: '1', projectRoot: projectStore.projectRoot, workers: { rust, python } });
}

async function vexolithEvidenceVerify(args) {
  try {
    const verification = await rustEngine.request('evidence.verify_batch', { artifacts: args.artifacts });
    return vexolithCoreResult({ ok: true, verification });
  } catch (error) {
    return vexolithCoreResult({ ok: false, error: { code: error.code || 'RUST_ENGINE_ERROR', message: error.message, retryable: error.retryable === true } });
  }
}

async function vexolithReferenceAnalyze(args) {
  try {
    const analysis = await pythonEngine.request('intelligence.reference.analyze', {
      business: args.business,
      references: args.references
    }, { timeoutMs: 120000 });
    return vexolithCoreResult({ ok: true, analysis });
  } catch (error) {
    return vexolithCoreResult({ ok: false, error: { code: error.code || 'PYTHON_INTELLIGENCE_ERROR', message: error.message, retryable: error.retryable === true } });
  }
}

async function vexolithProjectCreate(args) {
  const project = await projectStore.create(args);
  return vexolithCoreResult({ ok: true, project });
}

async function vexolithProjectGet(args) {
  const project = await projectStore.get(args.id);
  if (!project) return vexolithCoreResult({ ok: false, error: 'project_not_found', id: args.id });
  return vexolithCoreResult({ ok: true, project });
}

async function vexolithProjectAdvance(args) {
  const project = await projectStore.update(args.id, draft => transitionProject(draft, args.nextPhase));
  return vexolithCoreResult({ ok: true, project });
}

async function vexolithReferenceAdd(args) {
  const project = await projectStore.update(args.id, draft => addReference(draft, args.reference));
  return vexolithCoreResult({ ok: true, project });
}


async function vexolithBusinessDnaCreate(args) {
  const project = await projectStore.get(args.projectId);
  if (!project) return vexolithCoreResult({ ok: false, error: 'project_not_found', projectId: args.projectId });
  const existing = await projectStore.getBusinessVisualDNA(args.projectId);
  if (existing) return vexolithCoreResult({ ok: false, error: 'business_visual_dna_already_exists', projectId: args.projectId });
  const suppliedContext = {
    name: project.name, vertical: project.vertical, audience: project.audience,
    offer: project.objective, ...(args.businessContext || {})
  };
  const taxonomy = resolveBusinessTaxonomy(suppliedContext);
  const canonicalContext = {
    ...suppliedContext,
    ...(taxonomy.vertical ? { vertical: taxonomy.vertical } : {}),
    ...(taxonomy.status === 'matched' ? { subvertical: taxonomy.subvertical } : {})
  };
  const document = createBusinessVisualDNA({
    projectId: args.projectId,
    businessContext: canonicalContext
  });
  const saved = await projectStore.saveBusinessVisualDNA(args.projectId, document);
  return vexolithCoreResult({
    ok: true, document: saved, validation: validateBusinessVisualDNA(saved, { projectRoot: projectStore.projectRoot }),
    artifactPath: 'docs/vexolith/' + args.projectId + '/business-visual-dna.json'
  });
}

function vexolithBusinessDnaValidate(args) {
  return vexolithCoreResult({ ok: true, validation: validateBusinessVisualDNA(args.document, { projectRoot: projectStore.projectRoot }) });
}

async function vexolithBusinessDnaSave(args) {
  const saved = await projectStore.saveBusinessVisualDNA(args.projectId, args.document);
  return vexolithCoreResult({
    ok: true, document: saved, validation: validateBusinessVisualDNA(saved, { projectRoot: projectStore.projectRoot }),
    artifactPath: 'docs/vexolith/' + args.projectId + '/business-visual-dna.json'
  });
}

async function vexolithBusinessDnaGet(args) {
  const document = await projectStore.getBusinessVisualDNA(args.projectId);
  if (!document) return vexolithCoreResult({ ok: false, error: 'business_visual_dna_not_found', projectId: args.projectId });
  return vexolithCoreResult({
    ok: true, document, validation: validateBusinessVisualDNA(document, { projectRoot: projectStore.projectRoot }),
    artifactPath: 'docs/vexolith/' + args.projectId + '/business-visual-dna.json'
  });
}

function vexolithVerticalGet(args) {
  return vexolithCoreResult({
    ok: true,
    policy: getVerticalPolicy(args.vertical),
    taxonomy: resolveBusinessTaxonomy({ vertical: args.vertical, subvertical: args.subvertical }),
    designPlaybook: getDesignPlaybook({ vertical: args.vertical, subvertical: args.subvertical })
  });
}

function vexolithWebGLEvaluate(args) {
  return vexolithCoreResult({ ok: true, decision: evaluateWebGLNeed(args) });
}


async function vexolithDecisionAdd(args) {
  const project = await projectStore.update(args.projectId, draft =>
    addDecision(draft, args.decision)
  );
  return vexolithCoreResult({ ok: true, project });
}

async function vexolithProjectList(args = {}) {
  const result = await projectStore.list({
    vertical: args.vertical,
    phase: args.phase,
    limit: args.limit
  });
  return vexolithCoreResult({ ok: true, ...result });
}

function vexolithContrastCheck(args) {
  return vexolithCoreResult({
    ok: true,
    contrast: evaluateContrast(args.foreground, args.background, args.usage || 'normalText')
  });
}

function vexolithTokenValidate(args) {
  return vexolithCoreResult({ ok: true, validation: validateTokenSystem(args.tokens) });
}

function vexolithArchitectureValidate(args) {
  return vexolithCoreResult({ ok: true, validation: validatePageArchitecture(args.architecture) });
}

function vexolithMotionValidate(args) {
  return vexolithCoreResult({ ok: true, validation: validateMotionPlan(args.plan) });
}

async function vexolithReleaseEvaluate(args) {
  const evaluation = evaluateReleaseReadiness(args.report);
  if (args.projectId) {
    await projectStore.update(args.projectId, draft => {
      if (!Array.isArray(draft.releaseReports)) draft.releaseReports = [];
      draft.releaseReports.push({
        evaluatedAt: new Date().toISOString(),
        deliverableType: args.report.deliverableType || 'visual_product',
        nonVisualReason: args.report.nonVisualReason || null,
        productionReady: evaluation.productionReady,
        status: evaluation.status,
        errors: evaluation.errors,
        blocked: evaluation.blocked,
        failures: evaluation.failures,
        notApplicable: evaluation.notApplicable
      });
    });
  }
  return vexolithCoreResult({ ok: true, release: evaluation });
}

function vexolithDistributionTargets() {
  return vexolithCoreResult({ ok: true, targets: getDistributionTargets() });
}

function vexolithDistributionReadiness(args) {
  return vexolithCoreResult({
    ok: true,
    readiness: evaluateDistributionReadiness(args.targetId, args.facts || {})
  });
}

async function vexolithDistributionRecord(args) {
  const status = args.submission && args.submission.status;
  if (['submitted', 'in_review', 'approved', 'published'].includes(status) &&
      args.confirmation !== 'I CONFIRM THIS EXTERNAL SUBMISSION STATUS') {
    throw new Error('External submission statuses require explicit confirmation. This tool records status only; it does not submit forms or contact providers.');
  }
  const project = await projectStore.update(args.projectId, draft =>
    recordSubmission(draft, args.submission)
  );
  return vexolithCoreResult({
    ok: true,
    project: {
      id: project.id,
      submissions: project.submissions
    },
    note: 'Recorded locally only. This MCP tool does not submit anything to a provider or marketplace.'
  });
}



// Audit a locally running product page. Network access is restricted to the exact local origin.
async function vexolithVisualAudit(args) {
  const audited = await auditLocalPage({
    url: args.url,
    slug: args.slug
  }, {
    projectRoot: process.env.VEXOLITH_PROJECT_ROOT || process.cwd()
  });

  const viewports = Object.fromEntries(
    Object.entries(audited.report.viewports).map(([name, report]) => [name, {
      viewport: report.viewport,
      document: report.document,
      counts: report.counts,
      failedImages: report.failedImages.length,
      linksWithoutAccessibleName: report.linksWithoutAccessibleName.length,
      buttonsWithoutAccessibleName: report.buttonsWithoutAccessibleName.length,
      duplicateIds: report.duplicateIds.length,
      resolvedTokens: report.resolvedTokens,
      loadedFonts: report.loadedFonts,
      computedFontFamilies: report.computedFontFamilies,
      visibleSectionIds: report.visibleSectionIds,
      loadedAssetPaths: report.loadedAssetPaths,
      essentialContentAvailableWithoutCanvas: report.essentialContentAvailableWithoutCanvas,
      screenshot: report.screenshot
    }])
  );

  return vexolithCoreResult({
    ok: true,
    status: audited.report.status,
    url: audited.report.url,
    capturedAt: audited.report.capturedAt,
    viewports,
    consoleErrors: audited.report.consoleErrors,
    failedRequests: audited.report.failedRequests,
    blockedExternalRequests: audited.report.blockedExternalRequests,
    artifacts: audited.artifacts,
    reviewRequired: audited.report.reviewRequired
  });
}

// Capture one public reference page. No login, crawler, or access-control bypass.
async function vexolithReferenceCapture(args) {
  const captured = await captureReference({
    url: args.url,
    slug: args.slug,
    viewport: {
      width: args.viewportWidth || 1440,
      height: args.viewportHeight || 900
    }
  }, {
    projectRoot: process.env.VEXOLITH_PROJECT_ROOT || process.cwd(),
    recordVideo: args.recordScrollVideo !== false
  });

  let project = null;
  if (args.projectId) {
    project = await projectStore.update(args.projectId, draft => addReference(draft, {
      url: captured.report.url,
      status: 'unverified',
      observation: 'Public page captured; visual mechanics still require agent inspection.',
      evidence: captured.evidence
    }));
  }

  return vexolithCoreResult({
    ok: true,
    status: 'captured_unverified',
    title: captured.report.facts.title,
    finalUrl: captured.report.finalUrl,
    accessBoundary: captured.report.accessBoundary,
    robots: captured.report.robots,
    evidenceSummary: {
      headings: captured.report.facts.headings.slice(0, 12),
      sections: captured.report.facts.counts.sections,
      links: captured.report.facts.counts.links,
      images: captured.report.facts.counts.images,
      canvasElements: captured.report.facts.landmarks.canvas,
      technologyHints: captured.report.facts.technologyHints,
      accessibilitySignals: captured.report.facts.accessibilitySignals
    },
    artifacts: captured.evidence.artifacts,
    project: project ? { id: project.id, referenceCount: project.references.length } : null,
    note: 'Capture status remains unverified until the agent reviews the screenshot and report. Resource URL hints are not proof of implementation details. Do not copy protected assets.'
  });
}



// Creative direction is a versioned approval boundary. The host must call approve only
// after the owner explicitly sends the exact confirmation text; the MCP server cannot
// independently authenticate the speaker behind an agent tool call.
async function requireReadyBusinessVisualDNA(projectId, expectedPath) {
  const document = await projectStore.getBusinessVisualDNA(projectId);
  if (!document) throw new Error('Persist Business Visual DNA before presenting or approving creative directions.');
  const validation = validateBusinessVisualDNA(document, { projectRoot: projectStore.projectRoot });
  if (!validation.valid || !validation.ready) {
    throw new Error('Creative direction workflow requires ready Business Visual DNA: ' + [...validation.errors, ...validation.readinessGaps].join('; '));
  }
  const artifactPath = 'docs/vexolith/' + projectId + '/business-visual-dna.json';
  if (expectedPath !== artifactPath) throw new Error('Creative directions must link to the canonical project Business Visual DNA artifact.');
  return { document, validation, artifactPath };
}

function vexolithCreativeDirectionValidate(args) {
  return vexolithCoreResult({ ok: true, validation: validateCreativeDirectionSet(args.document) });
}

async function vexolithCreativeDirectionPresent(args) {
  await requireReadyBusinessVisualDNA(args.document.projectId, args.document.basedOnBusinessVisualDNA);
  const result = await savePresentedCreativeDirectionSet(projectStore.projectRoot, args.document);
  return vexolithCoreResult({
    ok: true,
    document: result.document,
    artifact: { path: result.path, sha256: result.sha256, bytes: result.bytes },
    status: 'presented'
  });
}

async function vexolithCreativeDirectionApprove(args) {
  const proposal = await loadPresentedCreativeDirectionSet(projectStore.projectRoot, args.projectId, args.version, args.proposalSha256);
  await requireReadyBusinessVisualDNA(args.projectId, proposal.basedOnBusinessVisualDNA);
  const approved = approveCreativeDirectionSet(proposal, {
    directionId: args.directionId,
    proposalSha256: args.proposalSha256,
    approvedBy: args.approvedBy,
    approvalText: args.approvalText,
    userMessageReference: args.userMessageReference
  });
  const artifact = await saveApprovedCreativeDirectionSet(projectStore.projectRoot, approved);
  return vexolithCoreResult({
    ok: true,
    document: approved,
    artifact,
    note: 'Approval text was recorded. The agent must only invoke this tool immediately after explicit owner approval; this tool does not authenticate the human speaker.'
  });
}

async function vexolith3DStackRecommend(args) {
  if (!args.projectId || !Number.isInteger(args.version) || args.version < 1) {
    throw new Error('3D stack recommendations require projectId and the approved creative-direction version.');
  }
  if (args.visualMedium !== 'live-3d') {
    throw new Error('Three.js stack recommendations are available only when the approved visual medium is live-3d.');
  }
  const approved = await loadApprovedCreativeDirectionSet(projectStore.projectRoot, args.projectId, args.version);
  const direction = approved.directions.find(item => item.id === approved.selectedDirectionId);
  if (!direction) throw new Error('The approved creative direction does not contain its selected direction.');
  const dna = await readReadyBusinessVisualDNAArtifact(projectStore.projectRoot, args.projectId);
  if (!dna.document.visualMedium || dna.document.visualMedium.id !== 'live-3d') {
    throw new Error('The persisted ready Business Visual DNA does not select live-3d.');
  }
  if (!/three|webgl/i.test(String(direction.renderingApproach && direction.renderingApproach.mode || ''))) {
    throw new Error('The frozen approved direction does not define a Three.js/WebGL rendering approach.');
  }
  return vexolithCoreResult({
    ok: true,
    approvedContract: { projectId: approved.projectId, version: approved.version, directionId: approved.selectedDirectionId, frozenHash: approved.frozenHash },
    ...recommend3DStack(args)
  });
}

async function vexolithDesignBrainPlan(args) {
  const input = args.input || {};
  const records = [
    ...(Array.isArray(input.references) ? input.references.filter(item => item && item.evidenceStatus === 'observed') : []),
    ...(Array.isArray(input.subverticalResearch?.competitorPatterns) ? input.subverticalResearch.competitorPatterns : [])
  ];
  const verifiedEvidence = [];
  for (const [index, record] of records.entries()) {
    if (!record || !record.artifactPath || !/^[a-f0-9]{64}$/i.test(record.sha256 || '')) {
      throw new Error('Observed design reference ' + index + ' requires an artifactPath and SHA-256 digest.');
    }
    const verification = await verifyEvidenceFile(projectStore.projectRoot, record.artifactPath, record.sha256);
    if (!verification.valid) {
      throw new Error('Design Brain evidence verification failed for ' + record.artifactPath + ': ' + verification.reason);
    }
    verifiedEvidence.push({ path: record.artifactPath, sha256: verification.actualHash, bytes: verification.bytes });
  }
  return vexolithCoreResult({
    ok: true,
    ...buildDesignBrainPlan(input),
    evidenceVerification: { valid: true, verifiedCount: verifiedEvidence.length, files: verifiedEvidence }
  });
}

async function vexolithVisualCriticEvaluate(args) {
  const review = args.review || {};
  const approved = await loadApprovedCreativeDirectionSet(projectStore.projectRoot, review.projectId, review.version);
  if (approved.frozenHash !== review.approvedDirectionSha256) {
    throw new Error('Visual critic approvedDirectionSha256 does not match the persisted frozen direction.');
  }
  if (approved.selectedDirectionId !== review.selectedDirectionId) {
    throw new Error('Visual critic selectedDirectionId does not match the persisted approved direction.');
  }
  return vexolithCoreResult({
    ok: true,
    quality: evaluateVisualQuality(review, { projectRoot: projectStore.projectRoot }),
    approvedContract: {
      projectId: approved.projectId,
      version: approved.version,
      directionId: approved.selectedDirectionId,
      frozenHash: approved.frozenHash
    }
  });
}

async function vexolithDesignConformanceEvaluate(args) {
  const approved = await loadApprovedCreativeDirectionSet(projectStore.projectRoot, args.projectId, args.version);
  await requireReadyBusinessVisualDNA(args.projectId, approved.basedOnBusinessVisualDNA);
  const selected = approved.directions.find(direction => direction.id === approved.selectedDirectionId);
  if (!selected) throw new Error('The approved creative direction does not contain its selected direction.');
  const expectedContract = {
    id: approved.id,
    version: approved.version,
    sha256: approved.frozenHash,
    requiredTokens: selected.designTokens,
    requiredFonts: selected.requiredFonts,
    requiredSectionIds: selected.requiredSectionIds,
    requiredAssetPaths: selected.requiredAssetPaths,
    requiredInteractionIds: selected.requiredInteractionIds,
    requiredMotionSequenceIds: selected.requiredMotionSequenceIds
  };

  // The MCP server, not the implementation agent, captures the running local page and derives
  // rendered facts from Playwright. Interactions/motion and manual review still require
  // evidence supplied by the host/reviewer because this generic audit does not click every
  // project-specific control or authenticate the reviewer.
  const audited = await auditLocalPage({
    url: args.url,
    slug: args.slug || 'conformance-' + args.projectId + '-v' + args.version
  }, {
    projectRoot: projectStore.projectRoot
  });
  const captured = audited.report;
  const screenshotAliases = {
    desktop: 'desktop',
    tablet: 'tablet',
    mobile: 'mobile',
    reducedMotion: 'reducedMotion'
  };
  const viewportEvidence = [];
  for (const [id, sourceId] of Object.entries(screenshotAliases)) {
    const item = captured.viewports[sourceId];
    if (!item || !item.screenshot) {
      viewportEvidence.push({ id, width: item?.viewport?.width, height: item?.viewport?.height });
      continue;
    }
    const integrity = await verifyEvidenceFile(projectStore.projectRoot, item.screenshot);
    viewportEvidence.push({
      id,
      width: item.viewport.width,
      height: item.viewport.height,
      path: item.screenshot,
      sha256: integrity.valid ? integrity.actualHash : null
    });
  }
  const desktop = captured.viewports.desktop;
  const renderedFacts = {
    resolvedTokens: desktop?.resolvedTokens || {},
    loadedFonts: desktop?.loadedFonts || [],
    computedFontFamilies: desktop?.computedFontFamilies || [],
    visibleSectionIds: desktop?.visibleSectionIds || [],
    loadedAssetPaths: desktop?.loadedAssetPaths || [],
    testedInteractions: Array.isArray(args.testedInteractions) ? args.testedInteractions : [],
    testedMotionSequences: Array.isArray(args.testedMotionSequences) ? args.testedMotionSequences : [],
    essentialContentAvailableWithoutCanvas: desktop?.essentialContentAvailableWithoutCanvas === true
  };
  const browserAudit = {
    consoleErrors: captured.consoleErrors || [],
    failedRequests: captured.failedRequests || [],
    blockedExternalRequests: captured.blockedExternalRequests || [],
    viewports: Object.fromEntries(Object.entries(captured.viewports || {}).map(([id, item]) => [id, {
      horizontalOverflow: item.document?.horizontalOverflow === true,
      failedImages: item.failedImages?.length || 0,
      duplicateIds: item.duplicateIds?.length || 0,
      linksWithoutAccessibleName: item.linksWithoutAccessibleName?.length || 0,
      buttonsWithoutAccessibleName: item.buttonsWithoutAccessibleName?.length || 0
    }]))
  };
  const report = {
    schemaVersion: 1,
    contract: { id: approved.id, version: approved.version, sha256: approved.frozenHash },
    implementationAgentId: args.implementationAgentId,
    reviewer: args.reviewer,
    viewportEvidence,
    renderedFacts,
    browserAudit,
    manualChecks: Array.isArray(args.manualChecks) ? args.manualChecks : []
  };
  const evaluation = await validateDesignConformance(report, {
    expectedContract,
    projectRoot: projectStore.projectRoot
  });
  return vexolithCoreResult({
    ok: true,
    contract: { id: approved.id, version: approved.version, sha256: approved.frozenHash },
    browserAudit: {
      capturedAt: captured.capturedAt,
      viewports: browserAudit.viewports,
      consoleErrors: browserAudit.consoleErrors,
      failedRequests: browserAudit.failedRequests,
      blockedExternalRequests: browserAudit.blockedExternalRequests,
      artifacts: audited.artifacts
    },
    conformance: evaluation
  });
}

async function vexolithBenchmarkRunCreate(args) {
  const created = await benchmarkRunStore.create(args.manifest);
  return vexolithCoreResult({ ok: true, ...created });
}

async function vexolithBenchmarkRunAppend(args) {
  const result = await benchmarkRunStore.append(args.benchmarkId, args.runId, args.event);
  return vexolithCoreResult({ ok: true, ...result });
}

async function vexolithBenchmarkRunVerify(args) {
  const result = await benchmarkRunStore.verify(args.benchmarkId, args.runId);
  return vexolithCoreResult({ ok: true, ...result });
}

// MCP Server Setup
// ============================================================================

const ListToolsRequestSchema = z.object({
  method: z.literal('tools/list'),
  params: z.object({}).optional(),
});
const CallToolsRequestSchema = z.object({
  method: z.literal('tools/call'),
  // Preserve MCP's name and arguments fields; an empty Zod object strips unknown keys.
  params: z.object({}).passthrough().optional(),
});

const server = new Server(
  {
    name: 'vexolith-ui-ux-skill',
    version: require('./package.json').version
  },
  {
    capabilities: {
      tools: {}
    }
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'vexolith.runtime.status',
      description: 'Check optional Rust and Python worker availability without exposing provider credentials.',
      inputSchema: { type: 'object', properties: {} }
    },
    {
      name: 'vexolith.evidence.verify',
      description: 'Verify project-relative evidence artifact paths and SHA-256 digests with the Rust engine. Symlinks and paths outside the configured project root are rejected.',
      inputSchema: {
        type: 'object',
        properties: {
          artifacts: {
            type: 'array',
            minItems: 1,
            maxItems: 1000,
            items: {
              type: 'object',
              properties: {
                path: { type: 'string', minLength: 1, maxLength: 512 },
                sha256: { type: 'string', pattern: '^[a-fA-F0-9]{64}$' }
              },
              required: ['path', 'sha256']
            }
          }
        },
        required: ['artifacts']
      }
    },
    {
      name: 'vexolith.reference.analyze',
      description: 'Analyse a business brief and supplied reference evidence with the configured Python AI worker. Supplied screenshots are read only from the project root after path and SHA-256 verification, then sent to the configured AI provider.',
      inputSchema: {
        type: 'object',
        properties: {
          business: {
            type: 'object',
            properties: {
              name: { type: 'string', minLength: 1 },
              category: { type: 'string', minLength: 1 },
              offering: { type: 'string', minLength: 1 },
              audience: { type: 'string', minLength: 1 },
              objective: { type: 'string', minLength: 1 }
            },
            required: ['name', 'category', 'offering', 'audience', 'objective']
          },
          references: {
            type: 'array',
            minItems: 1,
            maxItems: 20,
            items: {
              type: 'object',
              properties: {
                id: { type: 'string', minLength: 1, maxLength: 100 },
                url: { type: 'string' },
                pageType: { type: 'string' },
                evidenceStatus: { type: 'string', enum: ['observed', 'inferred', 'unavailable', 'unverified'] },
                observations: { type: 'array', items: { type: 'string' }, maxItems: 30 },
                artifacts: {
                  type: 'array',
                  maxItems: 6,
                  items: {
                    type: 'object',
                    properties: {
                      path: { type: 'string', minLength: 1, maxLength: 512 },
                      sha256: { type: 'string', pattern: '^[a-fA-F0-9]{64}$' },
                      mediaType: { type: 'string', enum: ['image/png', 'image/jpeg', 'image/webp'] }
                    },
                    required: ['path', 'sha256']
                  }
                }
              },
              required: ['id', 'evidenceStatus']
            }
          }
        },
        required: ['business', 'references']
      }
    },
    {
      name: 'vexolith.strategy',
      description: 'Define CTA, audience, journey, and conversion goal (SPATIAL stage S)',
      inputSchema: {
        type: 'object',
        properties: {
          product: { type: 'string', description: 'Product name and description' },
          audience: { type: 'string', description: 'Target audience' },
          problem: { type: 'string', description: 'User problem being solved' },
          objective: { type: 'string', description: 'Business objective' },
          cta: { type: 'string', description: 'Primary conversion action' }
        },
        required: ['product', 'audience', 'problem', 'objective', 'cta']
      }
    },
    {
      name: 'vexolith.reference',
      description: 'Inspect 3–5 references, record observed mechanics (SPATIAL stage P)',
      inputSchema: {
        type: 'object',
        properties: {
          references: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                url: { type: 'string' },
                mechanic: { type: 'string' },
                status: { type: 'string', enum: ['INSPECTED', 'UNVERIFIED'] }
              },
              required: ['url', 'mechanic']
            }
          }
        },
        required: ['references']
      }
    },
    {
      name: 'vexolith.architecture',
      description: 'Map sections, DOM/canvas boundary, components (SPATIAL stage A)',
      inputSchema: {
        type: 'object',
        properties: {
          sections: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                contentJob: { type: 'string' },
                role: { type: 'string', enum: ['DOM only', 'component', '3D'] }
              },
              required: ['name', 'contentJob', 'role']
            }
          },
          domCanvasBoundary: { type: 'string' },
          navigation: { type: 'string' }
        },
        required: ['sections', 'domCanvasBoundary']
      }
    },
    {
      name: 'vexolith.tokens',
      description: 'Generate typography, color, spacing, motion token system (SPATIAL stage T). Accepts brandKit for custom colors/fonts.',
      inputSchema: {
        type: 'object',
        properties: {
          typography: { type: 'string', description: 'Typography specification' },
          color: { type: 'string', description: 'Color specification' },
          spacing: { type: 'string', description: 'Spacing specification' },
          motion: { type: 'string', description: 'Motion specification' },
          brandKit: {
            type: 'object',
            description: 'Brand kit for custom colors, fonts, radius, motion duration',
            properties: {
              primaryColor: { type: 'string' },
              secondaryColor: { type: 'string' },
              accentColor: { type: 'string' },
              bgColor: { type: 'string' },
              surfaceColor: { type: 'string' },
              textPrimary: { type: 'string' },
              textSecondary: { type: 'string' },
              fontDisplay: { type: 'string' },
              fontBody: { type: 'string' },
              radius: { type: 'number' },
              motionDuration: { type: 'number' }
            }
          }
        },
        required: ['typography', 'color', 'spacing', 'motion']
      }
    },
    {
      name: 'vexolith.scene',
      description: 'Specify Three.js scene, assets, uniforms, fallback (SPATIAL stage I). Accepts brandKit for custom colors.',
      inputSchema: {
        type: 'object',
        properties: {
          purpose: { type: 'string' },
          composition: { type: 'string' },
          camera: { type: 'string' },
          lighting: { type: 'string' },
          uniforms: { type: 'string' },
          assets: { type: 'string' },
          fallback: { type: 'string' },
          brandKit: {
            type: 'object',
            description: 'Brand kit for custom colors in scene',
            properties: {
              primaryColor: { type: 'string' },
              secondaryColor: { type: 'string' },
              accentColor: { type: 'string' },
              bgColor: { type: 'string' },
              surfaceColor: { type: 'string' },
              fontDisplay: { type: 'string' },
              fontBody: { type: 'string' },
              radius: { type: 'number' },
              motionDuration: { type: 'number' }
            }
          }
        },
        required: ['purpose', 'composition', 'camera', 'fallback']
      }
    },
    {
      name: 'vexolith.audit',
      description: 'Accessibility + performance audit (SPATIAL stage A)',
      inputSchema: {
        type: 'object',
        properties: {
          contrast: { type: 'string' },
          keyboard: { type: 'string' },
          reducedMotion: { type: 'string' },
          lcp: { type: 'string' },
          inp: { type: 'string' },
          cls: { type: 'string' }
        },
        required: []
      }
    },
    {
      name: 'vexolith.role-map',
      description: 'Per-section role map: DOM / component / 3D (SPATIAL stage A)',
      inputSchema: {
        type: 'object',
        properties: {
          sections: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                contentJob: { type: 'string' },
                role: { type: 'string' }
              },
              required: ['name', 'contentJob', 'role']
            }
          }
        },
        required: ['sections']
      }
    },
    // --- Design Genome tools (UNIQUE) ---
    {
      name: 'vexolith.genome.create',
      description: 'Create a design genome from design tokens (UNIQUE to vexolith). Accepts brandKit for custom colors.',
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Genome identifier' },
          name: { type: 'string', description: 'Human-readable name' },
          tokens: { type: 'object', description: 'Design tokens object, e.g. { "color.primary": "#54E1C1", "spacing.md": "1rem" }' },
          brandKit: {
            type: 'object',
            description: 'Brand kit to apply to genome genes',
            properties: {
              primaryColor: { type: 'string' },
              secondaryColor: { type: 'string' },
              accentColor: { type: 'string' },
              bgColor: { type: 'string' },
              surfaceColor: { type: 'string' },
              textPrimary: { type: 'string' },
              textSecondary: { type: 'string' },
              fontDisplay: { type: 'string' },
              fontBody: { type: 'string' },
              radius: { type: 'number' },
              motionDuration: { type: 'number' }
            }
          }
        },
        required: ['id', 'name', 'tokens']
      }
    },
    {
      name: 'vexolith.genome.mutate',
      description: 'Mutate a design genome — random variations based on gene mutation rates (UNIQUE to vexolith)',
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Genome ID to mutate' },
          mutationRate: { type: 'number', description: 'Override mutation rate (0-1), optional' }
        },
        required: ['id']
      }
    },
    {
      name: 'vexolith.genome.breed',
      description: 'Breed two design genomes into a child (crossover) — UNIQUE to vexolith. Accepts brandKit to apply brand colors to child.',
      inputSchema: {
        type: 'object',
        properties: {
          parentA: { type: 'string', description: 'First parent genome ID' },
          parentB: { type: 'string', description: 'Second parent genome ID' },
          childName: { type: 'string', description: 'Optional child name' },
          brandKit: {
            type: 'object',
            description: 'Brand kit to apply to child genome',
            properties: {
              primaryColor: { type: 'string' },
              secondaryColor: { type: 'string' },
              accentColor: { type: 'string' },
              bgColor: { type: 'string' },
              surfaceColor: { type: 'string' },
              textPrimary: { type: 'string' },
              textSecondary: { type: 'string' },
              fontDisplay: { type: 'string' },
              fontBody: { type: 'string' },
              radius: { type: 'number' },
              motionDuration: { type: 'number' }
            }
          }
        },
        required: ['parentA', 'parentB']
      }
    },
    {
      name: 'vexolith.genome.fitness',
      description: 'Score a genome\'s fitness based on accessibility + performance (UNIQUE to vexolith)',
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Genome ID to score' }
        },
        required: ['id']
      }
    },
    {
      name: 'vexolith.genome.list',
      description: 'List all design genomes in the store (UNIQUE to vexolith)',
      inputSchema: { type: 'object', properties: {} }
    },
    {
      name: 'vexolith.federation.status',
      description: 'Show legacy in-memory cross-harness registry status',
      inputSchema: { type: 'object', properties: {} }
    },
    {
      name: 'vexolith.visual.audit',
      description: 'Run a local-only Playwright visual and responsive audit at desktop, tablet and mobile sizes, capture screenshots, inspect asset loading and DOM accessibility signals. Only localhost URLs are allowed; report requires manual visual review.',
      inputSchema: {
        type: 'object',
        properties: {
          url: { type: 'string', description: 'Local development URL, e.g. http://localhost:5173' },
          slug: { type: 'string', description: 'Optional safe artifact folder name' }
        },
        required: ['url']
      }
    },
    {
      name: 'vexolith.reference.capture',
      description: 'Capture one publicly accessible reference page into local evidence artifacts. Does not log in, bypass access controls, or crawl links.',
      inputSchema: {
        type: 'object',
        properties: {
          url: { type: 'string' },
          projectId: { type: 'string' },
          slug: { type: 'string' },
          viewportWidth: { type: 'integer', minimum: 360, maximum: 1920 },
          viewportHeight: { type: 'integer', minimum: 600, maximum: 1200 },
          recordScrollVideo: { type: 'boolean' }
        },
        required: ['url']
      }
    },
    {
      name: 'vexolith.project.create',
      description: 'Create a locally persisted Vexolith project with a validated vertical and business objective.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          vertical: { type: 'string', enum: VERTICALS },
          objective: { type: 'string' },
          audience: { type: 'string' },
          constraints: { type: 'array', items: { type: 'string' } }
        },
        required: ['name', 'vertical', 'objective']
      }
    },
    {
      name: 'vexolith.project.get',
      description: 'Load a locally persisted Vexolith project and its phase, references, decisions, and artifacts.',
      inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }
    },
    {
      name: 'vexolith.project.advance',
      description: 'Advance a project exactly one validated workflow phase.',
      inputSchema: {
        type: 'object',
        properties: { id: { type: 'string' }, nextPhase: { type: 'string', enum: PHASES } },
        required: ['id', 'nextPhase']
      }
    },
    {
      name: 'vexolith.reference.add',
      description: 'Attach a reference to a project. Observed references require a capture timestamp and evidence artifact paths.',
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          reference: {
            type: 'object',
            properties: {
              url: { type: 'string' },
              status: { type: 'string', enum: ['observed', 'inferred', 'unavailable', 'unverified'] },
              observation: { type: 'string' },
              evidence: {
                type: 'object',
                properties: {
                  capturedAt: { type: 'string' },
                  artifacts: { type: 'array', items: { type: 'string' } }
                }
              }
            },
            required: ['url', 'status']
          }
        },
        required: ['id', 'reference']
      }
    },
    {
      name: 'vexolith.vertical.get',
      description: 'Resolve a business vertical/subvertical and return its evidence-led design playbook, visitor priorities, conversion requirements and specialisation research gaps. Visual-medium choice remains business-task-led.',
      inputSchema: {
        type: 'object',
        properties: {
          vertical: { type: 'string', enum: VERTICALS },
          subvertical: { type: 'string' }
        },
        required: ['vertical']
      }
    },
    {
      name: 'vexolith.business-dna.create',
      description: 'Create and persist a structured Business Visual DNA draft from a saved project brief. Seeds the business context and leaves unresolved research and design fields explicit.',
      inputSchema: {
        type: 'object',
        properties: { projectId: { type: 'string' }, businessContext: { type: 'object' } },
        required: ['projectId']
      }
    },
    {
      name: 'vexolith.business-dna.validate',
      description: 'Validate a Business Visual DNA document, separating structural errors from readiness gaps and enforcing evidence labels, competitor/exemplar research, Three.js, DOM, responsive, rights and performance contracts.',
      inputSchema: {
        type: 'object',
        properties: { document: { type: 'object' } },
        required: ['document']
      }
    },
    {
      name: 'vexolith.business-dna.save',
      description: 'Save or update a valid Business Visual DNA artifact under docs/vexolith/<projectId>/ and register it with the project. Ready/approved status is blocked until all readiness requirements pass.',
      inputSchema: {
        type: 'object',
        properties: { projectId: { type: 'string' }, document: { type: 'object' } },
        required: ['projectId', 'document']
      }
    },
    {
      name: 'vexolith.business-dna.get',
      description: 'Load the persisted Business Visual DNA artifact and its validation/readiness report for a project.',
      inputSchema: {
        type: 'object',
        properties: { projectId: { type: 'string' } },
        required: ['projectId']
      }
    },
    {
      name: 'vexolith.decision.add',
      description: 'Persist a unique design or engineering decision with its rationale, alternatives, and evidence references.',
      inputSchema: {
        type: 'object',
        properties: {
          projectId: { type: 'string' },
          decision: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              summary: { type: 'string' },
              rationale: { type: 'string' },
              alternatives: { type: 'array', items: { type: 'string' } },
              evidence: { type: 'array', items: { type: 'string' } },
              owner: { type: 'string' }
            },
            required: ['id', 'summary']
          }
        },
        required: ['projectId', 'decision']
      }
    },
    {
      name: 'vexolith.project.list',
      description: 'List locally persisted projects, optionally filtered by vertical and workflow phase.',
      inputSchema: {
        type: 'object',
        properties: {
          vertical: { type: 'string', enum: VERTICALS },
          phase: { type: 'string', enum: PHASES },
          limit: { type: 'integer', minimum: 1, maximum: 500 }
        }
      }
    },
    {
      name: 'vexolith.design.palette.recommend',
      description: 'Rank task-aware light/dark palette directions using product, audience, mood and brand constraints; returns semantic roles and baseline contrast evidence.',
      inputSchema: { type: 'object', properties: {
        vertical: { type: 'string' }, scheme: { type: 'string', enum: ['light','dark','auto'] },
        product: { type: 'string' }, audience: { type: 'string' }, mood: { type: 'array', items: { type: 'string' } },
        keywords: { type: 'array', items: { type: 'string' } },
        brandColors: { type: 'object', properties: { canvas: { type: 'string' }, surface: { type: 'string' }, elevated: { type: 'string' }, text: { type: 'string' }, textMuted: { type: 'string' }, primary: { type: 'string' }, secondary: { type: 'string' }, accent: { type: 'string' }, border: { type: 'string' }, success: { type: 'string' }, warning: { type: 'string' }, danger: { type: 'string' } } }
      } }
    },
    {
      name: 'vexolith.motion.recommend',
      description: 'Shortlist motion patterns by purpose, trigger, product context, intensity and implementation mechanism, including reduced-motion alternatives.',
      inputSchema: { type: 'object', properties: {
        context: { type: 'array', items: { type: 'string' } }, purpose: { type: 'string' },
        vertical: { type: 'string' }, tags: { type: 'array', items: { type: 'string' } },
        triggers: { type: 'array', items: { type: 'string', enum: ['load','scroll','hover','focus','click','pointer','time','state'] } },
        intensity: { type: 'string', enum: ['subtle','balanced','expressive'] },
        framework: { type: 'string', enum: ['css','web-animations','motion','javascript','threejs','canvas','view-transitions','css-scroll-timeline','css-sticky','auto'] },
        reducedMotion: { type: 'string', enum: ['static','simplified'] }, limit: { type: 'integer', minimum: 1, maximum: 20 }
      } }
    },
    {
      name: 'vexolith.design.catalog',
      description: 'List palette directions, motion patterns, license-aware libraries, all business vertical research priors and experience archetypes.',
      inputSchema: { type: 'object', properties: {} }
    },
    {
      name: 'vexolith.motion.system.recommend',
      description: 'Build a task-aware motion design system for the selected visual medium. Live Three.js is recommended only when the approved visitor task and business story justify spatial rendering. The legacy requires3D flag cannot select a medium; set visualMedium explicitly. Set hasVisualAnimationBuilder=true when users can visually create, edit or manage animations; this excludes GSAP under its Standard No Charge License restriction.',
      inputSchema: { type: 'object', properties: {
        framework: { type: 'string', enum: ['auto','vanilla','react','vue','svelte'] },
        purpose: { type: 'string' }, context: { type: 'array', items: { type: 'string' } },
        vertical: { type: 'string' }, personality: { type: 'array', items: { type: 'string' } },
        intensity: { type: 'string', enum: ['subtle','balanced','expressive'] },
        features: { type: 'array', items: { type: 'string' } },
        triggers: { type: 'array', items: { type: 'string', enum: ['load','scroll','hover','focus','click','pointer','time','state'] } },
        motionFramework: { type: 'string', enum: ['css','css-scroll-timeline','css-sticky','web-animations','motion','gsap','javascript','svg','canvas','threejs','view-transitions','auto'] },
        visualMedium: { type: 'string', enum: ['live-3d','pre-rendered-3d','webgl-shader','video','photography','svg-canvas','dom-css'] },
        requires3D: { type: 'boolean' }, sceneIntent: { type: 'string' },
        sceneComplexity: { type: 'string', enum: ['low','moderate','high'] },
        assetType: { type: 'string', enum: ['procedural','gltf','shader','mixed'] },
        sceneFeatures: { type: 'array', items: { type: 'string' } }, physics: { type: 'boolean' },
        reducedMotion: { type: 'boolean' },
        licensePolicy: { type: 'string', enum: ['permissive-only','free-commercial'] },
        productKind: { type: 'string', enum: ['website','app','component-library','template-marketplace','agent-tool','other'] },
        allowRestrictedComponents: { type: 'boolean' },
        hasVisualAnimationBuilder: { type: 'boolean' },
        limit: { type: 'integer', minimum: 1, maximum: 20 }
      } }
    },
    {
      name: 'vexolith.3d.stack.recommend',
      description: 'Recommend a framework-compatible Three.js/WebGL stack only after the creative direction selects live-3d. Returns license metadata, optional add-ons, asset pipeline, fallback and performance warnings.',
      inputSchema: { type: 'object', properties: {
        projectId: { type: 'string' },
        version: { type: 'integer', minimum: 1 },
        visualMedium: { type: 'string', enum: ['live-3d'] },
        framework: { type: 'string', enum: ['auto','vanilla','react','vue','svelte'] },
        sceneIntent: { type: 'string' },
        complexity: { type: 'string', enum: ['low','moderate','high'] },
        assetType: { type: 'string', enum: ['procedural','gltf','shader','mixed'] },
        features: { type: 'array', items: { type: 'string' } },
        physics: { type: 'boolean' }, reducedMotion: { type: 'boolean' },
        licensePolicy: { type: 'string', enum: ['permissive-only','free-commercial'] },
        productKind: { type: 'string', enum: ['website','app','component-library','template-marketplace','agent-tool','other'] }
      }, required: ['projectId','version','visualMedium'] }
    },
    {
      name: 'vexolith.design.contrast',
      description: 'Calculate a WCAG-style contrast ratio for two hex colors and the selected usage threshold.',
      inputSchema: {
        type: 'object',
        properties: {
          foreground: { type: 'string' },
          background: { type: 'string' },
          usage: { type: 'string', enum: ['normalText', 'largeText', 'nonText'] }
        },
        required: ['foreground', 'background']
      }
    },
    {
      name: 'vexolith.design.tokens.validate',
      description: 'Validate design token colors, contrast pairs, typography, spacing, motion, and reduced-motion fallbacks.',
      inputSchema: {
        type: 'object',
        properties: { tokens: { type: 'object' } },
        required: ['tokens']
      }
    },
    {
      name: 'vexolith.architecture.validate',
      description: 'Validate page sections, visitor questions, content jobs, primary conversion actions, and DOM/canvas boundaries.',
      inputSchema: {
        type: 'object',
        properties: { architecture: { type: 'object' } },
        required: ['architecture']
      }
    },
    {
      name: 'vexolith.motion.validate',
      description: 'Validate motion sequences for triggers, duration, mobile behavior, reduced-motion mode, fallbacks, and non-hijacking scroll.',
      inputSchema: {
        type: 'object',
        properties: { plan: { type: 'object' } },
        required: ['plan']
      }
    },
    {
      name: 'vexolith.release.evaluate',
      description: 'Evaluate production readiness from evidence-backed release gates. Every visual website/product must pass the selected visual-medium gate; live-3d requires a passing Three.js scene gate, while other approved media require a reasoned not_applicable scene gate. Non-visual deliverables must explicitly document why both visual gates are not applicable.',
      inputSchema: {
        type: 'object',
        properties: {
          projectId: { type: 'string' },
          report: {
            type: 'object',
            properties: {
              deliverableType: { type: 'string', enum: ['visual_website', 'visual_product', 'non_visual'] },
              nonVisualReason: { type: 'string' },
              visualMedium: {
                type: 'object',
                properties: {
                  id: { type: 'string', enum: ['live-3d','pre-rendered-3d','webgl-shader','video','photography','svg-canvas','dom-css'] },
                  rationale: { type: 'string' },
                  businessPurpose: { type: 'string' },
                  signatureMoment: { type: 'string' },
                  fallback: { type: 'string' },
                  mobileAdaptation: { type: 'string' },
                  performanceBudget: {
                    type: 'object',
                    properties: {
                      startupMs: { type: 'number', exclusiveMinimum: 0 },
                      gpuMemoryMB: { type: 'number', exclusiveMinimum: 0 },
                      maxDpr: { type: 'number', exclusiveMinimum: 0 },
                      drawCalls: { type: 'number', exclusiveMinimum: 0 },
                      assetWeightMB: { type: 'number', exclusiveMinimum: 0 }
                    }
                  }
                }
              },
              gates: { type: 'object' }
            }
          }
        },
        required: ['report']
      }
    },
    {
      name: 'vexolith.distribution.targets',
      description: 'List verified AI platform, marketplace, package registry, and manual integration routes with their prerequisites.',
      inputSchema: { type: 'object', properties: {} }
    },
    {
      name: 'vexolith.distribution.readiness',
      description: 'Check platform-specific prerequisites before preparing or submitting a Vexolith plugin listing.',
      inputSchema: {
        type: 'object',
        properties: {
          targetId: { type: 'string' },
          facts: { type: 'object' }
        },
        required: ['targetId', 'facts']
      }
    },
    {
      name: 'vexolith.distribution.record',
      description: 'Record a marketplace submission status locally after an external action. This tool never submits provider forms.',
      inputSchema: {
        type: 'object',
        properties: {
          projectId: { type: 'string' },
          submission: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              status: { type: 'string', enum: ['draft', 'prepared', 'submitted', 'in_review', 'approved', 'rejected', 'published', 'blocked'] },
              url: { type: 'string' },
              notes: { type: 'string' },
              externalReference: { type: 'string' }
            },
            required: ['id', 'status']
          },
          confirmation: { type: 'string' }
        },
        required: ['projectId', 'submission']
      }
    },
    {
      name: 'vexolith.webgl.evaluate',
      description: 'Evaluate whether WebGL has justified value, a confirmed performance budget, and a fallback.',
      inputSchema: {
        type: 'object',
        properties: {
          storytellingValue: { type: 'number', minimum: 0, maximum: 1 },
          spatialValue: { type: 'number', minimum: 0, maximum: 1 },
          interactionValue: { type: 'number', minimum: 0, maximum: 1 },
          brandValue: { type: 'number', minimum: 0, maximum: 1 },
          performanceBudgetAvailable: { type: 'boolean' },
          fallbackAvailable: { type: 'boolean' }
        },
        required: ['performanceBudgetAvailable', 'fallbackAvailable']
      }
    },
    {
      name: 'vexolith.creative-direction.validate',
      description: 'Validate at least two materially different creative directions against the Business Visual DNA and direction-set contract before presenting them to the owner.',
      inputSchema: { type: 'object', properties: { document: { type: 'object' } }, required: ['document'] }
    },
    {
      name: 'vexolith.creative-direction.present',
      description: 'Persist a versioned creative-direction proposal and verify its preview files and SHA-256 digests before it can be approved.',
      inputSchema: { type: 'object', properties: { document: { type: 'object' } }, required: ['document'] }
    },
    {
      name: 'vexolith.creative-direction.approve',
      description: 'Record an explicit owner selection, freeze the approved creative direction snapshot by SHA-256 and persist a versioned artifact. Invoke only after receiving the exact owner confirmation; this tool cannot authenticate the speaker.',
      inputSchema: {
        type: 'object',
        properties: {
          projectId: { type: 'string' },
          version: { type: 'integer', minimum: 1 },
          directionId: { type: 'string' },
          proposalSha256: { type: 'string' },
          approvedBy: { type: 'string' },
          approvalText: { type: 'string' },
          userMessageReference: { type: 'string' }
        },
        required: ['projectId', 'version', 'directionId', 'proposalSha256', 'approvedBy', 'approvalText', 'userMessageReference']
      }
    },
    {
      name: 'vexolith.design-conformance.evaluate',
      description: 'Load the persisted approved design contract, run the local Playwright audit, derive rendered tokens/fonts/sections/assets and browser failures, then compare the result with independent reviewer notes and interaction/motion evidence. The reviewer identity is an asserted host value, not cryptographic authentication.',
      inputSchema: {
        type: 'object',
        properties: {
          projectId: { type: 'string' },
          version: { type: 'integer', minimum: 1 },
          url: { type: 'string' },
          slug: { type: 'string' },
          implementationAgentId: { type: 'string' },
          reviewer: { type: 'object' },
          testedInteractions: { type: 'array', items: { type: 'object' } },
          testedMotionSequences: { type: 'array', items: { type: 'object' } },
          manualChecks: { type: 'array', items: { type: 'object' } }
        },
        required: ['projectId', 'version', 'url', 'implementationAgentId', 'reviewer', 'manualChecks']
      }
    },
    {
      name: 'vexolith.benchmark.run.create',
      description: 'Create a fresh disposable benchmark project directory and immutable run manifest with model, host, Vexolith versions, exact prompt hash and an isolated append-only event log.',
      inputSchema: { type: 'object', properties: { manifest: { type: 'object' } }, required: ['manifest'] }
    },
    {
      name: 'vexolith.benchmark.run.append',
      description: 'Append a hash-chained benchmark event. Events are append-only; sealed or aborted runs cannot be changed.',
      inputSchema: {
        type: 'object',
        properties: { benchmarkId: { type: 'string' }, runId: { type: 'string' }, event: { type: 'object' } },
        required: ['benchmarkId', 'runId', 'event']
      }
    },
    {
      name: 'vexolith.benchmark.run.verify',
      description: 'Verify benchmark manifest validity, fresh-project isolation and the hash chain of all recorded run events.',
      inputSchema: {
        type: 'object',
        properties: { benchmarkId: { type: 'string' }, runId: { type: 'string' } },
        required: ['benchmarkId', 'runId']
      }
    },
    {
      name: 'vexolith.design-brain.plan',
      description: 'Compile the business brief, vertical playbook, visitor journey, Taste, observed reference cards, proposed creative direction, assets, visual-medium decision, motion and responsive rules into a Vexolith-owned implementation contract. Returns concrete readiness gaps; it does not invent missing facts or claim visual quality from a complete schema.',
      inputSchema: {
        type: 'object',
        properties: {
          input: {
            type: 'object',
            properties: {
              business: { type: 'object' },
              experience: { type: 'object' },
              subverticalResearch: { type: 'object', properties: {
                businessModelDifferentiation: { type: 'string' },
                decisionCriteria: { type: 'array', items: { type: 'string' } },
                customerProof: { type: 'array', items: { type: 'string' } },
                uniqueJourney: { type: 'string' },
                conversionDifference: { type: 'string' },
                mobileJourney: { type: 'string' },
                antiPatterns: { type: 'array', items: { type: 'string' } },
                competitorsUnavailableReason: { type: 'string' },
                competitorPatterns: { type: 'array', items: { type: 'object', properties: {
                  url: { type: 'string' },
                  evidenceStatus: { type: 'string', enum: ['observed'] },
                  artifactPath: { type: 'string' },
                  sha256: { type: 'string' },
                  observedMechanic: { type: 'string' },
                  visitorNeed: { type: 'string' },
                  transferablePattern: { type: 'string' },
                  originalAdaptation: { type: 'string' }
                } } }
              } },
              direction: { type: 'object' },
              references: {
                type: 'array',
                items: { type: 'object', properties: {
                  url: { type: 'string' },
                  evidenceStatus: { type: 'string', enum: ['observed','inferred','unavailable','unverified'] },
                  artifactPath: { type: 'string' },
                  sha256: { type: 'string' },
                  observedMechanic: { type: 'string' },
                  transferablePrinciple: { type: 'string' },
                  originalAdaptation: { type: 'string' }
                } }
              },
              taste: { type: 'object' },
              medium: { type: 'object' },
              assets: { type: 'array', items: { type: 'object' } },
              motion: { type: 'object' },
              responsive: { type: 'object' }
            },
            required: ['business']
          }
        },
        required: ['input']
      }
    },
    {
      name: 'vexolith.visual-critic.evaluate',
      description: 'Evaluate the rendered site using ten visual/UX craft dimensions. Verify SHA-256 hashes for desktop, tablet, mobile and reduced-motion screenshots under the project root; reject self-review; require evidence-backed scores, repair directives and acceptance criteria; return pass, repair_required or blocked plus prioritised repairs. Reviewer identity remains host-asserted.',
      inputSchema: {
        type: 'object',
        properties: {
          review: {
            type: 'object',
            properties: {
              projectId: { type: 'string' },
              version: { type: 'integer', minimum: 1 },
              selectedDirectionId: { type: 'string' },
              approvedDirectionSha256: { type: 'string' },
              implementationAgentId: { type: 'string' },
              reviewerId: { type: 'string' },
              screenshots: { type: 'array', items: { type: 'object' } },
              dimensions: { type: 'object' },
              defects: { type: 'array', items: { type: 'object' } }
            },
            required: ['projectId','version','selectedDirectionId','approvedDirectionSha256','implementationAgentId','reviewerId']
          }
        },
        required: ['review']
      }
    }
  ]
}));

server.setRequestHandler(CallToolsRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case 'vexolith.runtime.status': return vexolithRuntimeStatus();
    case 'vexolith.evidence.verify': return vexolithEvidenceVerify(args);
    case 'vexolith.reference.analyze': return vexolithReferenceAnalyze(args);
    case 'vexolith.strategy': return vexolithStrategy(args);
    case 'vexolith.reference': return vexolithReference(args);
    case 'vexolith.architecture': return vexolithArchitecture(args);
    case 'vexolith.tokens': return vexolithTokens(args);
    case 'vexolith.scene': return vexolithScene(args);
    case 'vexolith.audit': return vexolithAudit(args);
    case 'vexolith.role-map': return vexolithRoleMap(args);
    case 'vexolith.genome.create': return vexolithGenomeCreate(args);
    case 'vexolith.genome.mutate': return vexolithGenomeMutate(args);
    case 'vexolith.genome.breed': return vexolithGenomeBreed(args);
    case 'vexolith.genome.fitness': return vexolithGenomeFitness(args);
    case 'vexolith.genome.list': return vexolithGenomeList(args);
    case 'vexolith.federation.status': return vexolithFederationStatus(args);
    case 'vexolith.visual.audit': return vexolithVisualAudit(args);
    case 'vexolith.reference.capture': return vexolithReferenceCapture(args);
    case 'vexolith.project.create': return vexolithProjectCreate(args);
    case 'vexolith.project.get': return vexolithProjectGet(args);
    case 'vexolith.project.advance': return vexolithProjectAdvance(args);
    case 'vexolith.reference.add': return vexolithReferenceAdd(args);
    case 'vexolith.vertical.get': return vexolithVerticalGet(args);
    case 'vexolith.business-dna.create': return vexolithBusinessDnaCreate(args);
    case 'vexolith.business-dna.validate': return vexolithBusinessDnaValidate(args);
    case 'vexolith.business-dna.save': return vexolithBusinessDnaSave(args);
    case 'vexolith.business-dna.get': return vexolithBusinessDnaGet(args);
    case 'vexolith.webgl.evaluate': return vexolithWebGLEvaluate(args);
    case 'vexolith.creative-direction.validate': return vexolithCreativeDirectionValidate(args);
    case 'vexolith.creative-direction.present': return vexolithCreativeDirectionPresent(args);
    case 'vexolith.creative-direction.approve': return vexolithCreativeDirectionApprove(args);
    case 'vexolith.design-conformance.evaluate': return vexolithDesignConformanceEvaluate(args);
    case 'vexolith.benchmark.run.create': return vexolithBenchmarkRunCreate(args);
    case 'vexolith.benchmark.run.append': return vexolithBenchmarkRunAppend(args);
    case 'vexolith.benchmark.run.verify': return vexolithBenchmarkRunVerify(args);
    case 'vexolith.design-brain.plan': return vexolithDesignBrainPlan(args);
    case 'vexolith.visual-critic.evaluate': return vexolithVisualCriticEvaluate(args);
    case 'vexolith.decision.add': return vexolithDecisionAdd(args);
    case 'vexolith.project.list': return vexolithProjectList(args);
    case 'vexolith.design.palette.recommend': return vexolithCoreResult({ ok: true, ...recommendPalettes(args) });
    case 'vexolith.motion.recommend': return vexolithCoreResult({ ok: true, ...recommendMotion(args) });
    case 'vexolith.design.catalog': return vexolithCoreResult({ ok: true, catalog: { ...listVisualCatalog(), libraries: listMotionLibraries(), designBrain: listDesignBrainCatalog(), businessVisualDNA: { verticals: businessVerticalMatrix.verticals, experienceArchetypes: experienceArchetypes.archetypes } } });
    case 'vexolith.motion.system.recommend': return vexolithCoreResult({ ok: true, ...recommendMotionSystem(args) });
    case 'vexolith.3d.stack.recommend': return vexolith3DStackRecommend(args);
    case 'vexolith.design.contrast': return vexolithContrastCheck(args);
    case 'vexolith.design.tokens.validate': return vexolithTokenValidate(args);
    case 'vexolith.architecture.validate': return vexolithArchitectureValidate(args);
    case 'vexolith.motion.validate': return vexolithMotionValidate(args);
    case 'vexolith.release.evaluate': return vexolithReleaseEvaluate(args);
    case 'vexolith.distribution.targets': return vexolithDistributionTargets(args);
    case 'vexolith.distribution.readiness': return vexolithDistributionReadiness(args);
    case 'vexolith.distribution.record': return vexolithDistributionRecord(args);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
});

const transport = new StdioServerTransport();
server.connect(transport);
const closeWorkers = () => { rustEngine.close(); pythonEngine.close(); };
process.stdin.once('end', closeWorkers);
process.once('SIGINT', () => { closeWorkers(); process.exit(130); });
process.once('SIGTERM', () => { closeWorkers(); process.exit(143); });
console.error('Vexolith MCP server running on stdio (52 tools, including optional Rust/Python workers)');

// MCP schemas defined at top of file
