# DeepSeek Harness — Vexolith Skill Install

## Method 1: Skill CLI

```bash
# Install via DeepSeek skills CLI (if available)
skills add vexolith/vexolith-ui-ux-skill --all
```

Or install a specific skill:

```bash
skills add -g vexolith/vexolith-ui-ux-skill --skill vexolith-ui-ux-skill -y
```

## Method 2: Direct skill file copy

```bash
# macOS / Linux
mkdir -p ~/.deepseek/skills/vexolith-ui-ux-skill
cp SKILL.md ~/.deepseek/skills/vexolith-ui-ux-skill/SKILL.md

# Windows PowerShell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.deepseek\skills\vexolith-ui-ux-skill"
Copy-Item SKILL.md "$env:USERPROFILE\.deepseek\skills\vexolith-ui-ux-skill\SKILL.md"
```

## Method 3: MCP server

Add to DeepSeek harness MCP config:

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

Invoke in DeepSeek harness:
```
/skill vexolith-ui-ux-skill
```
