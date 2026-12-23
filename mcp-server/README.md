# Vexolith MCP server (legacy adapter)

The existing MCP server exposes the original SPATIAL and experimental Design Genome tools.
It remains available while the new shared core is integrated.

## Install

~~~bash
cd mcp-server
npm install
~~~

## Run

~~~bash
node index.js
~~~

## Current tool inventory

The server declares 13 tools:
- 7 SPATIAL tools: strategy, reference, architecture, tokens, scene, audit, role-map.
- 5 genome tools: create, mutate, breed, fitness, list.
- 1 federation-status tool.

Genome and federation state is currently in memory only. It is not persistent across
server restarts. The new project store is local and is not yet connected to this adapter.

## Connect

Configure the host with the absolute path to mcp-server/index.js, using the MCP format
documented by the respective coding agent.