#!/usr/bin/env node
/**
 * vexolith-ui-ux-skill — Symlink SKILL.md into .agents/skills for harnesses
 * that read from project-level skill directories (Codex, Gemini CLI, OpenCode,
 * Cursor, GitHub Copilot CLI, Amp).
 *
 * Usage: node scripts/link-skills.js [project-dir]
 */

const fs = require('fs');
const path = require('path');

const projectDir = process.argv[2] || process.cwd();
const agentsSkillsDir = path.join(projectDir, '.agents', 'skills');
const skillName = 'vexolith-ui-ux-skill';

try {
  fs.mkdirSync(agentsSkillsDir, { recursive: true });

  const source = path.resolve('SKILL.md');
  const target = path.join(agentsSkillsDir, `${skillName}.md`);

  // Remove existing symlink or file if it points to a different source
  if (fs.existsSync(target)) {
    try {
      const existingTarget = fs.readlinkSync(target);
      if (existingTarget === source) {
        console.log(`✓ Already linked: ${target}`);
        process.exit(0);
      }
    } catch {
      // Not a symlink, overwrite
    }
    fs.unlinkSync(target);
  }

  fs.symlinkSync(source, target);
  console.log(`✓ Linked ${skillName} → ${target}`);
  console.log(`  Harnesses reading .agents/skills will now see vexolith-ui-ux-skill`);
} catch (err) {
  console.error(`❌ Failed to link skills: ${err.message}`);
  process.exit(1);
}
