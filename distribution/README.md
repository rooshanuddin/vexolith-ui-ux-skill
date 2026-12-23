# Vexolith provider distribution

Vexolith provider integrations are generated from the canonical SKILL.md, shared core,
MCP implementation, and provider-specific templates.

## Build local plugin packages

From the repository root:

    npm run build:plugins
npm run validate:plugins

Generated packages are written to .dist/plugins/. The build includes nine provider packages. The structural validator checks each
manifest, skill path, and bundled runtime before CI accepts the package set.

The build includes:
- Portable Agent Plugin package for supported local-stdio hosts (Qwen Code and Antigravity).
- Antigravity native plugin bundle.
- Claude Code plugin bundle.
- Gemini CLI extension.
- Cursor plugin bundle.
- OpenCode native plugin wrapper and MCP configuration.
- OpenAI skills-only directory package (MCP remains separate until the remote service is production-ready).

## Local prerequisites

The current MCP server is a local stdio process that loads source code from the plugin package.
Install dependencies in the generated package before enabling the MCP connection:

    npm ci --prefix .dist/plugins/agent-plugin/mcp-server
    npm ci --prefix .dist/plugins/agent-plugin/reference-engine

Install Playwright's Chromium browser when using public reference capture or local visual audit tools:

    .dist/plugins/agent-plugin/reference-engine/node_modules/.bin/playwright install chromium

For Windows, use the generated .cmd launcher under reference-engine/node_modules/.bin/.

This alpha package is designed for local validation and host integration testing. It is not
yet eligible for every public Marketplace path. Public remote-MCP directories need a hosted
HTTPS endpoint, an appropriate authentication and tenant-isolation model, production release
evidence, privacy and support pages, and provider-specific review materials. Do not publish
a dummy endpoint or claim official inclusion before approval.

## Canonical sources

- Skill: SKILL.md
- MCP server: mcp-server/
- Shared core: packages/core/
- Reference capture and local visual audit: reference-engine/
- Vertical profiles and marketplace route registry: knowledge/

Provider-specific routes and prerequisites are tracked in knowledge/marketplace/targets.json
and distribution/submission-plan.md.
