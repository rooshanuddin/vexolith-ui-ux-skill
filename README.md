# Vexolith — Design Engineering for Coding Agents

Vexolith is a model-independent business-aware design engineering system for AI coding agents. It turns
plain-language business requests into category research, a distinct experience archetype,
Business Visual DNA, original art direction, a business-specific Three.js scene, implementation
and evidence-based verification.

The product landing page is \`landing.html\`. The current branch is an internal alpha; it is
not a production release and has not been approved or published in provider marketplaces.

## Product principles

- **Evidence before assertion.** A URL is not evidence that an interaction has been inspected.
- **Original art direction.** Learn from references, then design for the actual product and audience.
- **Shared engineering contracts.** Keep project state, design validators and release logic in one core.
- **Local-first by default.** Project data and browser evidence are written locally.
- **Motion with a purpose.** Preserve native scroll, mobile access and reduced-motion behavior.
- **Release with proof.** A missing quality gate is blocked, not passed. Visual website/product releases require evidence of the real business-specific Three.js scene and its fallback; non-visual deliverables must justify not-applicable.
- **Distribution after production.** Marketplace submissions happen only after a production release and provider-specific tests.

## Start here — install in seconds

Requirements: Node.js 20+, npm and Git.

**One command** (PowerShell, macOS, or Linux):

~~~bash
npm exec --yes --package=github:rooshanuddin/vexolith-ui-ux-skill -- vexolith setup --auto
~~~

The universal installer detects supported agents, installs the complete Agent Skill and knowledge directory, places the shared MCP runtime once, and configures each detected host. Cursor and Cline also receive copies in their native skill directories; other compatible hosts use the shared Agent Skills path. `vexolith update` reapplies the version currently installed on your machine; it does not fetch a newer GitHub revision by itself. The first command above upgrades the global CLI package, and the second reapplies its bundled files to the detected hosts. It preserves unrelated MCP servers and backs up existing JSON/JSONC settings before editing them.

To set up every supported adapter, use the --all option. To install only the skill, use --no-mcp. Browser capture is optional; add --with-browser only when you need Playwright and Chromium.

**Verify the live MCP connection:**

~~~bash
npm exec --yes --package=github:rooshanuddin/vexolith-ui-ux-skill -- vexolith doctor
~~~

**Update or remove:**

~~~bash
npm install --global github:rooshanuddin/vexolith-ui-ux-skill
vexolith update --auto
npm exec --yes --package=github:rooshanuddin/vexolith-ui-ux-skill -- vexolith uninstall
~~~

Full host coverage, setup options, and limitations: [Universal installation guide](docs/install/quickstart.md).

### Development and CI

To work on Vexolith itself, clone the repository and run:

~~~bash
npm run check
node scripts/mcp-healthcheck.js mcp-server/index.js
node scripts/reference-smoke-test.js
node scripts/visual-audit-smoke-test.js
node scripts/landing-smoke-test.js
~~~

Browser-capture dependencies are optional during setup. For local browser research, install them with npm ci in reference-engine and then install Chromium through Playwright.

The build generates ten harness bundles, including a VS Code Copilot Agent Plugin 1.0 package with its native Skill and MCP configuration. The shared MCP server exposes 52 tools, including the Design Brain contract compiler, evidence-led visual-medium selection, independent visual critic, Business Visual DNA, creative-direction approval, rendered-design conformance, isolated benchmark evidence, Python local knowledge/project intelligence and Rust evidence verification. The connected agent harness supplies the only reasoning model; Vexolith does not require a second model provider or AI API key. Three.js is recommended only when the approved visitor task and performance budget justify live spatial rendering. Project data defaults to the current working directory's .vexolith/projects/ folder; set VEXOLITH_PROJECT_ROOT only when the host runs from a different working directory.
## Optional Rust and Python engines

The existing JavaScript MCP runtime remains the agent-facing interface. The optional Rust
worker provides deterministic contract validation and project-root-scoped SHA-256 evidence
verification. The optional Python worker provides local BM25 retrieval over Vexolith's
knowledge base and static profiling of the current project (CSS tokens, markup, dependencies,
assets and glTF/GLB structure).

**The host harness model remains the only reasoning engine.** Python and Rust never call,
proxy or configure another AI model. No AI API key, model identifier or inference endpoint
is required. Python makes no external network requests.

Developer setup from the repository root:

```bash
cargo build --release --manifest-path rust/Cargo.toml
python -m pip install -e ./python
```

Set VEXOLITH_RUST_ENGINE or VEXOLITH_PYTHON only when an executable is not found through
the default runtime discovery. The Python worker receives local paths for the knowledge base,
project root and shared contracts.

Use vexolith.runtime.status to inspect optional worker availability, vexolith.evidence.verify
to verify project-relative files, and vexolith.intelligence.context to retrieve relevant
Vexolith knowledge and optionally profile the project. The resulting context includes an
explicit host-owned reasoning boundary and zero model/provider invocations.

See [the worker architecture and protocol guide](docs/architecture/rust-python-runtime.md)
for details.

## What's in this alpha

### Canonical skill

\`SKILL.md\` defines an 11-phase workflow:

1. Brief and repository inspection
2. Evidence-led reference research
3. Product strategy and positioning
4. Creative direction and design system
5. Information and product architecture
6. Motion and interaction design
7. Implementation and engineering
8. Verification and correction
9. Production readiness
10. Marketplace distribution after production
11. Handoff and resume

The default visual research priority is OpenRouter Universe, Awwwards, then Landing Love. NestJS
was used separately as a developer-product information-architecture reference for Vexolith's
own landing page; no NestJS visual identity, wording, code or artwork is reused.

### Shared core

- Versioned project contracts, automatic v1-to-v2 migration, and the documented 11-phase workflow through handoff.
- Local persistence, project listing and auditable decisions.
- Reference evidence states: observed, inferred, unavailable and unverified.
- A 20-family business vertical matrix, 20 parent playbooks, 11 specialised food-and-beverage profiles and a 138-subvertical benchmark suite; category and visitor experience are classified independently.
- A persisted Business Visual DNA contract for category research, competitive evidence, Taste, original visual thesis, selected visual medium, asset rights, optional live-3D scene, motion, DOM boundaries and measurable acceptance.
- Contextual color palette recommendation, semantic role tokens and contrast validation.
- An 85-pattern motion catalogue spanning ten interaction families, with nine easing functions and reduced-motion alternatives.
- A motion design system with personality, semantic timing tokens, section choreography, focus/touch parity, scroll contracts and performance lifecycle.
- A license-aware motion/3D library registry covering Motion, GSAP, Three.js, React Three Fiber, Drei, Threlte, Theatre.js, Lottie, React Bits and optional scene helpers.
- Framework-aware Three.js/WebGL recommendations for projects that select live-3D, with DOM boundaries, GLTF pipeline, GPU budgets, fallback, reduced-motion and cleanup.
- Page-architecture and motion-plan validators.
- Versioned creative-direction comparison, explicit owner approval and frozen design snapshots.
- Rendered design-conformance checks bound to the approved contract, independent reviewer and browser evidence.
- Isolated benchmark runs with fresh projects, append-only SHA-256 event logs and run verification.
- Deterministic Design Brain contract compilation, task-based visual-medium ranking, generic-direction rejection and an independent visual-quality critic with hashed viewport evidence and prioritised repairs.
- Evidence-backed production release gates.
- Provider-specific distribution readiness and local submission tracking.

### Browser reference capture and local visual audit

The local Playwright engine captures one public HTTP(S) reference page at a time. A separate local-only visual audit checks the running project at desktop, tablet, mobile and reduced-motion sizes, captures screenshots and a paced desktop scroll video, and reports overflow, broken images, unnamed controls, duplicate IDs, console errors and blocked external requests. The audit is restricted to the exact localhost origin and does not send local page content to a hosted service.

Reference capture stores:
- Initial viewport screenshot.
- Full-page screenshot within the configured height limit.
- Optional scripted scroll recording.
- Structured page facts and observations.
- Console errors and failed requests.

It checks \`robots.txt\`, rejects private/reserved destinations, and does not sign in, bypass
access controls, submit forms, crawl a gallery or download a full site's asset library.
Captures remain \`captured_unverified\` until the agent reviews the artifacts.

### MCP tool inventory

| Group | Tools | Count |
|---|---|---:|
| Project and decisions | project.create, project.get, project.list, project.advance, decision.add, vertical.get | 6 |
| Research and evidence | reference.capture, reference.add, visual.audit, webgl.evaluate | 4 |
| Design intelligence and validation | design.palette.recommend, motion.recommend, design.catalog, design-brain.plan, visual-critic.evaluate, design.contrast, design.tokens.validate, architecture.validate, motion.validate | 9 |
| Motion system and 3D architecture | motion.system.recommend, 3d.stack.recommend | 2 |
| Release and distribution | release.evaluate, distribution.targets, distribution.readiness, distribution.record | 4 |
| Original SPATIAL tools | strategy, reference, architecture, tokens, scene, audit, role-map | 7 |
| Experimental Design Genome / legacy federation | genome.create, genome.mutate, genome.breed, genome.fitness, genome.list, federation.status | 6 |
| Business Visual DNA | business-dna.create, business-dna.validate, business-dna.save, business-dna.get | 4 |
| Creative governance | creative-direction.validate, creative-direction.present, creative-direction.approve, design-conformance.evaluate | 4 |
| Benchmark evidence | benchmark.run.create, benchmark.run.append, benchmark.run.verify | 3 |
| **Total** | | **52** |

The Design Genome fitness value is a token heuristic. It is not a browser performance
measurement, WCAG certification or objective measure of visual quality. The SPATIAL and
Design Genome tools are retained as legacy/experimental surfaces while the shared core evolves.

### Provider packages

\`npm run build:plugins\` generates ten local package targets under \`.dist/plugins/\`:

- Portable Agent Plugin
- Qwen Code portable package
- OpenAI skills-only directory draft
- Antigravity native plugin
- Claude Code plugin
- Cursor plugin
- Gemini CLI extension
- OpenCode native Skill + command plugin
- Cline MCP setup/submission guide
- VS Code GitHub Copilot Agent Plugin 1.0 bundle (Skill + MCP)

\`npm run validate:plugins\` checks the generated manifests, skills, local MCP paths and
package contents. The templates are not provider approvals or public listings.

## Production and marketplace policy

Marketplace distribution is a post-production phase. Before a submission, Vexolith needs a
release report with evidence for build, runtime, primary conversion, responsive behavior,
keyboard and accessibility checks, reduced motion, security, performance, legal/licensing,
documentation and support. Visual products must pass the Three.js scene gate; only a report with `deliverableType: non_visual` and a separate `nonVisualReason` can mark that gate not applicable.

The current MCP server is local stdio; no hosted multi-tenant remote MCP endpoint exists yet.
Public remote connector submissions may require HTTPS transport, authentication/OAuth, domain
verification, a production site, privacy/terms/support pages, a demo and provider-specific
positive/negative test cases. The OpenAI public directory draft therefore contains the skill
only; it does not pretend a local stdio server is a universal public connector.

See:
- \`distribution/submission-plan.md\`
- \`distribution/target-research-sources.md\`
- \`knowledge/marketplace/targets.json\`

No official provider approval, partnership, marketplace listing, external customer count,
token saving or design-quality benchmark is currently claimed.

## Benchmark protocol

The first product-site benchmark is Vexolith's own landing page. Its fixed brief, creative
direction, page architecture and motion storyboard live under
\`benchmarks/reference-outputs/vexolith/\`.

The benchmark compares the same underlying coding model:
- without Vexolith
- with the Vexolith skill
- with the skill and MCP
- with the full workflow and browser verification

Run repeated trials and report medians/ranges. Do not claim improved design quality or lower
token consumption without measurements.

## Repository map

- \`landing.html\` — Vexolith product landing page.
- \`SKILL.md\` — canonical agent workflow.
- \`packages/core/\` — project, design and release contracts.
- \`mcp-server/\` — local stdio MCP server.
- \`reference-engine/\` — local Playwright reference capture.
- \`knowledge/verticals/\` — business and developer-tool profiles.
- \`knowledge/design-workflow/\` — packaged reference research, creative approval, conformance and run governance.
- \`knowledge/motion/\` — motion system, 85 patterns, inspiration research, implementation recipes and license-aware library registry.
- \`knowledge/3d/\` — renderer selection, scene architecture, DOM/canvas boundaries and WebGL fallback contracts.
- \`knowledge/marketplace/\` — official distribution routes and prerequisites.
- \`distribution/templates/\` — provider-specific package templates.
- \`scripts/build-plugins.js\` — provider package builder.
- \`scripts/validate-plugin-packages.js\` — generated package validation.
- \`benchmarks/\` — fixed Vexolith product task and benchmark protocol.

## License

MIT. See \`LICENSE\`.
