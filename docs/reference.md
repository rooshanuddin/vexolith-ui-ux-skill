# vexolith-ui-ux-skill — Reference

Full technical reference for the Vexolith skill, MCP server, and project structure.

---

## MCP Server Internals

The MCP server (`mcp-server/index.js`) exposes 7 tools over stdio:

| Tool | Input Parameters | Output |
|------|-----------------|--------|
| `vexolith.strategy` | `product`, `audience`, `problem`, `objective`, `cta` | Strategy summary: product, audience, problem, objective, CTA, journey |
| `vexolith.reference` | `references[]` (url, mechanic, status) | Reference list with INSPECTED/UNVERIFIED status |
| `vexolith.architecture` | `sections[]` (name, contentJob, role), `domCanvasBoundary`, `navigation` | Architecture map with DOM/canvas boundary |
| `vexolith.tokens` | `typography`, `color`, `spacing`, `motion` | Token system specification |
| `vexolith.scene` | `purpose`, `composition`, `camera`, `lighting`, `uniforms`, `assets`, `fallback` | Three.js scene specification |
| `vexolith.audit` | `contrast`, `keyboard`, `reducedMotion`, `lcp`, `inp`, `cls` | WCAG 2.2 AA + Web Vitals audit report |
| `vexolith.role-map` | `sections[]` (name, contentJob, role) | Per-section role map (DOM only / component / 3D) |

### MCP Server Lifecycle

1. Server starts on stdio when harness connects
2. Tools are listed via `tools/list`
3. Tools are called via `tools/call` with JSON input
4. Results returned as `content` array with `text` type
5. Server stays alive until harness disconnects

---

## Skill File Format (SKILL.md)

Vexolith follows the [Agent Skills specification](https://agentskills.io/specification):

```markdown
---
name: vexolith-ui-ux-skill
description: >
  One-line description starting with "Use when..."
  Triggers and allowed tools listed below.
allowed-tools:
  - Read
  - Write
  - Edit
  - Bash
  - Glob
  - Grep
---

# Vexolith — Spatial UI/UX Architect

Skill body in Markdown with sections, tables, code blocks, and examples.
```

### Frontmatter Fields

| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | Unique skill identifier (lowercase, hyphens) |
| `description` | Yes | When to use the skill, starting with "Use when..." |
| `allowed-tools` | No | Tools the skill is permitted to use |
| `license` | No | License identifier (e.g., MIT) |

---

## Validation Rules

Run `node scripts/validate-skill.js` to check:

1. SKILL.md exists
2. YAML frontmatter present and properly closed
3. `name` field in frontmatter
4. `description` field in frontmatter
5. Required sections present:
   - `# Vexolith` (title)
   - `## Quick Start`
   - `## Workflow`
   - `### S — Strategy` through `### L — Launch and handoff`
   - `## Best Practices`
   - `## Common Pitfalls`
6. 21st.dev reference present
7. SPATIAL workflow reference present

---

## Project Scaffold Structure

Run `node scripts/scaffold-project.js <name>` to create:

```
<name>/
├── package.json
├── src/
│   ├── components/
│   ├── scenes/
│   └── tokens/
│       └── design-tokens.css
├── public/
├── docs/
│   ├── specs/
│   │   └── design-spec.md
│   └── audits/
│       └── accessibility.md
└── README.md
```

---

## Doctor Verification

Run `node scripts/doctor.js` to verify installation:

```
vexolith-ui-ux-skill — Installation Verification

✓ Claude Code            — wired
✓ OpenCode               — wired
✓ Codex CLI              — not installed
...

vexolith_doctor_OK
```

Exit code 0 = all harnesses wired. Exit code 1 = some harnesses not installed.

---

## Uninstall

Run `make uninstall` or `node scripts/install.js all` then manually remove skill directories:

```
~/.claude/skills/vexolith-ui-ux-skill/
~/.claude/plugins/vexolith-ui-ux-skill/
~/.config/opencode/skills/vexolith-ui-ux-skill/
~/.codex/skills/vexolith-ui-ux-skill/
~/.cursor/skills/vexolith-ui-ux-skill/
~/.qwen-code/skills/vexolith-ui-ux-skill/
~/.deepseek/skills/vexolith-ui-ux-skill/
~/.antigravity/skills/vexolith-ui-ux-skill/
```

---

## Version History

### v1.0.0 (2026-12-06)
- Initial release
- Vexolith skill with SPATIAL workflow
- MCP server with 7 tools
- 9 harness install guides
- Unified installer (scripts/install.js)
- Makefile with install targets
- Agent Package Manager manifest (apm.yml)
- llms.txt AI-readable summary
- Claude Code plugin manifest (.claude-plugin/plugin.json)
- Claude Code marketplace manifest (.claude-plugin/marketplace.json)
- Harness capability matrix (docs/harnesses.md)
- Full technical reference (docs/reference.md)
