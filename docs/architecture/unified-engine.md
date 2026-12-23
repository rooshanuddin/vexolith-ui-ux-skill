# Vexolith Unified Design Engineering Architecture

## Goal

Keep the skill, MCP server, CLI, and host plugins as adapters around shared deterministic
capabilities. Do not implement design logic separately in each adapter.

## Current alpha foundation

- packages/core/contracts.js: project schema, verticals, phases, reference evidence rules,
  sequential state transitions, and safe artifact path validation.
- packages/core/project-store.js: local project JSON state under .vexolith/projects/,
  atomic file replacement, per-project in-process write serialization, and immutable project IDs.
- packages/core/decision-policy.js: vertical defaults, OpenRouter-first reference ordering,
  and an explicit conservative WebGL justification gate.
- packages/core/design-contracts.js: contrast, token, architecture and motion validators plus
  evidence-backed production release gates.
- packages/core/distribution-policy.js: provider route registry and per-platform readiness checks.
- scripts/build-plugins.js: repeatable build of nine provider package targets.
- reference-engine/capture.js: optional Playwright capture of one public page, evidence artifacts,
  robots.txt check, and private-network request guard.
- reference-engine/local-audit.js: localhost-only Playwright audit at four viewport sizes, with
  screenshots, reduced-motion mode, asset/DOM signals and runtime errors.
- knowledge/: compact vertical, reference-priority, and motion-pattern guidance.

## Data flow

1. Host adapter receives a user request.
2. Skill selects relevant workflow phases and knowledge files.
3. Core validates project state and design contracts.
4. Reference engine captures public references and audits the local implementation; both store local browser evidence artifacts.
5. Shared design contracts validate tokens, page architecture and motion plans.
6. MCP exposes shared project, reference evidence, local visual audit, design, release and distribution operations to agents.
7. The release evaluator checks evidence-backed gates; provider packages are built only as
   local candidates and still require clean host installation tests.

## Persistence boundary

The current project store is local and project-scoped. It is not a remote federation service.
Do not claim cross-device or cross-harness synchronization until a separately secured,
persistent transport and conflict strategy exist.

## Evidence contract

- observed: must include capture timestamp, at least one artifact path, and a concrete observation.
- inferred: a reasoned conclusion not directly established by captured evidence.
- unavailable: the page, route, or behavior could not be accessed.
- unverified: no sufficient verification has been performed.

A URL alone is not evidence that a reference was inspected.

## WebGL decision

WebGL is opt-in by evidence, not by brand style. The decision policy requires value in
storytelling, spatial explanation, interaction, or brand expression; a confirmed performance
budget; and a static/reduced-motion fallback. The numeric helper is a transparent triage
heuristic, not an aesthetic quality score.

## Non-goals for this milestone

- No remote account or multi-user federation.
- No AI provider or model API dependency.
- No auto-installation of third-party component packages.
- No marketplace submission before production readiness and explicit owner approval.
- No authenticated scraping, access-control bypass, or link crawling.
- No copying/redistribution of reference-site assets.
- No claims of visual-quality scoring without a validated evaluator.
