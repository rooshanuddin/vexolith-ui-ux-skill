# vexolith-ui-ux-skill

# vexolith-ui-ux-skill

**Vexolith — Spatial UI/UX Architect** — an installable skill + MCP server for agent harnesses. Design original spatial websites and interactive Three.js experiences using conversion strategy, reference research, 21st.dev component discovery, and accessibility and performance validation.

**Core Philosophy: Invent, do not imitate.** References teach mechanics and principles; the visual direction must be original to the brand, audience, and conversion goal. 3D is optional and must earn its place.

**Research first, design second.** Before designing, you MUST visit and inspect real sites from the reference library below. You cannot design in a vacuum. You must look at Awwwards and Landing Love for motion and layout inspiration, and 21st.dev for production-ready components to adapt.

**Brand Kit Integration (REQUIRED)** — Before producing ANY design output, you MUST establish a brand kit. If the user provides brand kit parameters via `--brand-kit`, use them. If not, extract brand colors, typography, and spacing from the user's brief or company context.

---

## What vexolith can do

Vexolith turns any AI coding agent into a spatial UI/UX architect. It installs as a skill (SKILL.md) and a Model Context Protocol (MCP) server, giving agents the ability to design, verify, and deploy spatial UI experiences directly in your coding agent workflow.

---

## Supported harnesses

Install once, use everywhere:

| Harness | Install method | Guide |
|---------|---------------|-------|
| **Claude Code** | Plugin marketplace + SKILL.md copy | `harnesses/claude-code/INSTALL.md` |
| **OpenCode** | Global skills folder + MCP server | `harnesses/opencode/INSTALL.md` |
| **Codex CLI** | Plugin + skill file copy | `harnesses/codex/INSTALL.md` |
| **Cursor** | Plugin marketplace + SKILL.md copy | `harnesses/cursor/INSTALL.md` |
| **Qwen Code** | Extension + skill file copy | `harnesses/qwen-code/INSTALL.md` |
| **DeepSeek Harness** | Skill CLI + skill file copy | `harnesses/deepseek/INSTALL.md` |
| **Antigravity CLI** | Plugin install + SKILL.md copy | `harnesses/antigravity/INSTALL.md` |
| **ChatGPT / GPT** | GPT Actions (MCP) + knowledge file | `harnesses/chatgpt/INSTALL.md` |
| **Generic / Any** | SKILL.md copy + MCP server | `harnesses/generic/INSTALL.md` |

---

## Quick start

### Option 1: Install via OpenCode (recommended)

```bash
# Clone the repo
git clone https://github.com/rooshanuddin/vexolith-ui-ux-skill.git
cd vexolith-ui-ux-skill

# Install the skill into OpenCode
cp SKILL.md ~/.config/opencode/skills/vexolith-ui-ux-skill/SKILL.md

# Verify installation
node scripts/doctor.js
# Expected: vexolith_doctor_ok
```

### 2. Install via MCP server

```bash
cd vexolith-ui-ux-skill/mcp-server
npm install
node index.js
```

Then add to your agent's MCP config:

```json
{
  "mcpServers": {
    "vexolith": {
      "command": "node",
      "args": ["/absolute/path/to/vexolith-ui-ux-skill/mcp-server/index.js"]
    }
  }
}
```

### 3. Use in conversation

Once installed, invoke vexolith in any conversation:

> Use vexolith-ui-ux-skill to design a spatial landing page for my SaaS product

The skill will guide you through all six sections of the SPATIAL workflow automatically.

---

## What vexolith can do

| Capability | What you get |
|------------|--------------|
| **Spatial UI/UX design** | Complete design briefs: conversion strategy, journey mapping, section mapping, token system, scene spec, state matrix |
| **Design Genome Engine** | Create, mutate, breed, and score design genomes — evolve your design system with genetic algorithms |
| **MCP Server** | 11 tools exposed over stdio — compatible with Claude Desktop, OpenCode, Cursor, and any MCP-compatible host |
| **Code generation** | Not just specs — produces CSS variables, component classes, HTML structure, and Three.js scene code |
| **9 harnesses** | Claude Code, OpenCode, Codex, Cursor, Qwen Code, DeepSeek, Antigravity, ChatGPT, Generic |
| **Reference research** | Real sources from Awwwards, Landing Love, 21st.dev — every claim verified against actual sites |

---

## Repository structure

```
vexolith-ui-ux-skill/
├── SKILL.md                      # The Vexolith skill (spatial UI/UX design + design genome)
├── package.json                  # npm package manifest
├── apm.yml                       # Agent Package Manager manifest
├── llms.txt                      # AI-readable summary
├── README.md                     # Full documentation
├── LICENSE                       # MIT License
├── .gitignore                    # Git ignore rules
├── .claude-plugin/
│   ├── plugin.json               # Claude Code plugin manifest
│   └── marketplace.json          # Claude Code marketplace manifest
├── mcp-server/
│   ├── index.js                  # MCP server entry point (11 tools)
│   ├── package.json              # MCP server package
│   └── README.md                 # MCP server docs
├── design-genome/
│   ├── engine/genome.js          # Design Genome Engine (mutation, crossover, fitness)
│   ├── rules/                    # Gene dominance/recessiveness rules
│   └── traits/                   # Reusable gene trait definitions
├── harnesses/
│   ├── claude-code/INSTALL.md
│   ├── codex/INSTALL.md
│   ├── opencode/INSTALL.md
│   ├── cursor/INSTALL.md
│   ├── qwen-code/INSTALL.md
│   ├── deepseek/INSTALL.md
│   ├── antigravity/INSTALL.md
│   ├── chatgpt/INSTALL.md
│   └── generic/INSTALL.md
│   └── federation/README.md      # Cross-harness federation
├── references/
│   ├── claude-code-tools.md      # Claude Code tool adaptations
│   └── opencode-tools.md         # OpenCode tool adaptations
├── scripts/
│   ├── install.js                # Unified multi-harness installer
│   ├── validate-skill.js         # Skill structure validator
│   ├── scaffold-project.js       # Project scaffold helper
│   ├── doctor.js                 # Installation verification
│   └── link-skills.js            # .agents/skills symlink helper
├── rules.yaml                    # Per-folder rules (skilltri-compatible)
├── Makefile                      # Multi-harness install targets
├── landing.html                  # Live demo landing page with Three.js scene
└── docs/
    ├── harnesses.md              # Harness capability matrix
    ├── reference.md              # Full technical reference
    └── design-genome/README.md   # Design Genome documentation
```

---

## Local testing

Open `landing.html` directly in any browser to see the design:

```bash
cd vexolith-ui-ux-skill
# Windows:
start landing.html
# macOS:
open landing.html
# Linux:
xdg-open landing.html
```

Run local development:

```bash
# Validate the skill structure
node scripts/validate-skill.js

# Test the Design Genome Engine
node -e "
const { createGenome, mutateGenome, breedGenomes, scoreFitness } = require('./design-genome/engine/genome');
const g1 = createGenome('my-app', 'My App', { 'color.primary': '#54E1C1', 'spacing.md': '1rem', 'motion.fast': '200ms' });
const g2 = mutateGenome(g1);
const g3 = breedGenomes(g1, g2, 'cross-v1');
console.log('Parent fitness:', JSON.stringify(scoreFitness(g1)));
console.log('Mutant fitness:', JSON.stringify(scoreFitness(g2)));
console.log('Cross fitness:', JSON.stringify(scoreFitness(g3)));
"

# Verify installation across harnesses
node scripts/doctor.js
# Expected: vexolith_doctor_ok
```

---

## GitHub publish

```bash
cd vexolith-ui-ux-skill
git init
git add .
git commit -m "feat: initial vexolith-ui-ux-skill release — multi-harness skill + MCP server + Design Genome Engine"
gh repo create vexolith-ui-ux-skill --public --source=. --remote=origin
git push -u origin main
```

Users can then install with:

```bash
# Claude Code
/plugin marketplace add vexolith/vexolith-ui-ux-skill
/plugin install vexolith-ui-ux-skill@vexolith-ui-ux-skill

# Or direct from GitHub
git clone https://github.com/rooshanuddin/vexolith-ui-ux-skill.git
cd vexolith-ui-ux-skill
node scripts/install.js all

# Verify installation across all harnesses
node scripts/doctor.js
# Expected: vexolith_doctor_ok
```

---

## Cross-harness federation

Deploy the MCP server to a shared endpoint, then all your harnesses connect to the same genome store:

```json
{
  "mcpServers": {
    "vexolith": {
      "command": "node",
      "args": ["/absolute/path/to/vexolith-ui-ux-skill/mcp-server/index.js"]
    }
  }
}
```

Create a genome in Claude Code, breed it in Cursor, audit it in OpenCode — all share one gene pool.

---

## License

MIT License — see [LICENSE](LICENSE).

---

## Contributing

1. Fork the repo
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing-feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## License

MIT License — see [LICENSE](LICENSE).