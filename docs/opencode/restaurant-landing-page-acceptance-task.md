# OpenCode acceptance task — restaurant website from a plain-language request

**Purpose:** test that the installed Vexolith skill/plugin/MCP can infer a complete visual system from a normal business request. This is a gate for broader adoption, not a production client build.

## 1. Bootstrap all three components in a clean test environment

The Vexolith integration has three distinct parts. All must be installed and verified before the
website request is given:

1. Canonical Agent Skill: `.agents/skills/vexolith/SKILL.md` and the complete packaged knowledge tree.
2. Shared local MCP server: `.vexolith/runtime/mcp-server/index.js`, configured in OpenCode as
   `vexolith`, with all 49 tools discoverable.
3. Native OpenCode plugin: the generated `@vexolith/opencode-plugin` package, locally configured
   from a directory for pre-publication testing or installed from npm after publication.

**Pre-publication test:** follow the isolated local setup in
`distribution/templates/opencode/README.md`. It installs project-scoped Skill/MCP components,
builds the native plugin package and adds the local plugin directory to the demo project's
`opencode.json`. Do not substitute a manually opened Vexolith checkout for the installed Skill,
and do not rely on the installer session as the build session.

**Release-level test:** after maintainer publication, install the exact alpha package and verify it
separately:

```bash
opencode plugin add @vexolith/opencode-plugin@alpha
opencode plugin list
opencode plugin check
```

Restart OpenCode and confirm that the package loads its own `SKILL.md` and the complete
`knowledge/business-visual-dna/`, `knowledge/design-brain/`, `knowledge/motion/`, `knowledge/3d/` and
`knowledge/design-workflow/` trees. The npm plugin and the local MCP server remain separate;
installing the plugin does not silently install or connect the MCP server.

Before entering the build task, capture:
- OpenCode version and host OS;
- exact Vexolith Git commit or npm package version;
- canonical Skill, MCP and plugin versions;
- successful Skill file/tree inspection;
- successful MCP initialize, tools/list (49 tools), a read-only catalog call and `vexolith.design-brain.plan`;
- native plugin load evidence and successful `/vexolith` registration;
- a fresh project path and a fresh OpenCode session ID.

If any one component is absent, stop the benchmark before implementation and record the bootstrap
failure. Do not allow a successful Skill-only or MCP-only run to count as an integrated Vexolith
acceptance.

## 2. Give OpenCode this exact user request

Do not add terms such as Three.js, 3D, WebGL, GSAP, scroll animation, camera, shaders, component library or design system. The point is to test whether Vexolith infers the system itself.

> **Build a restaurant landing page.**

That is the complete user prompt. Vexolith must start from that request and use its installed knowledge, research workflow and MCP tools.

Do not append technology instructions, design references or requirements to the prompt. The
acceptance must measure whether Vexolith derives them itself. The agent may ask business-discovery
questions; when the test is run unattended, use a fixed, versioned discovery-answer fixture and
preserve the exact transcript so the model comparison remains fair.

## 3. Expected agent behavior

OpenCode must:

1. Inspect the target repository and identify existing framework, routing, styling, build/test scripts and constraints. Preserve working code and data; do not replace the project architecture without a concrete reason.
2. Interview the owner conversationally before selecting a visual direction. Ask a small number of high-impact restaurant questions about the business identity, location/market, cuisine and actual menu, signature dish or experience, target guests, service model, differentiator, price positioning and desired action (reservation, ordering, visit or enquiry). Ask follow-ups only for material unknowns; do not turn discovery into a lengthy form or ask the owner to choose technical frameworks. Summarize the answers and confirm material assumptions before research and design. Record each item as owner-confirmed fact, preference, assumption, research task or unresolved question. If the owner skips a question, use an explicitly labeled fictional demo assumption; never invent real facts.
3. Read the Business Visual DNA vertical matrix and select the best experience archetype. A restaurant category by itself is not a layout or visual direction.
   - Call `vexolith.design.catalog`, then `vexolith.vertical.get` with the inferred vertical and subvertical.
   - Record the resolver result. For `matched`, use canonical values. For `needs-research`, preserve the niche wording and collect evidence; never silently substitute a nearby subvertical. For `custom` or `unresolved`, state the reasoning and keep the category brief-led.
4. Research 2–3 relevant restaurants or food brands for category conventions, information architecture and conversion patterns. Research 2–4 visual references selected for the inferred archetype, including the user-supplied Noirgrid Burger reference when reachable, the MotionSites case-study file and relevant Awwwards/Landing Love examples. Capture and record actual observations; do not infer unviewed mechanics. Record unavailable pages as unavailable; do not pretend to have inspected them. Use official technical documentation for the selected medium.
5. Produce `business-visual-dna.json` before UI implementation. Save it as a draft, call `vexolith.business-dna.validate`, and do not mark it ready until all evidence artifacts have been written to disk under the active project root. Save the validated ready artifact at `docs/vexolith/<projectId>/business-visual-dna.json`; direction presentation is blocked until this file is valid, ready and hash-bound. Verified facts must map to reachable official-business source records; competitors must have mapped artifact-backed observations, or a clear `competitorsUnavailableReason` must document why direct competitors cannot be verified. Reachable business, competitor and visual reference records must include capture date and viewport dimensions/device. Also create:
   - `research/competitor-map.md`
   - `research/reference-cards.md`
   - `design/design-brain-plan.json`
   - `design/visual-medium-decision.md`
   - `design/scene-storyboard.md` (only for live-3D or pre-rendered-3D)
   - `design/section-choreography.md`
   - `design/asset-manifest.json`

6. Create at least two materially different creative directions. Each must specify its visual thesis,
   audience fit, hero composition, typography, named palette roles and exact design tokens,
   composition, section narrative, signature interaction, mobile adaptation, exclusions, preview
   file/hash, and a justified visual-medium approach. Include a Three.js scene/rendering approach only if live-3D is selected. Use the user's observed preferences (liked,
   disliked, and why) as a project-scoped Taste profile.
7. Call `vexolith.creative-direction.validate`, persist both previewed directions using
   `vexolith.creative-direction.present`, and show the owner the actual previews. Wait for a named
   direction selection. Do not build the full site before explicit owner approval. Approval must
   use the exact direction ID/version and the SHA-256 returned by the presentation tool:
   `I APPROVE VEXOLITH DIRECTION <directionId> VERSION <version>`.
   Preserve the owner message reference and call `vexolith.creative-direction.approve`. The
   resulting versioned snapshot is the design authority. Any material change requires a new
   version and renewed approval.
8. Write an original visual thesis for this particular fictional or verified restaurant. Choose one signature moment that makes the food, craft, space or guest experience understandable. Do not copy the MotionSites examples' names, exact compositions, assets, prompts or animation sequences.
9. Choose the visual medium that best expresses the approved restaurant concept and visitor task. If the Noirgrid Burger reference is reachable, inspect its product-led treatment and record only observed mechanics; do not infer its implementation from appearance. Adapt the principle to the actual restaurant without copying source identity, composition, assets or model. Use live Three.js only when spatial inspection/direct manipulation materially improves the experience and verified assets plus a GPU budget support it. Prepared 3D frames/video, photography, SVG/canvas or DOM/CSS may be better.
10. Keep navigation, menu, dietary/allergen information, price, opening/location data, reservation/order forms and primary calls to action in semantic DOM. A visual scene or media element supports the page; it never replaces the business interface.
11. Add a coherent motion language and a small set of choreographed interactions. Keep native scrolling. Provide touch and keyboard alternatives and honor `prefers-reduced-motion`.
12. Use original procedural geometry or assets with explicit commercial-use permission. Do not use paid templates, gated prompts, premium models, or remote assets with unclear rights.
13. Implement a useful fallback for the selected medium. If GPU rendering is selected, simulate WebGL unavailable/context failure; if video/pre-rendered frames are selected, test poster/decoder failure; if photography is selected, test broken/slow assets. Confirm all business content and conversion actions still work.
14. Run the existing project checks and browser QA. Fix console errors, layout overflow, inaccessible controls and failed interactions before reporting.
15. Run the Vexolith Playwright conformance check using the **persisted approved direction version**. The MCP server must load the frozen artifact itself, capture desktop/tablet/mobile/reduced-motion evidence, derive rendered tokens/fonts/sections/assets and browser failures, and compare them with the approved contract. Do not submit self-reported expected design tokens or viewport screenshots.
16. Obtain independent manual review evidence for composition, brand alignment, content hierarchy, interaction quality, motion quality, accessibility, performance, visual-medium justification, asset quality and fallback quality. Review the actual scene only when live-3D is selected. The reviewer must not be the implementation agent. Record evidence and limitations; an agent name string alone is not identity verification.
17. After conformance capture, call `vexolith.visual-critic.evaluate` with the approved project ID/version/direction ID and frozen SHA-256 (the MCP server reloads and verifies the persisted approved artifact), an independent reviewer ID, four hash-verified image files (desktop, tablet, mobile and reduced-motion), ten evidence-backed 0–5 craft scores and all visible defects. Accept only `pass` at 85/100 or above, with critical dimensions at 4/5 or above and no critical/high defects. A `repair_required` result requires fixes and recapture.

## 4. Restaurant content and trust rules

If no real business is specified, use a fictional demo identity and mark every sample business fact as demo content. Do not present invented opening hours, address, prices, menu claims, allergen details, reviews, press, awards, reservations, delivery availability, customer counts or testimonials as real.

If a booking or ordering backend is absent, show a truthful demo interaction and explain that no real booking/order is transmitted. Do not imply real availability or accept payment.

## 5. Required browser evidence

Save screenshots and a short scroll recording or equivalent reproducible interaction evidence for:

- Desktop: 1440×900 initial viewport and full page.
- Mobile: 390×844, including navigation, primary action and selected signature-media behavior.
- Tablet: 768px wide.
- Reduced motion: `prefers-reduced-motion: reduce`.
- Keyboard-only navigation and focus visibility.
- Failure/unsupported-browser fallback for the selected medium, including WebGL when GPU rendering is selected.
- Key interaction states: selected-medium initial state → signature moment → final/CTA state; menu open/close; reserve/order action.

Record:
- browser console output;
- failed network requests;
- page build/test results;
- selected visual medium, rationale, asset evidence and fallback;
- when live-3D is selected: renderer/canvas mount, scene load time, model/texture weight, DPR cap, GPU budget, offscreen pause and resource-disposal evidence;

## 6. Pass/fail gates

**Automatic fail** if any of the following is true:
- The selected visual medium is missing, unsupported or has no evidence-backed business purpose.
- A live-3D choice has no meaningful spatial task, rendered scene, measurable budget or tested fallback.
- The scene/media is generic decoration unrelated to the restaurant or blocks menu/order discovery.
- The system skips business research or the Business Visual DNA artifact.
- The Business Visual DNA artifact claims ready/approved while source or asset evidence files are missing, outside the project root, or reached through symlinks.
- The artifact silently maps an unlisted subvertical to a different registered subvertical without evidence and an explicit decision.
- It presents fabricated business facts as real.
- Reduced-motion, mobile/touch, keyboard or selected-medium fallback behavior is broken.
- Premium/unclear-license assets or paid services are required.

**Quality assessment (score each 0–5, total 25):**
1. Business inference and evidence quality.
2. Originality and category-specific visual thesis.
3. Composition, typography, content hierarchy and responsive craft.
4. Signature experience and visual-medium quality: does the chosen medium make the food, craft or guest experience more understandable and memorable?
5. Functional conversion flow, accessibility, performance and browser evidence.

A passing demo needs every automatic gate cleared and at least 20/25. A visually striking page that fails the business flow or accessibility gates does not pass.

## 7. Benchmark run and anti-drift requirements

Every attempt is a separate benchmark run created with `vexolith.benchmark.run.create`.
Never repair or copy the previous attempt's project into a later run. Preserve the exact prompt,
discovery transcript/answer fixture, source captures, direction proposal, owner approval, frozen
contract, OpenCode tool-invocation trace, source project, browser evidence and evaluation.
Append lifecycle and artifact events through `vexolith.benchmark.run.append`; every evidence file
must exist inside that run directory and be recorded with SHA-256. Verify the event chain and
artifacts with `vexolith.benchmark.run.verify` before sealing the run. Keep failed attempts.

The implementation agent is not an independent reviewer. Do not let OpenCode author a replacement
palette, type system, component library, motion language, or scene concept after the owner-approved
direction is frozen. A technical conflict requires a documented revision proposal and renewed
approval—not silent deviation. A conformance pass does not by itself establish originality or
visual quality; use both the independent 25-point business assessment and the ten-dimension visual critic.

## 8. Final report required from OpenCode

Return:
- exact Vexolith commit and Skill/MCP/plugin versions; identify whether the native plugin is the locally generated pre-publication package or the published npm package, and prove the canonical Skill and native plugin were loaded from their installed paths;
- MCP tools that were successfully called, with the initial MCP `tools/list` count and the three-component bootstrap result;
- benchmark ID/run ID, exact prompt hash, fresh project path and final event-chain/evidence verification status;
- creative direction IDs, preview paths/hashes, selected direction ID/version, frozen approval hash and owner approval message reference;
- conformance report path, browser-captured screenshots/hashes, independent reviewer evidence, visual-critic 0–100 score/status/repair plan, all blocked/failing checks and the final 25-point score;
- inferred vertical, original subvertical wording, canonical taxonomy resolution result, business model and selected archetypes;
- Business Visual DNA validation status, readiness gaps, capture dates/viewports, and proof every ready-state evidence path resolves to an existing regular file inside the project root;
- one-paragraph explanation of the visual thesis;
- path to every Business Visual DNA/research/scene artifact;
- selected visual medium and rationale; exact live-3D scene location and proof it rendered only when live-3D was selected;
- desktop/mobile/reduced-motion and selected-medium fallback test results;
- all build, test and browser errors (including fixed issues);
- the 25-point assessment and any remaining blockers.

Do not state “production-ready” merely because the landing page renders. The goal is to determine whether Vexolith can translate a normal business request into a complete, original and verified business-specific experience.
