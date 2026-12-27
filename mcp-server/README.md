# Vexolith MCP server

The server exposes **52 tools**: 7 legacy SPATIAL tools, 5 Design Genome tools, 1 legacy
federation-status tool, 36 shared-core tools, and 3 optional Rust/Python worker tools.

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

- 7 SPATIAL tools: strategy, reference, architecture, tokens, scene, audit, role-map.
- 5 experimental Design Genome tools: create, mutate, breed, fitness, list.
- 1 legacy federation-status tool (in-memory only).
- 36 shared-core tools:
  - Project and decisions: project.create, project.get, project.list, project.advance,
    decision.add, vertical.get.
  - Research and evidence: reference.capture, visual.audit, reference.add, webgl.evaluate.
  - Design Brain: design-brain.plan (vertical playbooks, experience archetypes, evidence-backed direction specificity, visual-medium selection and implementation contract).
  - Visual critic: visual-critic.evaluate (hash-verified desktop/tablet/mobile/reduced-motion screenshots, ten craft dimensions, independent-review assertion and prioritised repair plan).
  - Business Visual DNA: business-dna.create, business-dna.validate, business-dna.save,
    business-dna.get.
  - Creative governance: creative-direction.validate, creative-direction.present,
    creative-direction.approve, design-conformance.evaluate.
  - Benchmark evidence: benchmark.run.create, benchmark.run.append, benchmark.run.verify.
  - Design and motion: design.palette.recommend, motion.recommend, design.catalog,
    motion.system.recommend, 3d.stack.recommend, design.contrast, design.tokens.validate,
    architecture.validate, motion.validate.
  - Release and distribution: release.evaluate, distribution.targets,
    distribution.readiness, distribution.record.

## Rust and Python workers

The MCP server supervises two optional local JSON Lines workers:

- Rust validates shared JSON contracts and verifies project-relative evidence hashes.
- Python retrieves relevant Vexolith knowledge using BM25 and profiles the local project
  without executing its code.

Build and install from the repository root:

    cargo build --release --manifest-path rust/Cargo.toml
    python -m pip install -e ./python

Set VEXOLITH_RUST_ENGINE or VEXOLITH_PYTHON only when the executable cannot be discovered
by default. The MCP host passes VEXOLITH_PROJECT_ROOT, VEXOLITH_KNOWLEDGE_DIR and
VEXOLITH_CONTRACTS_DIR to the Python worker.

**These workers do not invoke an AI model or contact a model provider.** The active agent
harness is the only reasoning engine. There are no VEXOLITH_AI_API_KEY, VEXOLITH_AI_MODEL
or VEXOLITH_AI_BASE_URL settings.

The new tools are:
- vexolith.runtime.status — reports optional Rust and Python worker availability.
- vexolith.evidence.verify — verifies SHA-256 hashes for files under the configured project root.
- vexolith.intelligence.context — returns BM25 knowledge matches and, when requested, static
  source/project facts such as framework dependencies, CSS tokens, markup and asset metadata.

The Python inspector never executes project code. Its report is not a rendered-browser audit,
a visual-quality opinion or proof that interactions work. The connected agent interprets the
returned facts and uses Playwright/browser evidence for runtime review. The Python worker does
not send project contents or screenshots to any remote service.

A worker that is not installed does not prevent the existing MCP tools from running. See
docs/architecture/rust-python-runtime.md for protocol, security and limitations.

## Creative direction and review

Creative directions must be compared and explicitly approved before full implementation.
The present tool persists a versioned direction proposal after verifying preview files and digests.
The approve tool loads that exact proposal, then persists a SHA-256-frozen artifact. Approval text
cannot authenticate the human speaker; the host/Skill must invoke it only after explicit owner approval.

The design-conformance evaluator compares measured rendered facts and evidence with the exact
approved contract. It requires a reviewer identity different from the implementation agent,
desktop/tablet/mobile/reduced-motion captures and evidence-backed manual checks. It is not a
substitute for a human visual review, accessibility certification or browser instrumentation.

## Benchmark runs

benchmark.run.create creates a new disposable project directory and immutable run manifest.
benchmark.run.append adds a SHA-256 chained event. benchmark.run.verify validates the manifest
digest and event chain. Sealed and aborted runs reject further writes. Hash chaining is
tamper-evident, not WORM storage; preserve repository history or a trusted artifact archive.

## Public reference capture and local visual audit

Install browser dependencies with npm ci --prefix reference-engine and
reference-engine/node_modules/.bin/playwright install chromium. The reference.capture tool
records one public URL at a time under .vexolith/references/. It checks robots.txt, blocks
private-network targets, does not authenticate or crawl links, and records captures as unverified
until the agent reviews the evidence.

The visual.audit tool is restricted to the exact localhost origin. It captures desktop, tablet,
mobile and reduced-motion screenshots plus a paced desktop scroll video, checks overflow, asset
loading, unnamed controls, duplicate IDs and runtime errors, and writes artifacts under
.vexolith/audits/. Its output requires manual visual review and is not a WCAG certification or
automatic design score.

## Project and release tools

Create, list, resume and advance projects. decision.add keeps design decisions auditable.
Use reference.capture for public pages, then review the screenshot/report before attaching
observations. The design validators check contrast, tokens, architecture and motion.
release.evaluate requires evidence for every passing gate. distribution.readiness checks
provider-specific prerequisites; distribution.record tracks a confirmed status locally and
does not submit forms or contact a provider.

Configure the host with the absolute path to mcp-server/index.js, using the MCP format
documented by the respective coding agent.
