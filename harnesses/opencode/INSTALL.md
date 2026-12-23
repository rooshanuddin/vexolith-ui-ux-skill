# OpenCode — Vexolith installation

Vexolith supports the canonical skill, a native OpenCode command plugin package, and a
separate local stdio MCP server. These are distinct integrations.

## Method 1: Install the skill

~~~bash
mkdir -p ~/.config/opencode/skills/vexolith
cp SKILL.md ~/.config/opencode/skills/vexolith/SKILL.md
~~~

Windows PowerShell:

~~~powershell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.config\opencode\skills\vexolith"
Copy-Item SKILL.md "$env:USERPROFILE\.config\opencode\skills\vexolith\SKILL.md"
~~~

## Method 2: Connect the local MCP server

Use OpenCode's documented `mcp` configuration key in `opencode.json`:

~~~json
{
  "mcp": {
    "vexolith": {
      "type": "local",
      "command": ["node", "/absolute/path/to/vexolith-ui-ux-skill/mcp-server/index.js"],
      "enabled": true
    }
  }
}
~~~

Set `VEXOLITH_PROJECT_ROOT` to an explicit project-local data folder if OpenCode's working
directory is not the project root. Install dependencies with `npm ci --prefix mcp-server`.
The reference capture tool additionally requires `npm ci --prefix reference-engine` and
Playwright Chromium.

## Method 3: Native OpenCode plugin

A native plugin template is under `distribution/templates/opencode/`. It adds a
`/vexolith` command and injects the canonical skill when invoked. Test the generated package
against the installed OpenCode version before publishing it to npm.

## Verify

Start OpenCode, inspect the MCP server connection, and invoke Vexolith on a real repository.
The local MCP server currently exposes 30 tools. A successful connection alone is not a
complete host compatibility test.
