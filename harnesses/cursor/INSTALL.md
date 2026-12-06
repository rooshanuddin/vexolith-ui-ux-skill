# Cursor — Vexolith Skill Install

## Method 1: Plugin marketplace

```bash
# In Cursor Agent chat
/add-plugin vexolith-ui-ux-skill

# Or search "vexolith" in the plugin marketplace and click Install
```

## Method 2: Skill file copy

```bash
# macOS / Linux
mkdir -p ~/.cursor/skills/vexolith-ui-ux-skill
cp SKILL.md ~/.cursor/skills/vexolith-ui-ux-skill/SKILL.md

# Windows PowerShell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.cursor\skills\vexolith-ui-ux-skill"
Copy-Item SKILL.md "$env:USERPROFILE\.cursor\skills\vexolith-ui-ux-skill\SKILL.md"
```

## Method 3: MCP server

Add to Cursor MCP settings:

```json
{
  "mcpServers": {
    "vexolith": {
      "command": "node",
      "args": ["/absolute/path/to/vexolith-ui-ux-skill/mcp-server/index.js"]
    }
  }
}
```

## Verify

In Cursor Agent chat:
```
/skill vexolith-ui-ux-skill
```
