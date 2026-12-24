# Vexolith for Qwen Code

This package follows the portable Agent Plugins format supported by Qwen Code. It bundles
the canonical Vexolith skill and local stdio MCP server.

## Install

For a source checkout, generate the portable package and install that directory:

    npm run build:plugins
    qwen extensions install ./.dist/plugins/qwen-code

For a one-command personal setup, use the shared installer instead:

    npm exec --yes --package=github:rooshanuddin/vexolith-ui-ux-skill -- vexolith setup --agent qwen-code

The generated bundle uses the portable Agent Plugins v1 format; it is not a Qwen-owned
marketplace listing.

Node.js 20+ and npm are required. The bundled `mcp-bootstrap.js` installs the pinned
MCP server dependencies into the host's writable plugin data directory on first launch, then
starts the stdio server. The plugin installation folder is not modified. MCP project state is
stored under the plugin data directory by default.

Browser capture is optional and requires Playwright and Chromium in the reference-engine
runtime. The core design, Business Visual DNA, validation, motion and Three.js architecture
tools remain available without Chromium.

The portable package exposes 36 Vexolith MCP tools, including business-aware research priors,
release gates, license-aware motion recommendations and business-specific Three.js stack plans.

This is a portable local package. It is not evidence of inclusion in a Qwen-owned marketplace.
