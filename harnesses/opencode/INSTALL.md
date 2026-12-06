# OpenCode — Vexolith Skill Install

## Method 1: Global skills folder (recommended)

```bash
# macOS / Linux
mkdir -p ~/.config/opencode/skills/vexolith-ui-ux-skill
cp SKILL.md ~/.config/opencode/skills/vexolith-ui-ux-skill/SKILL.md

# Windows PowerShell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.config\opencode\skills\vexolith-ui-ux-skill"
Copy-Item SKILL.md "$env:USERPROFILE\.config\opencode\skills\vexolith-ui-ux-skill\SKILL.md"
```

## Method 2: MCP server connection

Add to your OpenCode MCP configuration (`~/.config/opencode/opencode.json` or `~/.config/opencode/cli.json`):

```json
{
  "mcp": {
    "servers": {
      "vexolith": {
        "type": "local",
        "command": ["node", "/absolute/path/to/vexolith-ui-ux-skill/mcp-server/index.js"]
      }
    }
  }
}
```

Then restart OpenCode.

## Method 3: Project-local skills

```bash
# Inside your project
mkdir -p .opencode/skills/vexolith-ui-ux-skill
cp SKILL.md .opencode/skills/vexolith-ui-ux-skill/SKILL.md
```

## Verify

```bash
# OpenCode will auto-load skills from ~/.config/opencode/skills/
# Invoke by name in any conversation:
# vexolith-ui-ux-skill
```
