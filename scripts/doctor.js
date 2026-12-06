#!/usr/bin/env node
/**
 * vexolith-ui-ux-skill — Installation Verification (doctor)
 * Checks that the skill is installed in all supported harnesses.
 *
 * Usage: node scripts/doctor.js
 */

const fs = require('fs');
const path = require('path');

const HOME = process.env.HOME || process.env.USERPROFILE;

const checks = [
  {
    harness: 'Claude Code',
    paths: [
      path.join(HOME, '.claude', 'skills', 'vexolith-ui-ux-skill', 'SKILL.md'),
      path.join(HOME, '.claude', 'plugins', 'vexolith-ui-ux-skill', 'plugin.json'),
    ],
  },
  {
    harness: 'OpenCode',
    paths: [
      path.join(HOME, '.config', 'opencode', 'skills', 'vexolith-ui-ux-skill', 'SKILL.md'),
    ],
  },
  {
    harness: 'Codex CLI',
    paths: [
      path.join(HOME, '.codex', 'skills', 'vexolith-ui-ux-skill', 'SKILL.md'),
    ],
  },
  {
    harness: 'Cursor',
    paths: [
      path.join(HOME, '.cursor', 'skills', 'vexolith-ui-ux-skill', 'SKILL.md'),
    ],
  },
  {
    harness: 'Qwen Code',
    paths: [
      path.join(HOME, '.qwen-code', 'skills', 'vexolith-ui-ux-skill', 'SKILL.md'),
    ],
  },
  {
    harness: 'DeepSeek Harness',
    paths: [
      path.join(HOME, '.deepseek', 'skills', 'vexolith-ui-ux-skill', 'SKILL.md'),
    ],
  },
  {
    harness: 'Antigravity CLI',
    paths: [
      path.join(HOME, '.antigravity', 'skills', 'vexolith-ui-ux-skill', 'SKILL.md'),
    ],
  },
];

let allOk = true;
let installedCount = 0;

console.log('vexolith-ui-ux-skill — Installation Verification\n');

for (const check of checks) {
  const present = check.paths.every((p) => fs.existsSync(p));
  const status = present ? 'wired' : 'not installed';
  const icon = present ? '✓' : '✗';
  console.log(`${icon} ${check.harness.padEnd(20)} — ${status}`);
  if (!present) {
    allOk = false;
  } else {
    installedCount++;
  }
}

const total = checks.length;
console.log(`\n${installedCount}/${total} harnesses wired.`);

if (allOk) {
  console.log('\nvexolith_doctor_OK');
  process.exit(0);
} else {
  console.log('\nvexolith_doctor_ISSUES — run: node scripts/install.js all');
  process.exit(1);
}
