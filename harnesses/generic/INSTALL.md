# Generic / Any Agent-Skill-Compatible Harness — Vexolith Skill Install

## Method 1: SKILL.md copy (universal)

Copy `SKILL.md` to your harness's skills directory:

```bash
# Example paths (adjust for your harness):
# ~/.claude/skills/vexolith-ui-ux-skill/SKILL.md
# ~/.codex/skills/vexolith-ui-ux-skill/SKILL.md
# ~/.cursor/skills/vexolith-ui-ux-skill/SKILL.md
# ~/.qwen-code/skills/vexolith-ui-ux-skill/SKILL.md
# ~/.deepseek/skills/vexolith-ui-ux-skill/SKILL.md
# ~/.antigravity/skills/vexolith-ui-ux-skill/SKILL.md
# ~/.config/opencode/skills/vexolith-ui-ux-skill/SKILL.md
```

## Method 2: MCP server (universal)

The MCP server works with any MCP-compatible host. Add to your harness MCP config:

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

## Method 3: Plugin directory

If your harness supports `.claude-plugin` or similar plugin directories:

```bash
cp -r .claude-plugin ~/.<your-harness>/plugins/vexolith-ui-ux-skill
```

## Invoke

Once installed, invoke by name in any conversation:

```
/skill vexolith-ui-ux-skill
```

Or reference it naturally:

```
Use vexolith-ui-ux-skill to design a spatial UI for...
```
