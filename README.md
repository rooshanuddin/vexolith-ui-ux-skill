# vexolith-ui-ux-skill

**Vexolith — Spatial UI/UX Architect** — an installable skill + MCP server for **all agent harnessing tools**: Claude Code, OpenCode, Codex CLI, Cursor, Qwen Code, DeepSeek Harness, Antigravity CLI, ChatGPT, and any agent-skill-compatible agent.

Designs original spatial websites and interactive Three.js experiences using conversion strategy, reference research, 21st.dev component discovery, and accessibility and performance validation.

**Core Philosophy: Invent, do not imitate.** References teach mechanics and principles; the visual direction must be original to the brand, audience, and conversion goal. 3D is optional and must earn its place.

---

## What's Inside

| Component | Purpose |
|-----------|---------|
| `SKILL.md` | The Vexolith skill — SPATIAL workflow (Strategy → Pattern Research → Architecture → Tokens → Interactive Engineering → Accessibility → Launch) |
| `mcp-server/` | MCP server with 11 tools (7 SPATIAL + 4 Design Genome) |
| `design-genome/` | Design Genome Engine: mutate, breed, fitness score design tokens |
| `harnesses/` | Install guides for 9 harnesses |
| `references/` | Claude Code & OpenCode tool adaptations |
| `scripts/` | Unified installer, skill validator, project scaffold, doctor |
| `Makefile` | Multi-harness install targets |
| `apm.yml` | Agent Package Manager manifest |
| `llms.txt` | AI-readable summary |
| `rules.yaml` | Per-folder rules (skilltri-compatible) |
| `docker-compose.yml` | Local development stack |

---

## Supported Harnesses

| Harness | Install Method | Guide |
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

## One-Command Install (All Harnesses)

```bash
# Clone
git clone https://github.com/rooshanuddin/vexolith-ui-ux-skill.git
cd vexolith-ui-ux-skill

# Install to all harnesses
node scripts/install.js all

# Or install to a specific harness
node scripts/install.js claude-code

# Or use Makefile
make install-claude-code
make install-opencode

# Verify installation across all harnesses
node scripts/doctor.js
# Expected: vexolith_doctor_ok
```

---

## MCP Server (11 Tools)

| Tool | Purpose |
|------|---------|
| `vexolith.strategy` | Define CTA, audience, journey, conversion goal (SPATIAL Step S) |
| `vexolith.reference` | Inspect 3–5 references, record observed mechanics (SPATIAL Step P) |
| `vexolith.architecture` | Map sections, DOM/canvas boundary, components (SPATIAL Step A) |
| `vexolith.tokens` | Generate typography, color, spacing, motion token system (SPATIAL Step T) |
| `vexolith.scene` | Specify Three.js scene, assets, uniforms, fallback (SPATIAL Step I) |
| `vexolith.audit` | Accessibility + performance audit (SPATIAL Step A) |
| `vexolith.role-map` | Per-section role map: DOM / component / 3D (SPATIAL Step A) |
| `vexolith.genome.create` | **vexolith's Design Genome Engine** — Create a design genome from tokens |
| `vexolith.genome.mutate` | **vexolith's Design Genome Engine** — Mutate a genome (random variations) |
| `vexolith.genome.breed` | **vexolith's Design Genome Engine** — Breed two genomes (crossover) |
| `vexolith.genome.fitness` | **vexolith's Design Genome Engine** — Score fitness (a11y + performance) |
| `vexolith.genome.list` | **vexolith's Design Genome Engine** — List all genomes |
| `vexolith.federation.status` | **vexolith's Federation** — Cross-harness federation status |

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

Compatible with: Claude Desktop, OpenCode, Cursor, and any MCP-compatible host.

---

## SPATIAL Workflow

Run the stages in order — each yields a concrete output:

```
S: Strategy   (CTA, audience, journey)
P: Pattern Research  (3–5 inspected references, originality matrix)
A: Architecture  (sections, DOM/canvas boundary)
T: Tokens  (type, color, spacing, motion)
I: Interactive Engineering  (scene specs, assets, fallbacks)
A: Accessibility + Performance  (measured, not assumed)
L: Launch + Handoff  (PASS/FAIL/BLOCKED with evidence)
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
├── SKILL.md                      # The Vexolith skill (spatial UI/UX design)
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
│   ├── package.json              # MCP server package
│   ├── index.js                  # MCP server entry point (11 tools)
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

# Scaffold a new project
node scripts/scaffold-project.js my-spatial-project
```

---

## GitHub Publish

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

## Cross-Harness Federation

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