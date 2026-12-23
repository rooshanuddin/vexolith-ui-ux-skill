# Vexolith for Qwen Code

This package follows the portable Agent Plugins format supported by Qwen Code. It bundles
the canonical Vexolith skill and local stdio MCP server.

## Install

Install the plugin from the public Git repository or a generated package directory using
the current Qwen Code Agent Plugins command documented by your installed version. For local
validation, install the package from a fresh directory, inspect its manifest, and test the
server tools.

Node.js 20+ is required. Install runtime dependencies inside the plugin before enabling the
MCP connection:

    npm ci --prefix mcp-server
    npm ci --prefix reference-engine
    reference-engine/node_modules/.bin/playwright install chromium

Chromium is required only for public reference capture. The plugin does not contain API
keys, OAuth client secrets, or a hosted remote MCP service.

This is a portable local package. It is not evidence of inclusion in a Qwen-owned marketplace.
