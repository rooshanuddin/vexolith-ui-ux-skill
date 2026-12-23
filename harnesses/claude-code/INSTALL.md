# Claude Code — Vexolith installation

## Marketplace

From Claude Code:

~~~text
/plugin marketplace add rooshanuddin/vexolith-ui-ux-skill
/plugin install vexolith-ui-ux-skill@vexolith-ui-ux-skill
~~~

## Direct skill installation

~~~bash
mkdir -p ~/.claude/skills/vexolith
cp SKILL.md ~/.claude/skills/vexolith/SKILL.md
~~~

On Windows PowerShell:

~~~powershell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.claude\skills\vexolith"
Copy-Item SKILL.md "$env:USERPROFILE\.claude\skills\vexolith\SKILL.md"
~~~

The MCP server is a separate local process. Install its dependencies in mcp-server/
and configure the absolute path in Claude Code's MCP settings.

Verify the plugin and skill commands against the installed Claude Code version.