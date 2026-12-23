# Vexolith — Design Engineering System

Vexolith is an evidence-driven design engineering skill and toolchain for AI coding agents.
It helps agents plan, design, implement, and verify original websites and product experiences.
Its core principle is **invent, do not imitate**: study references for techniques and craft,
then create an original direction based on the client's brand, audience, and conversion goal.

The repository is evolving from the original Spatial UI/UX skill into a unified system.
The current alpha introduces a shared local core, project-state contracts, vertical profiles,
reference evidence rules, and a conservative WebGL decision policy. Existing MCP tools and
the Design Genome experiment remain available while their migration is tested.

## Reference priority

1. OpenRouter Universe — primary reference for campaign-like storytelling and visual narrative.
2. Awwwards — secondary reference for visual craft, interaction, category direction, and WebGL.
3. Landing Love — third reference for page pacing, section transitions, and motion choreography.

Research only publicly accessible behavior. Record access restrictions and unavailable routes.
Do not claim a reference was inspected without saved evidence. Do not copy proprietary assets.

## Supported design categories

- Software agencies
- Freelancer and creative portfolios
- SaaS products
- PaaS and developer platforms
- Fashion and clothing commerce
- Restaurants and hospitality
- Custom web experiences

See knowledge/verticals/ for compact decision guidance. Profiles are not rigid templates.

## Core alpha

The shared core is dependency-light and uses Node.js built-ins.

- Project contracts and validated lifecycle phases
- Evidence-backed reference status
- Local project persistence under .vexolith/projects/
- Safe relative artifact paths
- Vertical-specific conversion and motion defaults
- Explicit WebGL justification gate requiring value, performance budget, and fallback

The local project store is not a remote synchronization or multi-user federation service.

## Quick start

Requirements: Node.js 18.18+ for the dependency-light core; Node.js 20+ for the Playwright reference engine.

Install the skill into OpenCode:

~~~bash
mkdir -p ~/.config/opencode/skills/vexolith
cp SKILL.md ~/.config/opencode/skills/vexolith/SKILL.md
~~~

For Claude Code, use the repository's Claude plugin marketplace configuration or copy the
skill into the supported skills directory. See harnesses/claude-code/INSTALL.md.

For Antigravity, see harnesses/antigravity/INSTALL.md. Host support and CLI commands should
be verified against the installed Antigravity version rather than assumed.

Run the dependency-free core checks:

~~~bash
npm run check
~~~

The optional browser capture engine is under reference-engine/. Install its pinned free Playwright dependency and Chromium browser with:

~~~bash
npm ci --prefix reference-engine
reference-engine/node_modules/.bin/playwright install chromium
~~~

The MCP server remains under mcp-server/ and has its own dependency installation:

~~~bash
cd mcp-server
npm install
node index.js
~~~

MCP host configuration examples are in the harness-specific install guides.

## Repository map

- SKILL.md — concise model-facing workflow.
- packages/core/ — project contracts, local state, and deterministic design policies.
- knowledge/reference-priority.yaml — OpenRouter-first research order and evidence contract.
- knowledge/verticals/ — six business profiles plus custom.
- knowledge/motion/patterns.yaml — reusable motion patterns and constraints.
- reference-engine/ — local Playwright capture engine and evidence artifacts.
- mcp-server/ — existing MCP server, retained during migration.
- design-genome/ — experimental token mutation and crossover engine.
- harnesses/ — host-specific installation and integration guidance.
- benchmarks/ — same-model benchmark protocol.
- docs/architecture/ — system boundaries and migration notes.

## Current MCP tools

The existing MCP source declares 20 tools: 7 SPATIAL tools, 5 Design Genome tools,
1 legacy federation-status tool, and 7 shared-core project/decision/reference tools. Some legacy documentation previously reported 11; this is
corrected here. The MCP adapter now exposes public reference capture, shared project persistence, evidence
records, vertical policy, and WebGL decision tools. The local Playwright reference engine
captures screenshots, page facts, and optional scroll recordings without authentication. The original SPATIAL and Design Genome tools
remain legacy modules during migration.

The Design Genome fitness function is a token heuristic. It is not a browser performance
measurement, a complete WCAG audit, or an objective score of website visual quality.

## Benchmark before claims

Vexolith's goal is to improve output quality and reduce token consumption for the same model.
This must be demonstrated through controlled, repeated benchmarks. See benchmarks/README.md.
Do not claim that Vexolith makes every small model equivalent to a larger model without data.

## Free-software policy

Prefer free and commercially usable tools. Check each dependency's license and version.
Do not add paid APIs, metered hosted services, premium UI libraries, or mandatory subscriptions.
Production domains, hosting, payment processing, and optional managed infrastructure may
still carry business costs.

## License

MIT. See LICENSE.