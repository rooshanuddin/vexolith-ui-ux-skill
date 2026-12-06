#!/usr/bin/env node
/**
 * vexolith-ui-ux-skill — Skill structure validator
 * Validates that SKILL.md follows the Vexolith skill format.
 */

const fs = require('fs');
const path = require('path');

const skillPath = path.join(process.cwd(), 'SKILL.md');

if (!fs.existsSync(skillPath)) {
  console.error('❌ SKILL.md not found at', skillPath);
  process.exit(1);
}

const content = fs.readFileSync(skillPath, 'utf8');
const errors = [];
const warnings = [];

// Check frontmatter
if (!content.startsWith('---\n')) {
  errors.push('Missing YAML frontmatter (---) at start of SKILL.md');
} else {
  const fmEnd = content.indexOf('\n---\n', 4);
  if (fmEnd === -1) {
    errors.push('YAML frontmatter not properly closed');
  } else {
    const fm = content.slice(4, fmEnd);
    if (!/name:\s*\S/.test(fm)) errors.push('Frontmatter missing `name` field');
    if (!/description:\s*\S/.test(fm)) errors.push('Frontmatter missing `description` field');
  }
}

// Check required sections
const requiredSections = [
  '# Vexolith',           // Title
  '## Quick Start',
  '## Workflow',
  '### S — Strategy',
  '### P — Pattern research',
  '### A — Architecture',
  '### T — Tokens',
  '### I — Interactive engineering',
  '### A — Accessibility and performance',
  '### L — Launch and handoff',
  '## Best Practices',
  '## Common Pitfalls'
];

for (const section of requiredSections) {
  if (!content.includes(section)) {
    warnings.push(`Missing section: ${section}`);
  }
}

// Check for 21st.dev mention
if (!content.includes('21st.dev')) {
  warnings.push('Missing 21st.dev component intelligence reference');
}

// Check for SPATIAL workflow
if (!content.includes('SPATIAL')) {
  warnings.push('Missing SPATIAL workflow reference');
}

if (errors.length > 0) {
  console.error('❌ Validation errors:');
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}

if (warnings.length > 0) {
  console.warn('⚠️  Validation warnings:');
  for (const w of warnings) console.warn('  -', w);
}

console.log('✅ SKILL.md is valid Vexolith skill format');
