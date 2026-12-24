# Vexolith for Qwen Code

This package follows the portable Agent Plugins format supported by Qwen Code. It bundles
the canonical Vexolith skill and local stdio MCP server.

## Install

Install the plugin from the public Git repository or a generated package directory using
the current Qwen Code Agent Plugins command documented by your installed version. For local
validation, install the package from a fresh directory, inspect its manifest, and test the
server tools.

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
