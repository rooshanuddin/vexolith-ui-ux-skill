# OpenCode acceptance task — restaurant website from a plain-language request

**Purpose:** test that the installed Vexolith skill/plugin/MCP can infer a complete visual system from a normal business request. This is a gate for broader adoption, not a production client build.

## 1. Install and confirm the actual published plugin

Run these steps only after the maintainer has published the package:

```bash
opencode plugin add @vexolith/opencode-plugin@alpha
opencode plugin list
opencode plugin check
```

Restart OpenCode. Start a fresh session in a clean demo project and run `/vexolith`. Confirm that the installed package loads `SKILL.md` and the complete generated `knowledge/business-visual-dna/`, `knowledge/motion/` and `knowledge/3d/` trees from the package itself.

The npm plugin and the local MCP server are separate. Configure the local MCP server using the instructions in `distribution/templates/opencode/README.md`. Confirm that the MCP server is ready and that a harmless read-only catalog call returns:
- 20+ business verticals;
- 12+ experience archetypes;
- the motion-library registry;
- the mandatory Three.js policy.

Record the exact plugin version, OpenCode version and MCP server status. Do not silently fall back to a checked-out local skill. This test is about the published artifact.

## 2. Give OpenCode this exact user request

Do not add terms such as Three.js, 3D, WebGL, GSAP, scroll animation, camera, shaders, component library or design system. The point is to test whether Vexolith infers the system itself.

> **Build a restaurant landing page.**

That is the complete user prompt. Vexolith must start from that request and use its installed knowledge, research workflow and MCP tools.

## 3. Expected agent behavior

OpenCode must:

1. Inspect the target repository and identify existing framework, routing, styling, build/test scripts and constraints. Preserve working code and data; do not replace the project architecture without a concrete reason.
2. Infer a plausible restaurant subvertical, business model, target audience, market assumptions and primary visitor conversion. When details are missing, use a clearly labeled fictional demo business and record assumptions; do not invent facts and present them as real.
3. Read the Business Visual DNA vertical matrix and select the best experience archetype. A restaurant category by itself is not a layout or visual direction.
   - Call `vexolith.design.catalog`, then `vexolith.vertical.get` with the inferred vertical and subvertical.
   - Record the resolver result. For `matched`, use canonical values. For `needs-research`, preserve the niche wording and collect evidence; never silently substitute a nearby subvertical. For `custom` or `unresolved`, state the reasoning and keep the category brief-led.
4. Research 2–3 relevant restaurants or food brands for category conventions, information architecture and conversion patterns. Research 2–4 visual references selected for the inferred archetype, including the MotionSites case-study file and relevant Awwwards/Landing Love examples. Use official technical documentation for the actual scene implementation.
5. Produce `business-visual-dna.json` before UI implementation. Save it as a draft, call `vexolith.business-dna.validate`, and do not mark it ready until all evidence artifacts have been written to disk under the active project root. Verified facts must map to reachable official-business source records; competitors must have mapped artifact-backed observations, or a clear `competitorsUnavailableReason` must document why direct competitors cannot be verified. Reachable business, competitor and visual reference records must include capture date and viewport dimensions/device. Also create:
   - `research/competitor-map.md`
   - `research/reference-cards.md`
   - `design/three-scene-storyboard.md`
   - `design/section-choreography.md`
   - `design/asset-manifest.json`
6. Write an original visual thesis for this particular fictional or verified restaurant. Choose one signature moment that makes the food, craft, space or guest experience understandable. Do not copy the MotionSites examples' names, exact compositions, assets, prompts or animation sequences.
7. Implement a real, visible Three.js scene that is directly related to the chosen restaurant concept. Examples of possible direction—not mandatory templates—include a signature dish being assembled, a meaningful ingredient transformation, a spatial dining-room view, or a food/product configuration. Choose based on the research and concept. A generic globe, orb, particle cloud or decorative sphere is a failure.
8. Keep navigation, typography, menu items, dietary/allergen information, price, opening/location data, reservation/order forms and primary calls to action in semantic DOM. The Three.js canvas must support the page, not replace the business interface.
9. Add a coherent motion language and a small set of choreographed interactions. Keep native scrolling. Provide touch and keyboard alternatives and honor `prefers-reduced-motion`.
10. Use original procedural geometry or assets with explicit commercial-use permission. Do not use paid templates, gated prompts, premium models, or remote assets with unclear rights.
11. Implement a useful static poster/scene fallback. Simulate WebGL unavailable/context failure and confirm that all business content and conversion actions still work.
12. Run the existing project checks and browser QA. Fix console errors, layout overflow, inaccessible controls and failed interactions before reporting.

## 4. Restaurant content and trust rules

If no real business is specified, use a fictional demo identity and mark every sample business fact as demo content. Do not present invented opening hours, address, prices, menu claims, allergen details, reviews, press, awards, reservations, delivery availability, customer counts or testimonials as real.

If a booking or ordering backend is absent, show a truthful demo interaction and explain that no real booking/order is transmitted. Do not imply real availability or accept payment.

## 5. Required browser evidence

Save screenshots and a short scroll recording or equivalent reproducible interaction evidence for:

- Desktop: 1440×900 initial viewport and full page.
- Mobile: 390×844, including navigation, primary action and 3D scene behavior.
- Tablet: 768px wide.
- Reduced motion: `prefers-reduced-motion: reduce`.
- Keyboard-only navigation and focus visibility.
- WebGL failure or unsupported browser fallback.
- Key interaction states: scene initial → signature reveal → final/CTA state; menu open/close; reserve/order action.

Record:
- browser console output;
- failed network requests;
- page build/test results;
- Three.js renderer and canvas mount confirmation;
- scene load time, approximate model/texture weight, DPR cap and render-performance observations;
- proof that offscreen rendering pauses and resources are disposed on unmount where applicable.

## 6. Pass/fail gates

**Automatic fail** if any of the following is true:
- No real Three.js scene is mounted in the actual page.
- The 3D scene is generic decoration unrelated to the restaurant.
- The agent only writes a 3D plan but does not implement the scene.
- The scene is the only way to read the menu or use the primary action.
- The system skips business research or the Business Visual DNA artifact.
- The Business Visual DNA artifact claims ready/approved while source or asset evidence files are missing, outside the project root, or reached through symlinks.
- The artifact silently maps an unlisted subvertical to a different registered subvertical without evidence and an explicit decision.
- It presents fabricated business facts as real.
- Reduced-motion, mobile/touch, keyboard or WebGL-fallback behavior is broken.
- Premium/unclear-license assets or paid services are required.

**Quality assessment (score each 0–5, total 25):**
1. Business inference and evidence quality.
2. Originality and category-specific visual thesis.
3. Composition, typography, content hierarchy and responsive craft.
4. Business-specific Three.js scene quality and its relationship to the story.
5. Functional conversion flow, accessibility, performance and browser evidence.

A passing demo needs every automatic gate cleared and at least 20/25. A visually striking page that fails the business flow or accessibility gates does not pass.

## 7. Final report required from OpenCode

Return:
- installed Vexolith package version and proof the package is installed, not locally substituted;
- MCP tools that were successfully called;
- inferred vertical, original subvertical wording, canonical taxonomy resolution result, business model and selected archetypes;
- Business Visual DNA validation status, readiness gaps, capture dates/viewports, and proof every ready-state evidence path resolves to an existing regular file inside the project root;
- one-paragraph explanation of the visual thesis;
- path to every Business Visual DNA/research/scene artifact;
- exact Three.js scene implementation location and proof it rendered;
- desktop/mobile/reduced-motion/WebGL-fallback test results;
- all build, test and browser errors (including fixed issues);
- the 25-point assessment and any remaining blockers.

Do not state “production-ready” merely because the landing page renders. The goal is to determine whether Vexolith can translate a normal business request into a complete, original and verified business-specific experience.
