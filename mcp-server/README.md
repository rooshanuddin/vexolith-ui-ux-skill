# vexolith-mcp-server

MCP server for the vexolith-ui-ux-skill. Exposes spatial UI/UX design capabilities as MCP tools for use with Claude Desktop, OpenCode, Cursor, and any MCP-compatible host.

## Install

```bash
cd mcp-server
npm install
```

## Run

```bash
npm start
```

## Tools

| Tool | Description |
|------|-------------|
| `vexolith.strategy` | Define CTA, audience, journey, conversion goal |
| `vexolith.reference` | Inspect references, record observed mechanics |
| `vexolith.architecture` | Map sections, DOM/canvas boundary |
| `vexolith.tokens` | Generate design token system |
| `vexolith.scene` | Specify Three.js scene, assets, uniforms |
| `vexolith.audit` | Accessibility + performance audit |
| `vexolith.role-map` | Per-section role map |

## Connect

Add to your MCP client configuration:

```json
{
  "mcpServers": {
    "vexolith": {
      "command": "node",
      "args": ["/path/to/vexolith-ui-ux-skill/mcp-server/index.js"]
    }
  }
}
```
