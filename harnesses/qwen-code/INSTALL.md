# Qwen Code — Vexolith Skill Install

## Method 1: Extension install

```bash
qwen extensions install vexolith/vexolith-ui-ux-skill
```

Or install directly from this repository:

```bash
qwen extensions install https://github.com/vexolith/vexolith-ui-ux-skill
```

## Method 2: Skill file copy

```bash
# macOS / Linux
mkdir -p ~/.qwen-code/skills/vexolith-ui-ux-skill
cp SKILL.md ~/.qwen-code/skills/vexolith-ui-ux-skill/SKILL.md

# Windows PowerShell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.qwen-code\skills\vexolith-ui-ux-skill"
Copy-Item SKILL.md "$env:USERPROFILE\.qwen-code\skills\vexolith-ui-ux-skill\SKILL.md"
```

## Method 3: MCP server

Add to Qwen Code MCP config:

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
qwen extensions list
# vexolith-ui-ux-skill should appear
```

Invoke in Qwen Code:
```
/skill vexolith-ui-ux-skill
```
