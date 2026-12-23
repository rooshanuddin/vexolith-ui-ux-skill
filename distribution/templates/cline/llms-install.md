# Vexolith MCP installation for Cline

Vexolith currently uses a local stdio MCP server. It is not yet a hosted remote service.

1. Clone the public Vexolith repository.
2. Install Node.js 20+.
3. Run npm ci in the mcp-server directory.
4. Add a Cline MCP server entry with command node and args pointing to the absolute path
   of mcp-server/index.js.
5. Set VEXOLITH_PROJECT_ROOT to the current project workspace's .vexolith directory.
6. Test the server with the Cline MCP Servers view and verify all listed tools.
7. For public-reference capture, install the pinned reference-engine dependencies and
   Playwright Chromium.

Example MCP settings entry:

~~~json
{
  "mcpServers": {
    "vexolith": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/vexolith/mcp-server/index.js"],
      "env": {
        "VEXOLITH_PROJECT_ROOT": "/ABSOLUTE/PATH/YOUR-PROJECT/.vexolith"
      },
      "disabled": false,
      "autoApprove": []
    }
  }
}
~~~

All external tool calls remain subject to the host's approval and permission model.
