# Antigravity — Vexolith installation

Antigravity support is an adapter target; verify the current IDE's supported plugin,
agent-skill, and MCP configuration formats before relying on a CLI command.

## Skill directory

~~~bash
mkdir -p ~/.antigravity/skills/vexolith
cp SKILL.md ~/.antigravity/skills/vexolith/SKILL.md
~~~

Windows PowerShell:

~~~powershell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.antigravity\skills\vexolith"
Copy-Item SKILL.md "$env:USERPROFILE\.antigravity\skills\vexolith\SKILL.md"
~~~

## MCP server

If the installed Antigravity version supports local MCP servers, configure the command
and absolute path using its documented configuration format:

- Command: node
- Entry point: /absolute/path/to/vexolith-ui-ux-skill/mcp-server/index.js

Do not assume the agy CLI or plugin manifest is installed unless verified locally.