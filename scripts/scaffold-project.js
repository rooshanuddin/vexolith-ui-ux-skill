#!/usr/bin/env node
/**
 * vexolith-ui-ux-skill — Project scaffold helper
 * Creates a starter project structure following Vexolith conventions.
 */

const fs = require('fs');
const path = require('path');

const projectName = process.argv[2];
if (!projectName) {
  console.error('Usage: node scripts/scaffold-project.js <project-name>');
  process.exit(1);
}

const root = path.join(process.cwd(), projectName);

const dirs = [
  'src/components',
  'src/scenes',
  'src/tokens',
  'public',
  'docs/specs',
  'docs/audits'
];

const files = {
  'package.json': JSON.stringify({
    name: projectName,
    version: '0.1.0',
    description: 'Spatial UI/UX project built with Vexolith skill',
    private: true
  }, null, 2),
  'src/tokens/design-tokens.css': `:root {\n  --bg-canvas: #080B12;\n  --bg-surface: #101827;\n  --text-primary: #F4F7FB;\n  --text-muted: #9CA9BC;\n  --accent-cta: #54E1C1;\n  --font-display: 'Space Grotesk', sans-serif;\n  --font-body: 'Inter', sans-serif;\n}\n`,
  'src/components/cta-button.css': '.cta-button {\n  background: var(--accent-cta);\n  color: var(--bg-canvas);\n  border: none;\n  padding: 0.75rem 1.5rem;\n  border-radius: 0.5rem;\n  font-family: var(--font-body);\n  font-weight: 600;\n  cursor: pointer;\n}\n',
  'docs/specs/design-spec.md': `# Design Spec — ${projectName}\n\n## Conversion & Journey\n- Primary CTA: [TBD]\n- Journey: Hook → Understand → Explore → Verify → Convert\n\n## Sections\n[TBD]\n\n## Tokens\nSee src/tokens/design-tokens.css\n\n## Scene\n[TBD]\n`,
  'docs/audits/accessibility.md': `# Accessibility Audit — ${projectName}\n\n- Contrast: BLOCKED\n- Keyboard: BLOCKED\n- Reduced motion: BLOCKED\n\n**Status:** BLOCKED until measured\n`,
  'README.md': `# ${projectName}\n\nBuilt with vexolith-ui-ux-skill.\n\n## Skills\n- vexolith-ui-ux-skill\n\n## Status\nScaffolded — ready for SPATIAL workflow.\n`
};

for (const dir of dirs) {
  fs.mkdirSync(path.join(root, dir), { recursive: true });
}

for (const [file, content] of Object.entries(files)) {
  fs.writeFileSync(path.join(root, file), content);
}

console.log(`✅ Scaffolded "${projectName}" at ${root}`);
console.log('\nNext steps:');
console.log('  1. cd into the project directory');
console.log('  2. Run vexolith-ui-ux-skill skill to begin SPATIAL workflow');
console.log('  3. Use vexolith MCP server tools for structured design output');
