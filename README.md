# vexolith-ui-ux-skill

<div align="center">

# Vexolith — Spatial UI/UX Skill

**Design original spatial websites and interactive Three.js experiences with an installable agent skill and MCP server.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![GitHub stars](https://img.shields.io/github/stars/rooshanuddin/vexolith-ui-ux-skill.svg?style=social)](https://github.com/rooshanuddin/vexolith-ui-ux-skill/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/rooshanuddin/vexolith-ui-ux-skill.svg?style=social)](https://github.com/rooshanuddin/vexolith-ui-ux-skill/network/members)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

</div>

---

## What is vexolith-ui-ux-skill?

**Vexolith** is an installable agent skill and MCP server that turns any AI coding agent into a spatial UI/UX architect. It produces complete design briefs with conversion strategy, reference research from Awwwards and Landing Love, 21st.dev component discovery, and accessibility + performance validation — all verified against real sites.

Whether you're building a landing page, a spatial Three.js experience, or auditing an existing WebGL site, vexolith gives you a complete, production-ready brief with code generation included.

---

## What vexolith can do

| Capability | What you get |
|------------|--------------|
| **Spatial UI/UX briefs** | Six-section design briefs: conversion strategy, research matrix, section map, tokens, scene spec, and state matrix |
| **Design Genome Engine** | Create, mutate, breed, and score design genomes — treat design tokens as evolvable genes |
| **Microsoft Update Catalog-style verification** | Every claim tied to real, inspectable sources (Awwwards, Landing Love, 21st.dev) |
| **Cross-harness persistence** | One skill file works across Claude Code, OpenCode, Cursor, Codex, Qwen Code, DeepSeek, Antigravity, ChatGPT |
| **MCP server** | 11 tools over stdio for programmatic access from any MCP-compatible agent |
| **Code generation** | Not just specs — emit CSS variables, HTML structure, and Three.js scene code |

---

## Supported harnesses

Install once, use everywhere:

| Harness | Install method |
|---------|---------------|
| **Claude Code** | `/plugin marketplace add vexolith/vexolith-ui-ux-skill` + `/plugin install vexolith-ui-ux-skill@vexolith-ui-ux-skill` |
| **OpenCode** | Copy `SKILL.md` to `~/.config/opencode/skills/vexolith-ui-ux-skill/SKILL.md` |
| **Codex CLI** | Copy `SKILL.md` to `~/.codex/skills/vexolith-ui-ux-skill/SKILL.md` |
| **Cursor** | Plugin marketplace or copy `SKILL.md` to `~/.cursor/skills/vexolith-ui-ux-skill/SKILL.md` |
| **Qwen Code** | Extension install or copy to `~/.qwen-code/skills/vexolith-ui-ux-skill/SKILL.md` |
| **DeepSeek Harness** | Skill CLI or copy to `~/.deepseek/skills/vexolith-ui-ux-skill/SKILL.md` |
| **Antigravity CLI** | `agy plugin install https://github.com/rooshanuddin/vexolith-ui-ux-skill` |
| **ChatGPT / GPT** | GPT Actions via MCP server + knowledge file upload |
| **Generic / Any agent** | Copy `SKILL.md` to your agent's skills directory + connect MCP server |

---

## Quick start

### 1. Install the skill

```bash
# Clone the repo
git clone https://github.com/rooshanuddin/vexolith-ui-ux-skill.git
cd vexolith-ui-ux-skill

# Install the skill into your agent
cp SKILL.md ~/.config/opencode/skills/vexolith-ui-ux-skill/SKILL.md
```

### 2. Use the skill in any conversation

```
Using vexolith-ui-ux-skill to design a spatial landing page for my SaaS product.
```

The skill will guide you through:
1. **Strategy** — CTA, audience, journey
2. **Pattern research** — 3–5 inspected references from Awwwards, Landing Love, 21st.dev
3. **Architecture** — sections, DOM/canvas boundary
4. **Tokens** — typography, color, spacing, motion
5. **Interactive engineering** — scene specs, assets, fallbacks
6. **Accessibility + performance** — measured, not assumed
7. **Launch + handoff** — PASS/FAIL/BLOCKED with evidence

---

## MCP Server — 11 tools

Install once, use from any MCP-compatible agent:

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

| Tool | What it does |
|------|-------------|
| `vexolith.strategy` | Define CTA, audience, journey, conversion goal |
| `vexolith.reference` | Inspect 3–5 references, record observed mechanics |
| `vexolith.architecture` | Map sections, DOM/canvas boundary, components |
| `vexolith.tokens` | Generate typography, color, spacing, motion token system |
| `vexolith.scene` | Specify Three.js scene, assets, uniforms, fallback |
| `vexolith.audit` | Accessibility + performance audit (WCAG 2.2 AA, Web Vitals) |
| `vexolith.role-map` | Per-section role map: DOM / component / 3D |
| `vexolith.genome.create` | Create a design genome from tokens |
| `vexolith.genome.mutate` | Mutate a genome (random variations) |
| `vexolith.genome.breed` | Breed two genomes (crossover) |
| `vexolith.genome.fitness` | Score fitness (a11y + performance) |
| `vexolith.genome.list` | List all genomes |
| `vexolith.federation.status` | Cross-harness federation status |

---

## Example output

When you invoke vexolith-ui-ux-skill with a brief like *"Spatial UI for a cloud observability SaaS. Goal: start free trial,"* it produces:

### 1. Conversion & Journey Strategy

- **Primary CTA:** "Start Free Trial" (hero + footer)
- **Journey:** Land → Inspect → Filter → Verify → Convert
- **Grid:** Modular Bento grid (multi-feature SaaS)

### 2. Benchmark & Originality Matrix

| Source | Extracted Mechanic | Original Mutation | Status |
|--------|------------------|-------------------|--------|
| Awwwards | Scroll-triggered node topology reveals | Magnetic Bento drawers that shift 3D data strata | INSPECTED |
| Landing Love | Scroll-snapping section pacing | Daily/weekly/weekly toggle with chart strata | INSPECTED |
| 21st.dev | "Metrics Dashboard" component | Re-theme with dark mode + fiber optic accent | INSPECTED |

### 3. Section Content & 3D Role Map

| Section | Content Job | 3D Job | DOM/21st.dev Status |
|---------|------------|--------|---------------------|
| Hero | H1 + CTA | Interactive node tilt | Proposed |
| Capabilities | 3 Bento cards | Scroll zoom into clusters | Proposed |
| Proof | Logos + SLA | None (static DOM) | Existing |
| Final CTA | Signup | Ambient particle settle | Proposed |

### 4. Art Direction Tokens

- **Fonts:** Space Grotesk + Inter, fluid `clamp()`
- **6 CSS color tokens:** All ≥ 4.5:1 contrast pairs
- **Easing:** `cubic-bezier(0.16, 1, 0.3, 1)`
- **Durations:** 200ms / 500ms / 900ms

### 5. Three.js Scene Spec

- **FOV:** 42, position `[0, 1.2, 4.5]`
- **Lighting:** HDRI 0.4 + `#38BDF8` rim 1.5
- **Assets:** Draco-compressed GLB + KTX2, < 3MB
- **Fallback:** Static SVG
- **Uniforms:** `uScrollProgress` (0–1, scroll), `uHoverIntensity` (0–1, pointer)

---

## Deeper dive: what makes vexolith different

| Generic AI design skill | vexolith-ui-ux-skill |
|------------------------|----------------------|
| Generic UI suggestions | Spatial-aware: knows when 3D adds value vs. DOM-only |
| Guesses at sources | Requires real URLs from Awwwards, Landing Love, 21st.dev |
| No code output | Generates CSS variables, HTML structure, Three.js scene code |
| One-size-fits-all styling | Full brand kit integration with contrast verification |
| No performance budget | Enforces LCP < 2.5s, DPR ≤ 2, DPR constraints |

---

## Try the live demo

Open `landing.html` in any browser to see a live Three.js particle scene — a real example of what the skill produces:

```bash
cd vexolith-ui-ux-skill
start landing.html   # Windows
open landing.html    # macOS
xdg-open landing.html # Linux
```

---

## Install

```bash
# Clone
git clone https://github.com/rooshanuddin/vexolith-ui-ux-skill.git
cd vexolith-ui-ux-skill

# Install to all harnesses
node scripts/install.js all

# Or install to one harness
node scripts/install.js claude-code

# Verify installation across all harnesses
node scripts/doctor.js
# Expected: vexolith_doctor_ok
```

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

## About vexolith

Vexolith is built for AI-native workflows. It doesn't just suggest designs — it produces executable code, verifies accessibility and performance constraints, and works across every major AI coding agent. Whether you're building a landing page, a spatial product experience, or auditing an existing WebGL site, vexolith gives you a complete, reproducible design specification.
