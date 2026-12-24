# Vexolith — Product Website Creative Direction

**Status:** Design specification for the Vexolith alpha product site; implementation is being iterated separately. This is not a production-release claim.

## Product positioning

Vexolith is a model-independent design engineering system for AI coding agents. It turns a vague "make this look premium" request into a traceable workflow: inspect the product, gather public evidence, define an original direction, validate the architecture and motion, implement against the existing codebase, and evaluate production readiness.

**Hero statement:** Design engineering for the agents that build the web.

**Supporting message:** Vexolith brings evidence-led research, design contracts, browser capture, motion planning and production gates into one reusable workflow—across coding agents and MCP-compatible tools.

**Primary action:** Install Vexolith.

**Secondary action:** Explore the system.

This describes the product direction. Avoid claiming all future capabilities are already shipped.

## Inspiration principles from the NestJS website

The NestJS homepage was studied as a developer-product site for its information architecture and clarity:

- The product proposition is understandable immediately.
- Get Started and Docs are prominent destinations, not hidden at the bottom.
- Capabilities are grouped into modules explained through outcomes.
- The ecosystem/tools area is distinct from core framework capabilities.
- Learning resources and technical documentation are first-class destinations.

Vexolith adapts these principles to its own product. It does not copy NestJS colors, typography, logo, wording, layout details, artwork, code or identity.

## Creative concept — The design engineering control plane

Represent Vexolith as a connected engineering system. The central visual is a modular pipeline with explicit stages:

**Brief → Evidence → Direction → Architecture → Motion → Build → Verify → Release → Distribute**

The graphic is a structured, readable product diagram—not a random particle field, a decorative planet, or a generic AI neural network. Nodes are grouped into product layers and can be explored via keyboard-accessible DOM controls.

The design's visual signature is a dark graphite canvas, pale high-contrast type, a controlled mint signal color, periwinkle secondary marks, hairline borders and technical typography. Use generous negative space and editorial hierarchy.

## Hero composition

- Left: small alpha-status marker, concise H1, two-line product description, install/docs actions.
- Right: interactive architecture panel built from HTML/SVG with clear labels, a highlighted current workflow stage, and visible MCP/project/data boundaries.
- Under the hero: factual capabilities strip (skill workflow, local capture, design contracts, release gates, 40 MCP tools).
- Keep core message and actions visible when JavaScript is disabled.

## Quickstart

Show three real installation steps, not fake terminal theatre:

1. Clone the repository.
2. Install root and MCP dependencies.
3. Run core checks and start the MCP server.

The live copy must be verified against package scripts and dependency paths. A public release package or npm command must not be shown until it actually exists.

## Capability hierarchy

1. **Research with evidence:** local Playwright capture, screenshots, page facts, robots and private-network checks.
2. **Business Visual DNA:** a versioned project artifact for verified facts, assumptions, competitive research, primary/supporting archetypes, visual thesis, Three.js scene, motion, rights and measurable budgets.
3. **Design contracts:** contrast calculation, token validation, page architecture and motion checks.
4. **Project memory:** local project state, sequential workflow phases and auditable decisions.
5. **Engineering workflow:** repository inspection, implementation boundaries and test discipline.
6. **Production gate:** evidence-backed checks for build, runtime, conversion, responsive, keyboard, accessibility, reduced motion, security, performance, legal and support.
7. **Distribution planning:** provider-specific package generation and submission readiness after production acceptance.

Clearly mark where a capability is implemented but not fully tested against all providers. Do not equate an alpha package template with marketplace acceptance.

## System architecture panel

Show five layers:

- **Agent interface:** skill + provider adapters.
- **Shared core:** project contracts, the persisted Business Visual DNA artifact, design validators, vertical policies and release evaluation.
- **Evidence engine:** Playwright capture and local reference artifacts.
- **MCP surface:** 40 grouped tools.
- **Release/distribution:** evidence gate, provider package builder, per-provider submission trackers.

Show the current local-only persistence boundary. Do not draw a remote cloud database or multi-tenant federation that does not exist.

## MCP catalog

Group actual tools into task families rather than displaying 30 unstructured names:

- Project & decision state: create, get, list, advance, decision.add, vertical.get.
- Reference research: capture, visual audit, add, WebGL evaluation.
- Design intelligence and validation: palette/motion recommendations, catalog, contrast, tokens, architecture and motion validation.
- Motion and 3D architecture: motion-system and Three.js stack recommendations.
- Business Visual DNA: create, validate, save and get the project artifact.
- Release and distribution: release evaluation, provider targets, readiness and local submission records.
- Legacy capabilities: SPATIAL and experimental Design Genome tools, with explicit legacy/experimental labels.

The 40-tool inventory is checked in CI against the MCP server source and provider bundles.

The count must be generated from the source or checked in CI before the website content is released.

## Ecosystem presentation

Show adapter types and distribution status, not fake provider logos or "official partner" badges:

- Native/local package templates: Antigravity, Claude Code, Cursor, Gemini CLI, Qwen Code, OpenCode.
- Submission draft: OpenAI portable skill package.
- Manual installation target: Cline, Roo Code, Windsurf.
- Registry route: Official MCP Registry.
- Marketplace status: no provider approval or public listing is currently claimed.

Use provider names as plain text with status pills such as "Local template", "Submission route mapped", or "Manual setup". Only mark "Published" after a real public listing exists.

## Trust and data boundaries

Make these facts explicit:
- Project state is local under .vexolith/projects by default (or an explicitly configured path).
- Reference capture is unauthenticated and limited to public HTTP(S) pages.
- robots.txt is checked and private/reserved destinations are blocked.
- Captures are captured_unverified until inspected.
- The current system has no hosted multi-tenant MCP service or cross-device federation.
- No credentials should be committed to plugin manifests.
- Generated provider packages are local test bundles, not marketplace-approved products.

## Final page behavior

The primary install CTA scrolls to the tested quickstart. Docs and GitHub links point to real repository destinations. Provider routes open actual official submission pages only from the distribution plan and are labelled accurately. Motion respects reduced-motion preference and never locks scroll or hides key content.
