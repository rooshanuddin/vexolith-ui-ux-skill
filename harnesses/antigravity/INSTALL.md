# Antigravity — Vexolith Skill Install

## Method 1: Antigravity plugin install

```bash
agy plugin install https://github.com/vexolith/vexolith-ui-ux-skill
```

## Method 2: Skill file copy

```bash
# macOS / Linux
mkdir -p ~/.antigravity/skills/vexolith-ui-ux-skill
cp SKILL.md ~/.antigravity/skills/vexolith-ui-ux-skill/SKILL.md

# Windows PowerShell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.antigravity\skills\vexolith-ui-ux-skill"
Copy-Item SKILL.md "$env:USERPROFILE\.antigravity\skills\vexolith-ui-ux-skill\SKILL.md"
```

## Method 3: MCP server

Add to Antigravity MCP config:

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
agy plugin list
# vexolith-ui-ux-skill should appear
```

Invoke in Antigravity:
```
/skill vexolith-ui-ux-skill
```
