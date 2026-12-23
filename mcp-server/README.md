# Vexolith MCP server

The MCP server exposes 31 tools: the original SPATIAL and experimental Design Genome tools, plus the shared project, evidence, design validation, release and distribution contracts.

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

The server declares 31 tools:
- 7 SPATIAL tools: strategy, reference, architecture, tokens, scene, audit, role-map.
- 5 experimental genome tools: create, mutate, breed, fitness, list.
- 1 legacy federation-status tool (in-memory only).
- 18 shared-core tools: project.create, project.get, project.list, project.advance, decision.add, reference.capture, visual.audit, reference.add, vertical.get, webgl.evaluate, design.contrast, design.tokens.validate, architecture.validate, motion.validate, release.evaluate, distribution.targets, distribution.readiness, distribution.record.

Project files are persisted locally under .vexolith/projects/ in the configured project
root. Set VEXOLITH_PROJECT_ROOT when the MCP server's working directory is not the project
root. Genome and legacy federation registries remain in-memory only.

## Public reference capture and local visual audit

Install the local browser dependencies with `npm ci --prefix reference-engine` and
`reference-engine/node_modules/.bin/playwright install chromium`. The reference.capture
tool records one public URL at a time under `.vexolith/references/`. It checks robots.txt,
blocks private-network targets, does not authenticate or crawl links, and records captures
as unverified until the agent reviews the evidence.

The visual.audit tool is restricted to the exact localhost origin. It captures desktop, tablet, mobile and reduced-motion screenshots plus a paced desktop scroll video, checks overflow, asset loading, unnamed controls, duplicate IDs and runtime errors, and writes artifacts under .vexolith/audits/. Its output requires manual visual review and is not a WCAG certification or automatic design score.

## Project and design tools

Create, list, resume and advance projects. decision.add keeps design decisions auditable.
Use reference.capture for public pages, then review the screenshot/report before attaching
observations. The design validators check contrast, tokens, architecture and motion. The
release.evaluate tool requires evidence for every passing gate. distribution.readiness
checks provider-specific prerequisites; distribution.record tracks a confirmed status locally
and does not submit forms or contact a provider.

## Connect

Configure the host with the absolute path to mcp-server/index.js, using the MCP format
documented by the respective coding agent.