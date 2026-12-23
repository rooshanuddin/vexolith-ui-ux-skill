# Vexolith for Cursor

This Cursor plugin bundles the Vexolith skill and local stdio MCP server. It is a local
alpha plugin package for clean-profile installation testing, not a published Marketplace
listing.

Install Node.js 20+, then run npm ci in mcp-server/. For reference capture, run npm ci in
reference-engine/ and install Playwright Chromium. Verify that Cursor resolves the bundled
MCP path and starts all 30 tools. Project data is written to the workspace's .vexolith folder.

Before a Marketplace submission, test a clean installation, inspect every bundled file,
complete the security and legal disclosures, and review the current Cursor Publisher Terms.
