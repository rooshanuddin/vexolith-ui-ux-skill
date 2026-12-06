# OpenCode Tool Adaptations

When running Vexolith inside OpenCode, use these native capabilities:

| Vexolith action | OpenCode capability | Notes |
|-----------------|---------------------|-------|
| Skill invocation | `skill` tool with `id: vexolith-ui-ux-skill` | Loads this skill's instructions |
| File operations | `read`, `write`, `edit` | Create/edit SKILL.md and project files |
| Shell commands | `shell` | Run validation, gltf-transform, npm |
| Web research | `websearch`, `webfetch` | Inspect references from the reference library |

## Installation in OpenCode

Copy `SKILL.md` to your global skills folder:

```bash
# macOS / Linux
cp SKILL.md ~/.config/opencode/skills/vexolith-ui-ux-skill/SKILL.md

# Windows PowerShell
Copy-Item SKILL.md "$env:USERPROFILE\.config\opencode\skills\vexolith-ui-ux-skill\SKILL.md"
```

Then invoke by name: `vexolith-ui-ux-skill`.

## MCP Connection

Connect the MCP server via your OpenCode MCP configuration:

```json
{
  "mcp": {
    "servers": {
      "vexolith": {
        "type": "local",
        "command": ["node", "/path/to/vexolith-ui-ux-skill/mcp-server/index.js"]
      }
    }
  }
}
```
