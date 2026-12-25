# Vexolith Agent Plugin

This is the portable local Agent Plugin package for hosts that support the Agent Plugins
standard and local stdio MCP servers.

## Included

- Canonical Vexolith skill under skills/vexolith/.
- Shared project, design, release and distribution contracts.
- First-run MCP bootstrap that installs pinned server dependencies in the plugin's writable data directory; no manual install inside the plugin folder is required.
- Local public-reference capture engine.
- 47 MCP tools exposed through the bundled stdio server, including Business Visual DNA, creative-direction approval, rendered-design conformance, isolated benchmark evidence, design validation and business-specific Three.js recommendations.
- 20 business vertical families, 12 experience archetypes, 85 motion patterns, library/license metadata, and Three.js scene architecture.

## Install prerequisites

Node.js 20+ and npm are required. On the first MCP launch, `mcp-bootstrap.js` installs the
pinned MCP server dependencies into the host's writable `${PLUGIN_DATA}` directory, then
starts the server. This avoids modifying the plugin installation folder and keeps project data
under `${PLUGIN_DATA}/project` by default. Later launches reuse the cached dependencies.

Browser capture is an optional capability. It requires Playwright and Chromium in the
reference-engine runtime; the core design, validation and MCP tools work without Chromium.
Install browser support separately when you need `vexolith.reference.capture` or the local
visual audit.

## Data boundary

The bundled MCP configuration defaults `VEXOLITH_PROJECT_ROOT` to `${PLUGIN_DATA}/project`,
a writable per-installation data directory. Project records are stored under its
`.vexolith/projects/` directory. Set `VEXOLITH_PROJECT_ROOT` explicitly only when you intend
to use another project data root. Reference screenshots and recordings remain local. Only
public HTTP(S) pages are captured; robots.txt and private network destinations are checked.
The tool does not sign in, bypass gates, submit forms, or crawl a website.

## Status

Internal alpha package for local validation. It is not a claim of official marketplace
approval. Provider-specific requirements and outstanding release blockers are recorded in
distribution/submission-plan.md.
