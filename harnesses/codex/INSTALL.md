# Codex CLI — Vexolith Skill Install

## Method 1: Plugin install

```bash
# Open Codex CLI plugin manager
/plugins

# Search and install
/plugin install vexolith-ui-ux-skill --marketplace vexolith/vexolith-ui-ux-skill
```

## Method 2: Direct skill file copy

```bash
# macOS / Linux
mkdir -p ~/.codex/skills/vexolith-ui-ux-skill
cp SKILL.md ~/.codex/skills/vexolith-ui-ux-skill/SKILL.md

# Windows PowerShell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.codex\skills\vexolith-ui-ux-skill"
Copy-Item SKILL.md "$env:USERPROFILE\.codex\skills\vexolith-ui-ux-skill\SKILL.md"
```

## Method 3: MCP server connection

Add to your Codex MCP configuration:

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

```bash
/plugin list
# vexolith-ui-ux-skill should appear
```

Invoke in Codex:
```
/skill vexolith-ui-ux-skill
```
