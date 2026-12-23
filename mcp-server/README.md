# Vexolith MCP server (legacy adapter)

The MCP server exposes the original SPATIAL and experimental Design Genome tools plus project and decision contracts from the shared core.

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

The server declares 20 tools:
- 7 SPATIAL tools: strategy, reference, architecture, tokens, scene, audit, role-map.
- 5 experimental genome tools: create, mutate, breed, fitness, list.
- 1 legacy federation-status tool (in-memory only).
- 7 shared-core tools: reference.capture, project.create, project.get, project.advance, reference.add, vertical.get, webgl.evaluate.

Project files are persisted locally under .vexolith/projects/ in the configured project
root. Set VEXOLITH_PROJECT_ROOT when the MCP server's working directory is not the project
root. Genome and legacy federation registries remain in-memory only.

## Public reference capture

Install the local browser dependencies with `npm ci --prefix reference-engine` and
`reference-engine/node_modules/.bin/playwright install chromium`. The reference.capture
tool records one public URL at a time under `.vexolith/references/`. It checks robots.txt,
blocks private-network targets, does not authenticate or crawl links, and records captures
as unverified until the agent reviews the evidence.

## Project tools

Create a project with name, vertical, and business objective. Use project.get to resume,
project.advance for one validated phase transition, and reference.add to attach evidence.
The webgl.evaluate tool refuses a 3D recommendation unless the score is sufficient, a
performance budget is confirmed, and a fallback is available.

## Connect

Configure the host with the absolute path to mcp-server/index.js, using the MCP format
documented by the respective coding agent.