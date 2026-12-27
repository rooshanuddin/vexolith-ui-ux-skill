#!/usr/bin/env node
'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, '.dist', 'plugins');
const TEMPLATE_ROOT = path.join(ROOT, 'distribution', 'templates');
const ROOT_PACKAGE = require(path.join(ROOT, 'package.json'));

const PROVIDERS = [
  { id: 'agent-plugin', template: 'agent-plugin', runtime: true, description: 'Portable local Agent Plugin for compatible local-stdio hosts.' },
  { id: 'vscode-copilot', template: 'agent-plugin', runtime: true, description: 'VS Code Copilot Agent Plugin 1.0 bundle with a native Skill and bundled local MCP server.' },
  { id: 'qwen-code', template: 'qwen-code', runtime: true, description: 'Qwen Code distribution of the portable Agent Plugin format.' },
  { id: 'openai-skills', template: 'openai-skills', runtime: false, description: 'Skills-only OpenAI directory draft; public MCP requires a separately deployed remote endpoint.' },
  { id: 'antigravity', template: 'antigravity', runtime: true, description: 'Native Google Antigravity plugin package.' },
  { id: 'claude', template: 'claude', runtime: true, description: 'Claude Code plugin bundle with local stdio MCP server.' },
  { id: 'cursor', template: 'cursor', runtime: true, description: 'Cursor plugin bundle with skills and local stdio MCP server.' },
  { id: 'gemini-cli', template: 'gemini-cli', runtime: true, description: 'Gemini CLI extension with context and local MCP server.' },
  { id: 'opencode', template: 'opencode', runtime: false, description: 'Native OpenCode command plugin; connect MCP using the generated config example.' },
  { id: 'cline', template: 'cline', runtime: false, description: 'Cline MCP submission/install guide.' }
];

async function copyDirectory(source, destination, options = {}) {
  await fs.cp(source, destination, {
    recursive: true,
    force: true,
    filter: async entry => {
      const relative = path.relative(source, entry).split(path.sep).join('/');
      if (!relative) return true;
      if (relative.split('/').some(part =>
        part === 'node_modules' || part === '.git' || part === '.vexolith' ||
        part === '.dist' || part === 'target' || part === '__pycache__' ||
        part === '.venv' || part === '.pytest_cache' || part.endsWith('.egg-info')
      )) return false;
      if (relative.endsWith('.pyc') || relative.endsWith('.pyo')) return false;
      if (options.excludePackageLock && relative.endsWith('package-lock.json')) return false;
      return true;
    }
  });
}

async function ensureExists(relative) {
  const full = path.join(ROOT, relative);
  await fs.access(full);
  return full;
}

async function writeJson(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(value, null, 2) + '\n', 'utf8');
}

async function copySkill(providerRoot) {
  const skillRoot = path.join(providerRoot, 'skills', 'vexolith');
  await fs.mkdir(skillRoot, { recursive: true });
  await fs.copyFile(await ensureExists('SKILL.md'), path.join(skillRoot, 'SKILL.md'));
  await copyDirectory(await ensureExists('knowledge'), path.join(skillRoot, 'knowledge'));
}

async function copyAssets(providerRoot) {
  const assetDir = path.join(providerRoot, 'assets');
  await fs.mkdir(assetDir, { recursive: true });
  await fs.copyFile(
    await ensureExists('assets/vexolith-mark.svg'),
    path.join(assetDir, 'vexolith-mark.svg')
  );
}

async function copyRuntime(providerRoot) {
  for (const relative of [
    'mcp-server',
    'packages',
    'reference-engine',
    'contracts',
    'python',
    'rust',
    'design-genome',
    'knowledge'
  ]) {
    await copyDirectory(await ensureExists(relative), path.join(providerRoot, relative));
  }
  await fs.copyFile(await ensureExists('LICENSE'), path.join(providerRoot, 'LICENSE'));
  await copyAssets(providerRoot);
  await writeJson(path.join(providerRoot, 'vexolith-package.json'), {
    name: 'vexolith',
    version: ROOT_PACKAGE.version,
    generatedFrom: 'rooshanuddin/vexolith-ui-ux-skill',
    generatedAt: new Date().toISOString(),
    note: 'Generated local integration bundle. Not a statement of marketplace approval.'
  });
}

async function buildProvider(provider) {
  const template = path.join(TEMPLATE_ROOT, provider.template);
  const output = path.join(DIST, provider.id);
  await fs.access(template);
  await copyDirectory(template, output);
  await copySkill(output);

  if (provider.id === 'opencode') {
    const defaultSkillRoot = path.join(output, 'skills', 'vexolith');
    const nativeSkillRoot = path.join(output, 'skills', 'vexolith-opencode');
    await fs.rename(defaultSkillRoot, nativeSkillRoot);
    const skillFile = path.join(nativeSkillRoot, 'SKILL.md');
    const skillText = await fs.readFile(skillFile, 'utf8');
    const updatedSkill = skillText.replace(/^name:\s*vexolith\s*$/m, 'name: vexolith-opencode');
    if (updatedSkill === skillText) throw new Error('OpenCode bundle source Skill is missing the canonical name: vexolith frontmatter.');
    await fs.writeFile(skillFile, updatedSkill, 'utf8');
  }

  if (provider.id === 'qwen-code') {
    const portableTemplate = path.join(TEMPLATE_ROOT, 'agent-plugin');
    await fs.copyFile(path.join(portableTemplate, 'plugin.json'), path.join(output, 'plugin.json'));
    await fs.copyFile(path.join(portableTemplate, 'mcp.json'), path.join(output, 'mcp.json'));
    await fs.copyFile(path.join(portableTemplate, 'mcp-bootstrap.js'), path.join(output, 'mcp-bootstrap.js'));
  }

  if (provider.runtime) {
    await copyRuntime(output);
  } else {
    await copyAssets(output);
    await fs.copyFile(await ensureExists('LICENSE'), path.join(output, 'LICENSE'));
  }

  if (provider.id === 'agent-plugin' || provider.id === 'qwen-code' || provider.id === 'vscode-copilot') {
    await writeJson(path.join(output, 'plugin.json'), {
      $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
      name: 'vexolith',
      version: ROOT_PACKAGE.version,
      description: 'Evidence-driven design engineering skill and local MCP server for coding agents.',
      author: { name: 'Rooshan Uddin Shaikh', url: 'https://github.com/rooshanuddin' },
      homepage: 'https://github.com/rooshanuddin/vexolith-ui-ux-skill',
      repository: 'https://github.com/rooshanuddin/vexolith-ui-ux-skill',
      license: 'MIT',
      keywords: ['design-engineering', 'agent-skill', 'mcp', 'web-design', 'browser-research']
    });
  }

  if (provider.id === 'openai-skills') {
    const file = path.join(output, 'plugin.json');
    const manifest = JSON.parse(await fs.readFile(file, 'utf8'));
    manifest.version = ROOT_PACKAGE.version;
    await writeJson(file, manifest);
  }

  if (provider.id === 'antigravity') {
    const file = path.join(output, '.antigravity-plugin', 'plugin.json');
    const manifest = JSON.parse(await fs.readFile(file, 'utf8'));
    manifest.version = ROOT_PACKAGE.version;
    await writeJson(file, manifest);
  }

  if (provider.id === 'claude') {
    const file = path.join(output, '.claude-plugin', 'plugin.json');
    const manifest = JSON.parse(await fs.readFile(file, 'utf8'));
    manifest.version = ROOT_PACKAGE.version;
    await writeJson(file, manifest);
  }

  if (provider.id === 'cursor') {
    const file = path.join(output, '.cursor-plugin', 'plugin.json');
    const manifest = JSON.parse(await fs.readFile(file, 'utf8'));
    manifest.version = ROOT_PACKAGE.version;
    await writeJson(file, manifest);
  }

  if (provider.id === 'gemini-cli') {
    const file = path.join(output, 'gemini-extension.json');
    const manifest = JSON.parse(await fs.readFile(file, 'utf8'));
    manifest.version = ROOT_PACKAGE.version;
    await writeJson(file, manifest);
  }

  if (provider.id === 'opencode') {
    const file = path.join(output, 'package.json');
    const manifest = JSON.parse(await fs.readFile(file, 'utf8'));
    manifest.version = ROOT_PACKAGE.version;
    await writeJson(file, manifest);
  }

  await fs.writeFile(
    path.join(output, 'VEXOLITH-PACKAGE-STATUS.md'),
    [
      '# Vexolith package status',
      '',
      '**Build:** generated from the current repository branch.',
      '**Version:** ' + ROOT_PACKAGE.version,
      '**Provider target:** ' + provider.id,
      '**Contents:** ' + provider.description,
      '',
      'This package is for local compatibility testing. It is not proof of provider approval,',
      'official listing, production readiness, or support for every host version.',
      ''
    ].join('\n'),
    'utf8'
  );

  return { provider: provider.id, output: path.relative(ROOT, output).split(path.sep).join('/') };
}

async function main() {
  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(DIST, { recursive: true });
  const results = [];
  for (const provider of PROVIDERS) {
    results.push(await buildProvider(provider));
  }
  await writeJson(path.join(DIST, 'build-manifest.json'), {
    schemaVersion: 1,
    version: ROOT_PACKAGE.version,
    generatedAt: new Date().toISOString(),
    providers: results
  });
  console.log('Built ' + results.length + ' Vexolith provider packages under .dist/plugins/.');
  for (const item of results) console.log(' - ' + item.provider + ': ' + item.output);
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
