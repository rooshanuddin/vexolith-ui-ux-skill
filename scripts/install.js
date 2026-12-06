#!/usr/bin/env node
/**
 * vexolith-ui-ux-skill — Unified Installer
 * Installs the Vexolith skill into any supported agent harness.
 *
 * Usage:
 *   node scripts/install.js <harness>
 *
 * Harnesses: claude-code, codex, opencode, cursor, qwen-code, deepseek,
 *            antigravity, chatgpt, generic, all, mcp
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const SKILL_MD = path.join(__dirname, '..', 'SKILL.md');
const MCP_SERVER = path.join(__dirname, '..', 'mcp-server', 'index.js');
const PLUGIN_DIR = path.join(__dirname, '..', '.claude-plugin');
const REPO_ROOT = path.join(__dirname, '..');

const HOME = process.env.HOME || process.env.USERPROFILE;

const harnesses = {
  claudeCode: {
    name: 'Claude Code',
    skillDir: path.join(HOME, '.claude', 'skills', 'vexolith-ui-ux-skill'),
    pluginDir: path.join(HOME, '.claude', 'plugins', 'vexolith-ui-ux-skill'),
    installMsg: 'Installed to .claude/skills/vexolith-ui-ux-skill/SKILL.md',
    pluginMsg: 'Plugin copied to .claude/plugins/vexolith-ui-ux-skill',
  },
  codex: {
    name: 'Codex CLI',
    skillDir: path.join(HOME, '.codex', 'skills', 'vexolith-ui-ux-skill'),
    installMsg: 'Installed to .codex/skills/vexolith-ui-ux-skill/SKILL.md',
  },
  opencode: {
    name: 'OpenCode',
    skillDir: path.join(HOME, '.config', 'opencode', 'skills', 'vexolith-ui-ux-skill'),
    installMsg: 'Installed to .config/opencode/skills/vexolith-ui-ux-skill/SKILL.md',
  },
  cursor: {
    name: 'Cursor',
    skillDir: path.join(HOME, '.cursor', 'skills', 'vexolith-ui-ux-skill'),
    installMsg: 'Installed to .cursor/skills/vexolith-ui-ux-skill/SKILL.md',
  },
  qwenCode: {
    name: 'Qwen Code',
    skillDir: path.join(HOME, '.qwen-code', 'skills', 'vexolith-ui-ux-skill'),
    installMsg: 'Installed to .qwen-code/skills/vexolith-ui-ux-skill/SKILL.md',
  },
  deepseek: {
    name: 'DeepSeek Harness',
    skillDir: path.join(HOME, '.deepseek', 'skills', 'vexolith-ui-ux-skill'),
    installMsg: 'Installed to .deepseek/skills/vexolith-ui-ux-skill/SKILL.md',
  },
  antigravity: {
    name: 'Antigravity',
    skillDir: path.join(HOME, '.antigravity', 'skills', 'vexolith-ui-ux-skill'),
    installMsg: 'Installed to .antigravity/skills/vexolith-ui-ux-skill/SKILL.md',
  },
  chatgpt: {
    name: 'ChatGPT / Custom GPT',
    skillDir: null,
    installMsg: 'Upload SKILL.md as knowledge file or add to system instructions',
  },
  generic: {
    name: 'Generic / Any harness',
    skillDir: null,
    installMsg: 'Copy SKILL.md to your harness skills directory',
  },
};

function copySkill(toDir) {
  fs.mkdirSync(toDir, { recursive: true });
  fs.copyFileSync(SKILL_MD, path.join(toDir, 'SKILL.md'));
  console.log(`  ✓ Copied SKILL.md → ${toDir}`);
}

function installHarness(key) {
  const h = harnesses[key];
  console.log(`\n📦 Installing for ${h.name}...`);
  if (h.skillDir) {
    copySkill(h.skillDir);
    console.log(`  ${h.installMsg}`);
  } else {
    console.log(`  ${h.installMsg}`);
  }
  // Also copy plugin dir for Claude Code
  if (key === 'claudeCode') {
    fs.mkdirSync(h.pluginDir, { recursive: true });
    fs.cpSync(PLUGIN_DIR, h.pluginDir, { recursive: true });
    console.log(`  ${h.pluginMsg}`);
  }
}

function installMCP() {
  console.log('\n🔌 MCP Server setup:');
  console.log(`  Server: ${MCP_SERVER}`);
  console.log(`  Add to your harness MCP config:`);
  console.log(JSON.stringify({
    mcpServers: {
      vexolith: {
        command: 'node',
        args: [path.resolve(MCP_SERVER)],
      },
    },
  }, null, 2));
}

const args = process.argv.slice(2);
const target = args[0];

if (!target) {
  console.log('Usage: node scripts/install.js <harness>');
  console.log('\nAvailable harnesses:');
  for (const [key, h] of Object.entries(harnesses)) {
    console.log(`  ${key.padEnd(15)} — ${h.name}`);
  }
  console.log('  all             — Install to all skill directories');
  console.log('  mcp             — Show MCP server config only');
  process.exit(1);
}

if (target === 'mcp') {
  installMCP();
  process.exit(0);
}

if (target === 'all') {
  for (const key of Object.keys(harnesses)) {
    installHarness(key);
  }
  installMCP();
  console.log('\n✅ Installed to all harnesses.');
  console.log('\nInvoke in any conversation:');
  console.log('  /skill vexolith-ui-ux-skill');
  process.exit(0);
}

if (!(target in harnesses)) {
  console.error(`❌ Unknown harness: ${target}`);
  console.log('\nAvailable:', Object.keys(harnesses).join(', '));
  process.exit(1);
}

installHarness(target);
installMCP();
console.log(`\n✅ Installed for ${harnesses[target].name}.`);
console.log('\nInvoke in any conversation:');
console.log('  /skill vexolith-ui-ux-skill');
