# Vexolith OpenCode plugin

This is a native OpenCode server plugin. It adds the /vexolith command, which injects the
canonical evidence-led workflow into the current session. MCP tools are connected using the
documented opencode.json(c) local-server configuration.

## Local development

Install the package dependencies with npm ci after the final lockfile is generated. Add this
plugin to your opencode.json(c) plugins array. Copy opencode.jsonc and replace the MCP server
path with the absolute path to the checked-out Vexolith repository.

The npm package and MCP server are separate components. Publishing the package to npm makes
it installable by OpenCode; it does not mean the package has been accepted into a curated
marketplace.
