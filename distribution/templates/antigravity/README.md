# Vexolith for Google Antigravity

Vexolith is a design-engineering workflow and local MCP server for agentic product design.
It includes research evidence contracts, business-vertical profiles, motion planning,
design validation, a Playwright-based public reference capture engine, and release gates.

## Local validation

1. Install Node.js 20+.
2. Install MCP dependencies: npm ci --prefix mcp-server.
3. Install reference-engine dependencies only when using browser capture:
   npm ci --prefix reference-engine.
4. Install Chromium:
   reference-engine/node_modules/.bin/playwright install chromium.
5. Run agy plugin validate --strict against this plugin directory.
6. Install locally and test the MCP server and all advertised tools.

Project data is stored in the plugin's Antigravity-managed PLUGIN_DATA directory. No OAuth
secret or private credential is bundled. This is an alpha local package, not an official
Marketplace listing.
