# vexolith-ui-ux-skill

**Vexolith — Spatial UI/UX Architect** — an installable skill + MCP server for **all agent harnessing tools**: Claude Code, OpenCode, Codex CLI, Cursor, Qwen Code, DeepSeek Harness, Antigravity, ChatGPT, and any agent-skill-compatible agent.

Designs original spatial websites and interactive Three.js experiences using conversion strategy, reference research, 21st.dev component discovery, and accessibility and performance validation.

> Core philosophy: **Invent, do not imitate.** References teach mechanics and principles; the visual direction must be original to the brand, audience, and conversion goal. 3D is optional and must earn its place.

---

## What's inside

| Component | Purpose |
|-----------|---------|
| `SKILL.md` | The Vexolith skill — SPATIAL workflow (Strategy → Pattern research → Architecture → Tokens → Interactive engineering → Accessibility → Launch) |
| `design-genome/` | **UNIQUE** — Design Genome Engine: evolvable design tokens with mutation, crossover, fitness scoring |
| `.claude-plugin/plugin.json` | Claude Code plugin manifest — install via `/plugin install` |
| `.claude-plugin/marketplace.json` | Claude Code marketplace manifest |
| `mcp-server/` | Model Context Protocol server (11 tools: 7 SPATIAL + 4 genome) |
| `harnesses/` | Install guides for every agent harness (see below) |
| `harnesses/federation/` | Cross-harness skill federation docs |
| `references/` | Platform-specific adapter references |
| `scripts/` | Unified installer, skill validator, project scaffold, doctor |

---

## Supported Harnesses

Install as a skill, plugin, or MCP server — works everywhere agents run code:

| Harness | Install method | Guide |
|---------|---------------|-------|
| **Claude Code** | Plugin marketplace + SKILL.md copy | `harnesses/claude-code/INSTALL.md` |
| **OpenCode** | Global skills folder + MCP server | `harnesses/opencode/INSTALL.md` |
| **Codex CLI** | Plugin + skill file copy | `harnesses/codex/INSTALL.md` |
| **Cursor** | Plugin marketplace + SKILL.md copy | `harnesses/cursor/INSTALL.md` |
| **Qwen Code** | Extension + skill file copy | `harnesses/qwen-code/INSTALL.md` |
| **DeepSeek Harness** | Skill CLI + skill file copy | `harnesses/deepseek/INSTALL.md` |
| **Antigravity** | Plugin install + SKILL.md copy | `harnesses/antigravity/INSTALL.md` |
| **ChatGPT / GPT** | GPT Actions (MCP) + knowledge file | `harnesses/chatgpt/INSTALL.md` |
| **Generic / Any** | SKILL.md copy + MCP server | `harnesses/generic/INSTALL.md` |

---

## One-command install (all harnesses)

```bash
# Install SKILL.md to every supported harness skills directory
node scripts/install.js all

# Show MCP server connection config only
node scripts/install.js mcp

# Install to a specific harness only
node scripts/install.js claude-code
node scripts/install.js opencode
node scripts/install.js codex
node scripts/install.js cursor
node scripts/install.js qwen-code
node scripts/install.js deepseek
node scripts/install.js antigravity
node scripts/install.js chatgpt
node scripts/install.js generic
```

---

## 🧬 Unique Feature: Design Genome Engine

No other agent skill treats design as genetics. Vexolith's Design Genome Engine lets you **evolve** your design system:

- **Mutate** a design — random variations on colors, spacing, typography, motion
- **Breed** two designs — combine the best traits of two parent systems
- **Score fitness** — WCAG 2.2 AA contrast, spacing consistency, typography scale, motion sanity (0–1, grade A–D)
- **Federate** — share genomes across all your agent harnesses via one MCP server

See `docs/design-genome/README.md` for the full workflow.

---

## MCP Server (all harnesses)

The MCP server exposes Vexolith capabilities as callable tools:

```bash
cd mcp-server
npm install
npm start
```

### MCP Tools (11 total: 7 SPATIAL + 4 genome)

| Tool | Description |
|------|-------------|
| `vexolith.strategy` | Define CTA, audience, journey, and conversion goal |
| `vexolith.reference` | Inspect 3–5 references, record observed mechanics |
| `vexolith.architecture` | Map sections, DOM/canvas boundary, components |
| `vexolith.tokens` | Generate typography, color, spacing, motion token system |
| `vexolith.scene` | Specify Three.js scene, assets, uniforms, fallback |
| `vexolith.audit` | Accessibility + performance audit (WCAG 2.2 AA, Web Vitals) |
| `vexolith.role-map` | Per-section role map: DOM / component / 3D |
| `vexolith.genome.create` | **UNIQUE** — Create a design genome from tokens |
| `vexolith.genome.mutate` | **UNIQUE** — Mutate a genome (random variations) |
| `vexolith.genome.breed` | **UNIQUE** — Breed two genomes (crossover) |
| `vexolith.genome.fitness` | **UNIQUE** — Score fitness (a11y + performance) |
| `vexolith.genome.list` | **UNIQUE** — List all genomes |
| `vexolith.federation.status` | **UNIQUE** — Cross-harness federation status |

### MCP Client Config (any harness)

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

Compatible with: Claude Desktop, OpenCode, Cursor, Cursor MCP settings, and any MCP-compatible host.

---

## Skill Workflow (SPATIAL)

Run the stages in order — each yields a concrete output:

```
S: Strategy   (CTA, audience, journey)
P: Pattern research  (3–5 inspected references, originality matrix)
A: Architecture  (sections, DOM/canvas boundary)
T: Tokens  (type, color, spacing, motion)
I: Interactive engineering  (scene specs, assets, fallbacks)
A: Accessibility + performance  (measured, not assumed)
L: Launch + handoff  (PASS/FAIL/BLOCKED with evidence)
```

---

## Quick Start

Given a website brief, produce immediately:

1. **Conversion & journey** — one primary action, journey Hook → Understand → Explore → Verify → Convert
2. **Sections** — each with a content job
3. **Three reference candidates** — URL + status (INSPECTED / UNVERIFIED)
4. **Direction** — layout style, typography, color
5. **Role map** — per section: DOM only / component / 3D
6. **Main scene spec** + static fallback
7. **Essential checks** — contrast, keyboard, reduced motion, LCP/INP/CLS

---

## Repository Structure

```
vexolith-ui-ux-skill/
├── SKILL.md                      # The skill definition (Vexolith — Spatial UI/UX Architect)
├── package.json                  # npm package manifest
├── README.md                     # This file
├── LICENSE                       # MIT License
├── .gitignore                    # Git ignore rules
├── .claude-plugin/
│   └── plugin.json               # Claude Code plugin manifest
├── mcp-server/
│   ├── package.json              # MCP server package
│   ├── index.js                  # MCP server entry point (11 tools: 7 SPATIAL + 4 genome)
│   └── README.md                 # MCP server docs
├── harnesses/
│   ├── claude-code/INSTALL.md
│   ├── codex/INSTALL.md
│   ├── opencode/INSTALL.md
│   ├── cursor/INSTALL.md
│   ├── qwen-code/INSTALL.md
│   ├── deepseek/INSTALL.md
│   ├── antigravity/INSTALL.md
│   ├── chatgpt/INSTALL.md
│   ├── generic/INSTALL.md
│   └── federation/README.md      # Cross-harness skill federation
├── design-genome/
│   ├── engine/genome.js          # Design Genome Engine: mutation, crossover, fitness
│   ├── rules/                    # Gene dominance/recessiveness rules
│   └── traits/                   # Reusable gene trait definitions
├── references/
│   ├── claude-code-tools.md      # Claude Code tool adaptations
│   └── opencode-tools.md         # OpenCode tool adaptations
├── scripts/
│   ├── install.js                # Unified multi-harness installer
│   ├── validate-skill.js         # Skill structure validator
│   ├── scaffold-project.js       # Project scaffold helper
│   ├── doctor.js                 # Installation verification
│   └── link-skills.js            # .agents/skills symlink helper
└── rules.yaml                    # Per-folder rules (skilltri-compatible)
```

---

## Local Testing (No Cloudflare Required)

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

## Local Development

Run the skill validation and genome example:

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

# Scaffold a new project
node scripts/scaffold-project.js my-spatial-project
```

## GitHub Publish

```bash
cd vexolith-ui-ux-skill
git init
git add .
git commit -m "feat: initial vexolith-ui-ux-skill release — multi-harness skill + MCP server + Design Genome"
gh repo create vexolith/vexolith-ui-ux-skill --public --source=. --remote=origin
git push -u origin main
```

Users can then install with:

```bash
# Claude Code
/plugin marketplace add vexolith/vexolith-ui-ux-skill
/plugin install vexolith-ui-ux-skill@vexolith-ui-ux-skill

# Or direct from GitHub
git clone https://github.com/vexolith/vexolith-ui-ux-skill.git
cd vexolith-ui-ux-skill
node scripts/install.js all

# Verify installation across all harnesses
node scripts/doctor.js
# Expected: vexolith_doctor_OK
```

---

## License

MIT License — see [LICENSE](LICENSE).

---

## Contributing

1. Fork the repo
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request
