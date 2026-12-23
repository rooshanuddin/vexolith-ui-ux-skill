#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const skillPath = path.join(root, 'SKILL.md');
const errors = [];
if (!fs.existsSync(skillPath)) errors.push('SKILL.md is missing');
const skill = fs.existsSync(skillPath) ? fs.readFileSync(skillPath, 'utf8') : '';
if (!skill.startsWith('---\n') || !/^name:\s*\S/m.test(skill.slice(0, skill.indexOf('\n---\n', 4)))) errors.push('Invalid skill frontmatter');
for (const heading of ['## Operating rules','## Workflow','### 1. Brief and project inspection','### 2. Reference research','### 3. Creative direction and page architecture','### 4. Motion and interaction design','### 5. Implementation','### 6. Verification and correction','### 7. Handoff']) if (!skill.includes(heading)) errors.push('Missing: ' + heading);
for (const relative of ['knowledge/reference-priority.yaml','knowledge/verticals/agency.yaml','knowledge/verticals/freelancer.yaml','knowledge/verticals/saas.yaml','knowledge/verticals/paas.yaml','knowledge/verticals/fashion.yaml','knowledge/verticals/restaurant.yaml','knowledge/motion/patterns.yaml']) if (!fs.existsSync(path.join(root, relative))) errors.push('Missing knowledge file: ' + relative);
if (!skill.includes('OpenRouter Universe') || !skill.includes('Awwwards') || !skill.includes('Landing Love')) errors.push('Missing required reference priority');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Vexolith skill structure valid.');
