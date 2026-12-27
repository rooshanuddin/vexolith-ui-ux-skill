#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const outputRoot = path.join(root, '.dist', 'plugins');
const rootPackage = require(path.join(root, 'package.json'));
const errors = [];

function exists(relative) {
  const full = path.join(outputRoot, relative);
  if (!fs.existsSync(full)) errors.push('Missing generated file: ' + relative);
  return full;
}

function read(relative) {
  const file = exists(relative);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}

function json(relative) {
  try {
    return JSON.parse(read(relative));
  } catch (error) {
    errors.push('Invalid JSON in ' + relative + ': ' + error.message);
    return null;
  }
}

function npmPackDryRun(cwd) {
  const args = ['pack', '--dry-run', '--json'];
  const options = {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  };
  // npm sets npm_execpath for scripts on every supported platform. Calling
  // its JS entry through the current Node binary avoids Windows .cmd spawning.
  if (process.env.npm_execpath && fs.existsSync(process.env.npm_execpath)) {
    return JSON.parse(execFileSync(process.execPath, [process.env.npm_execpath, ...args], options));
  }
  const command = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  return JSON.parse(execFileSync(command, args, {
    ...options,
    shell: process.platform === 'win32'
  }));
}

function checkVersion(manifest, relative) {
  if (manifest && manifest.version !== rootPackage.version) {
    errors.push(relative + ' version does not match root package version');
  }
}

const providers = [
  'agent-plugin', 'qwen-code', 'openai-skills', 'antigravity', 'claude',
  'cursor', 'gemini-cli', 'opencode', 'cline', 'vscode-copilot'
];

const buildManifest = json('build-manifest.json');
if (buildManifest) {
  if (buildManifest.version !== rootPackage.version) errors.push('Build manifest version mismatch');
  for (const provider of providers) {
    if (!buildManifest.providers.some(item => item.provider === provider)) {
      errors.push('Build manifest is missing provider: ' + provider);
    }
  }
}

for (const provider of providers) {
  const base = provider + '/';
  const skillRoot = provider === 'opencode' ? 'skills/vexolith-opencode/' : 'skills/vexolith/';
  const skill = read(base + skillRoot + 'SKILL.md');
  if (skill && !skill.includes('### 10. Ecosystem and marketplace distribution')) {
    errors.push(provider + ' bundle does not contain the current Vexolith workflow');
  }
  exists(base + skillRoot + 'knowledge/marketplace/targets.json');
  exists(base + skillRoot + 'knowledge/design-brain/vertical-playbooks.json');
  if (skill && !skill.includes('vexolith.design-brain.plan')) errors.push(provider + ' bundle is missing the Design Brain workflow');
  exists(base + 'assets/vexolith-mark.svg');
  if (!['openai-skills', 'opencode', 'cline'].includes(provider)) {
    exists(base + 'mcp-server/index.js');
    exists(base + 'reference-engine/capture.js');
    exists(base + 'reference-engine/local-audit.js');
    exists(base + 'contracts/schemas/intelligence-context.schema.json');
    exists(base + 'contracts/schemas/worker-request.schema.json');
    exists(base + 'python/src/vexolith_intelligence/worker.py');
    exists(base + 'python/pyproject.toml');
    exists(base + 'rust/Cargo.toml');
    exists(base + 'rust/crates/vexolith-engine/src/main.rs');
    const bundledMcp = fs.readFileSync(path.join(outputRoot, base, 'mcp-server/index.js'), 'utf8');
    const bundledToolCount = bundledMcp.split("name: 'vexolith.").length - 1;
    if (bundledToolCount !== 52) errors.push(provider + ': expected 52 bundled MCP tools, found ' + bundledToolCount);
    if (!bundledMcp.includes('vexolith.visual.audit')) errors.push(provider + ': local visual audit tool is missing');
    if (!bundledMcp.includes('vexolith.visual-critic.evaluate')) errors.push(provider + ': independent visual critic tool is missing');

    exists(base + 'packages/core/design-contracts.js');
    exists(base + 'packages/core/design-brain.js');
    exists(base + 'packages/core/visual-critic.js');
    exists(base + 'knowledge/design-brain/vertical-playbooks.json');
    exists(base + 'packages/core/visual-system.js');
    exists(base + 'packages/core/motion-architecture.js');
    exists(base + 'knowledge/motion/library-registry.json');
    exists(base + 'knowledge/motion/system.md');
    exists(base + 'knowledge/3d/scene-architecture.md');
    exists(base + 'knowledge/design-system/visual-catalog.json');
  }
}

const agent = json('agent-plugin/plugin.json');
checkVersion(agent, 'agent-plugin/plugin.json');
if (agent && agent.$schema !== 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json') {
  errors.push('Portable Agent Plugin schema declaration is incorrect');
}
const portableMcp = json('agent-plugin/mcp.json');
if (portableMcp && portableMcp.mcpServers?.vexolith?.type !== 'stdio') {
  errors.push('Portable Agent Plugin must declare the local MCP transport as stdio');
}
for (const provider of ['agent-plugin', 'qwen-code', 'vscode-copilot']) {
  const base = path.join(outputRoot, provider);
  const manifest = JSON.parse(fs.readFileSync(path.join(base, 'plugin.json'), 'utf8'));
  const config = JSON.parse(fs.readFileSync(path.join(base, 'mcp.json'), 'utf8'));
  const entry = config.mcpServers && config.mcpServers.vexolith;
  if (!manifest.$schema || !config.$schema || manifest.$schema.replace('/plugin.schema.json', '') !== config.$schema.replace('/mcp.schema.json', '')) {
    errors.push(provider + ': plugin.json and mcp.json must target the same Agent Plugins schema version');
  }
  if (!fs.existsSync(path.join(base, 'mcp-bootstrap.js'))) {
    errors.push(provider + ': bundled MCP bootstrap script is missing');
  }
  if (!entry || !String(entry.args?.[0] || '').endsWith('mcp-bootstrap.js')) {
    errors.push(provider + ': MCP config must launch the dependency bootstrap');
  }
  if (!String(entry?.env?.VEXOLITH_PROJECT_ROOT || '').includes('${PLUGIN_DATA}')) {
    errors.push(provider + ': MCP project data must be stored under PLUGIN_DATA');
  }
}


const vscodeCopilot = json('vscode-copilot/plugin.json');
checkVersion(vscodeCopilot, 'vscode-copilot/plugin.json');
if (vscodeCopilot && vscodeCopilot.name !== 'vexolith') errors.push('VS Code Copilot Agent Plugin must use the portable Vexolith plugin identity');
const vscodeCopilotMcp = json('vscode-copilot/mcp.json');
if (vscodeCopilotMcp && vscodeCopilotMcp.mcpServers?.vexolith?.type !== 'stdio') {
  errors.push('VS Code Copilot plugin must bundle the local stdio MCP server');
}
if (!fs.existsSync(path.join(outputRoot, 'vscode-copilot', 'skills', 'vexolith', 'SKILL.md'))) {
  errors.push('VS Code Copilot plugin must bundle the native Vexolith Skill');
}

const qwen = json('qwen-code/plugin.json');
checkVersion(qwen, 'qwen-code/plugin.json');
if (qwen && qwen.name !== 'vexolith') errors.push('Qwen Code bundle must use the portable Vexolith plugin identity');
const qwenMcp = json('qwen-code/mcp.json');
if (qwenMcp && qwenMcp.mcpServers?.vexolith?.type !== 'stdio') {
  errors.push('Qwen Code bundle must declare a local stdio MCP transport');
}

const openai = json('openai-skills/plugin.json');
checkVersion(openai, 'openai-skills/plugin.json');
if (openai && openai.extensions?.['com.openai']?.onboardingSkill !== './skills/vexolith/SKILL.md') {
  errors.push('OpenAI package onboarding skill path is incorrect');
}
if (fs.existsSync(path.join(outputRoot, 'openai-skills', 'mcp.json'))) {
  errors.push('OpenAI public-directory draft must not include the local stdio MCP server');
}

const antigravity = json('antigravity/.antigravity-plugin/plugin.json');
checkVersion(antigravity, 'antigravity/.antigravity-plugin/plugin.json');
if (antigravity && (!antigravity.logo || !Array.isArray(antigravity.suggestedPrompts) || antigravity.suggestedPrompts.length > 3)) {
  errors.push('Antigravity manifest must contain bundled logo and no more than three suggested prompts');
}
const antigravityMcp = json('antigravity/mcp_config.json');
if (!String(antigravityMcp?.mcpServers?.vexolith?.args?.[0] || '').includes('\${PLUGIN_ROOT}')) {
  errors.push('Antigravity MCP config must use PLUGIN_ROOT for bundled runtime paths');
}
if (!String(antigravityMcp?.mcpServers?.vexolith?.env?.VEXOLITH_PROJECT_ROOT || '').includes('\${PLUGIN_DATA}')) {
  errors.push('Antigravity MCP config must persist project state under PLUGIN_DATA');
}

const claude = json('claude/.claude-plugin/plugin.json');
checkVersion(claude, 'claude/.claude-plugin/plugin.json');
const claudeMcp = json('claude/.mcp.json');
if (!String(claudeMcp?.mcpServers?.vexolith?.args?.[0] || '').includes('\${CLAUDE_PLUGIN_ROOT}')) {
  errors.push('Claude MCP config must resolve the plugin root at runtime');
}

const cursor = json('cursor/.cursor-plugin/plugin.json');
checkVersion(cursor, 'cursor/.cursor-plugin/plugin.json');
const cursorMcp = json('cursor/mcp.json');
if (!String(cursorMcp?.mcpServers?.vexolith?.args?.[0] || '').includes('\${CURSOR_PLUGIN_ROOT}')) {
  errors.push('Cursor MCP config must use CURSOR_PLUGIN_ROOT for bundled runtime paths');
}

const gemini = json('gemini-cli/gemini-extension.json');
checkVersion(gemini, 'gemini-cli/gemini-extension.json');
if (!String(gemini?.mcpServers?.vexolith?.args?.[0] || '').includes('\${extensionPath}')) {
  errors.push('Gemini extension MCP config must use extensionPath');
}

const openCode = json('opencode/package.json');
checkVersion(openCode, 'opencode/package.json');
const openCodeMcpConfig = json('opencode/opencode.jsonc');
if (openCodeMcpConfig?.mcp?.servers?.vexolith?.type !== 'local' ||
    !Array.isArray(openCodeMcpConfig?.mcp?.servers?.vexolith?.command) ||
    openCodeMcpConfig?.mcp?.vexolith) {
  errors.push('OpenCode config example must use the V2 mcp.servers shape for a local Vexolith server');
}
const openCodeSource = read('opencode/src/index.ts');
if (!openCodeSource.includes('Plugin.define') || !openCodeSource.includes('ctx.skill.transform') || !openCodeSource.includes('ctx.skill.reload') || !openCodeSource.includes('Skill.ID.make("vexolith-opencode")') || !openCodeSource.includes('ctx.command.transform') || !openCodeSource.includes('ctx.command.reload')) {
  errors.push('OpenCode package does not register its native command through the official plugin API');
}
if (!openCodeSource.includes('existing.path !== skillPath') || !openCodeSource.includes('left that user-owned skill untouched')) {
  errors.push('OpenCode plugin must protect an unrelated pre-existing Vexolith skill ID');
}
if (!openCodeSource.includes('fileURLToPath(import.meta.url)')) {
  errors.push('OpenCode plugin must resolve bundled skill files relative to the installed package');
}
if (!openCode?.exports?.['.']) errors.push('OpenCode package must declare its server entry export');
if (!openCode?.files?.includes('skills')) {
  errors.push('OpenCode npm package must include the generated skills directory in its files allowlist');
}
if (!read('opencode/skills/vexolith-opencode/SKILL.md').includes('Business Visual DNA') || !read('opencode/skills/vexolith-opencode/SKILL.md').includes('name: vexolith-opencode')) {
  errors.push('OpenCode package is missing the current Vexolith Business Visual DNA skill');
}
if (!fs.existsSync(path.join(outputRoot, 'opencode', 'skills', 'vexolith-opencode', 'knowledge', 'business-visual-dna', 'system.md'))) {
  errors.push('OpenCode package is missing Business Visual DNA knowledge files');
}

try {
  const packed = npmPackDryRun(path.join(outputRoot, 'opencode'));
  const packedFiles = new Set((packed[0]?.files || []).map(file => file.path));
  for (const required of [
    'src/index.ts',
    'skills/vexolith-opencode/SKILL.md',
    'skills/vexolith-opencode/knowledge/business-visual-dna/system.md',
    'skills/vexolith-opencode/knowledge/business-visual-dna/vertical-matrix.json',
    'skills/vexolith-opencode/knowledge/design-workflow/benchmark-and-approval.md',
    'skills/vexolith-opencode/knowledge/design-workflow/reference-research.md',
    'skills/vexolith-opencode/knowledge/3d/scene-architecture.md',
    'LICENSE'
  ]) {
    if (!packedFiles.has(required)) errors.push('OpenCode npm package archive is missing: ' + required);
  }
} catch (error) {
  errors.push('OpenCode npm pack --dry-run validation failed: ' + error.message);
}

try {
  const packedRoot = npmPackDryRun(root);
  const rootFiles = new Set((packedRoot[0]?.files || []).map(file => file.path));
  for (const required of [
    'SKILL.md',
    'knowledge/business-visual-dna/system.md',
    'knowledge/design-workflow/benchmark-and-approval.md',
    'knowledge/design-workflow/reference-research.md',
    'distribution/agent-support.json',
    'scripts/cli.js',
    'scripts/installer-core.js',
    'scripts/mcp-healthcheck.js',
    'scripts/run-tests.js',
    'mcp-server/index.js',
    'mcp-server/package-lock.json',
    'packages/core/motion-architecture.js'
  ]) {
    if (!rootFiles.has(required)) errors.push('Universal installer package archive is missing: ' + required);
  }
} catch (error) {
  errors.push('Universal installer npm pack --dry-run failed: ' + error.message);
}

const clineGuide = read('cline/llms-install.md');
if (!clineGuide.includes('VEXOLITH_PROJECT_ROOT') || !clineGuide.includes('"autoApprove": []')) {
  errors.push('Cline install guide must document project scope and no auto-approved MCP tools');
}

if (errors.length) {
  console.error('Provider plugin validation failed:');
  errors.forEach(error => console.error(' - ' + error));
  process.exit(1);
}
console.log('Validated ' + providers.length + ' provider packages and their plugin, MCP, skill, runtime and scope manifests.');
