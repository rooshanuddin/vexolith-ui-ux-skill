# Vexolith Agent Plugin

This is the portable local Agent Plugin package for hosts that support the Agent Plugins
standard and local stdio MCP servers.

## Included

- Canonical Vexolith skill under skills/vexolith/.
- Shared project, design, release and distribution contracts.
- Local public-reference capture engine.
- 36 MCP tools exposed through the bundled stdio server, including Business Visual DNA, design validation, and business-specific Three.js recommendations.
- 20 business vertical families, 12 experience archetypes, 85 motion patterns, library/license metadata, and Three.js scene architecture.

## Install prerequisites

Node.js 20+ is required. Install runtime dependencies inside the plugin directory before
enabling the bundled local MCP server:

    npm ci --prefix mcp-server
    npm ci --prefix reference-engine
    reference-engine/node_modules/.bin/playwright install chromium

The Chromium download is only needed for vexolith.reference.capture. The local MCP process
can start without Chromium, but reference capture will report a clear dependency error until
the browser is installed.

## Data boundary

MCP project records are stored in the process working directory's .vexolith/projects folder
unless VEXOLITH_PROJECT_ROOT is configured. Reference screenshots and recordings are stored
under .vexolith/references. Only public HTTP(S) pages are captured; robots.txt and private
network destinations are checked. The tool does not sign in, bypass gates, submit forms, or
crawl a website.

## Status

Internal alpha package for local validation. It is not a claim of official marketplace
approval. Provider-specific requirements and outstanding release blockers are recorded in
distribution/submission-plan.md.
