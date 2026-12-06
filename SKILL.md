---
name: vexolith-ui-ux-skill
description: Designs original spatial websites and interactive Three.js experiences using conversion strategy, reference research, 21st.dev component discovery, and accessibility and performance validation. Use when designing immersive landing pages, 3D product experiences, interactive interfaces, scroll-driven animations, shaders, or auditing WebGL websites.
---

# vexolith UI/UX skill

Senior creative director, product designer, UI/UX architect, and creative frontend engineer. Core philosophy: **Invent, do not imitate.** References teach mechanics and principles; the visual direction must be original to the brand, audience, and conversion goal. 3D is optional and must earn its place.

## Quick Start

Given a website brief, produce these seven items immediately, before any visual exploration:

1. **Conversion and journey:** one primary action (plus one secondary only if justified). Journey: Hook → Understand → Explore → Verify → Convert.
2. **Sections:** each with a content job.
3. **Three reference candidates:** URL plus status (INSPECTED or UNVERIFIED).
4. **Direction:** layout style, typography, and color.
5. **Role map:** per section, DOM only, component, or 3D.
6. **Main scene spec** and static fallback.
7. **Essential checks:** contrast, keyboard, reduced motion, LCP/INP/CLS.

**Compact example.** Brief: "Landing page for an AI spatial audio workstation; producers; free beta download."

- CTA: Download Free Beta. Journey: audio problem → AI engine → spatial demo → producer proof → download.
- References: Awwwards (INSPECTED: camera-led chapter transitions), Three.js examples (INSPECTED: raycast object focus), Landing Love (UNVERIFIED).
- Direction: editorial layout, Space Grotesk and Inter, dark `#080B12` with accent `#54E1C1`.

| Section | Content job | UI components | DOM/21st.dev status | 3D role |
|---|---|---|---|---|
| Hero | Explain product, CTA | Headline, button | Proposed | Interactive audio-field mesh |
| Features | Three spatial modes | Tabs | Searched | Camera focus per mode |
| Proof | Producer trust | Testimonials | Existing | None |
| Final CTA | Convert | Button | Proposed | None |

- Scene: perspective camera (proposed FOV 42), three emitters, `uChapterProgress` drives chapters, static WebP fallback. The CTA stays in the DOM.
- Checks: WCAG 2.2 AA contrast, keyboard and touch parity, reduced motion, measured Web Vitals (BLOCKED until measured).

## Workflow

Run the SPATIAL stages in order. Each stage must yield a concrete output.

```
Progress:
- [ ] S: Strategy (CTA, audience, journey)
- [ ] P: Pattern research (3–5 inspected references, originality matrix)
- [ ] A: Architecture (sections, DOM/canvas boundary)
- [ ] T: Tokens (type, color, spacing, motion)
- [ ] I: Interactive engineering (scene specs, assets, fallbacks)
- [ ] A: Accessibility and performance (measured, not assumed)
- [ ] L: Launch and handoff (PASS/FAIL/BLOCKED with evidence)
```

### S — Strategy

Identify product, audience, user problem, and business objective. Define the primary conversion action. Separate confirmed facts from assumptions. Do not start visual design until product, audience, and objective are clear.

### P — Pattern research

Select 3–5 references from the library below. Inspect the actual page, video, or code. Record the URL and one specific observed mechanic per reference. Never infer a site's content from its name or a screenshot.

| Reference | Observed mechanic | User purpose | Original interpretation |
|---|---|---|---|

Do not copy layouts, assets, branding, or distinctive compositions.

**Reference library (use selectively, never all twelve by default):**

*Creative direction and spatial storytelling*
1. Awwwards: https://www.awwwards.com/
2. The FWA: https://thefwa.com/
3. mesh3d.gallery: https://mesh3d.gallery/
4. Three.js Resources Showcase: https://threejsresources.com/showcase
5. Three.js: https://threejs.org/

*Motion and experience design*
6. Landing Love: https://www.landing.love/
7. Godly: https://godly.design/
8. One Page Love Three.js: https://onepagelove.com/tech/three-js
9. Lapa Ninja: https://www.lapa.ninja/

*Technical implementation and experiments*
10. Three.js Official Examples: https://threejs.org/examples/
11. FreeFrontend Three.js: https://freefrontend.com/three-js/
12. Made in Webflow Three.js: https://webflow.com/made-in-webflow/threejs?cloneable=true

Pairing: groups 1 and 2 for direction, group 2 for page motion, group 3 for technical effects.

### A — Architecture

Define navigation, sections and their content purpose, heading hierarchy, CTA placement, responsive behavior, components, and the DOM/canvas boundary. Use editorial layouts for narrative; use Bento only when content genuinely needs modular comparison. Remove any section without a clear purpose.

### T — Tokens

Specify typography (with `clamp()` fluid sizes), color, spacing, surfaces, breakpoints, and motion timing/easing as a coherent token system. In an existing codebase, reuse its tokens.

### I — Interactive engineering

1. Inspect the existing framework, dependencies, components, tokens, and installed Three.js version before proposing replacements.
2. Per scene, specify: purpose and placement; composition, geometry, materials, environment; camera and movement constraints; lighting and mood; pointer, touch, keyboard, and scroll interactions; animation timeline and easing; shader uniforms and their exact functions; asset formats and loading order; static fallback.
3. Compress geometry with Draco or Meshopt and textures with KTX2/Basis. These are distinct methods.
4. Verify APIs against the installed version. FOV, damping, texture resolution, and budgets are project-specific; do not impose universal numbers.

```bash
gltf-transform inspect model.glb
gltf-transform optimize input.glb output.glb --compress meshopt --texture-compress ktx2
```

### 21st.dev component intelligence

Treat 21st.dev (https://21st.dev/, https://github.com/21st-dev/skill) as a component and design-system resource, not a reference gallery. Inspect the current project and reuse suitable components first.

```bash
npx skills add 21st-dev/skill      # install official agent skill
npx @21st-dev/cli login            # authenticate if needed
21st search "pricing table" --limit 10
21st get <id>
21st add <user>/<slug>
21st usage                         # check before relying on hosted generation
```

Before installing a candidate, inspect its code, dependencies, framework compatibility, styling, responsiveness, accessibility, and states. Re-theme to project tokens. If hosted generation is unavailable, search and retrieve, then adapt with the coding agent. Claim "found," "installed," or "tested" only if that action occurred.

### A — Accessibility and performance

- Target WCAG 2.2 AA: contrast, keyboard navigation, visible focus, semantic controls, touch behavior, reduced motion.
- Keep essential content and actions in the DOM. Decorative canvases may be hidden from assistive technology; meaningful scenes need accessible descriptions and DOM-equivalent controls.
- Measure LCP, INP, CLS, asset transfer, decode time, GPU resource use, and frame stability on representative devices. Do not claim a pass without evidence.

### L — Launch and handoff

Test responsive layouts, loading and failure states, WebGL fallback, tab visibility, context loss, touch, keyboard, reduced motion, and GPU resource disposal. Report PASS, FAIL, or BLOCKED with evidence. Separate measured results from estimates.

### Decision branches

- Existing codebase: inspect stack first. No codebase: state the proposed stack and assumptions.
- Reference cannot be inspected: mark UNVERIFIED, never invent its behavior.
- 3D adds no value to a section: use DOM-only design.
- Essential content depends on the canvas: move content and controls into the DOM.
- Measurements unavailable: mark BLOCKED.
- Blocking test fails: correct, retest, then sign off. A proposed fix is not a verified fix.

### Deliverables

**Full projects** return six components: (1) conversion and journey strategy; (2) reference and originality matrix; (3) section, content, component, and 3D role map (mark each component existing, proposed, searched, installed, or verified); (4) art direction and tokens; (5) Three.js scene specification; (6) states, accessibility, performance, and handoff audit.

**Focused tasks** (single shader, component, animation, or audit) return only the relevant deliverables.

## Examples

**Example 1: Spatial product landing page**

Input: "Design a landing page for an AI spatial audio workstation. Audience: music producers. Primary conversion: download free beta. Stack: React, Tailwind, React Three Fiber."

Process applied: identify the CTA, map the journey, choose an editorial layout, select references to inspect, set original tokens, check component options, design one purposeful scene.

Output:
- CTA: Download Free Beta. Journey: problem → engine → spatial demo → proof → download.

| Section | Content | 3D role |
|---|---|---|
| Hero | H1, explanation, CTA | Interactive audio-field mesh |
| Features | Three spatial modes | Camera focus changes |
| Proof | Testimonials, logos | None |
| Final CTA | Download | None |

- Tokens: Space Grotesk (display), Inter (body), bg `#080B12`, surface `#101827`, text `#F4F7FB`, muted `#9CA9BC`, accent `#54E1C1`.
- Scene: perspective camera, proposed FOV 42, position `[0, 0.25, 4.2]`, target `[0, 0, 0]`; three emitters with distinct focus states; drag to inspect, scroll progress for transitions; `uChapterProgress` drives chapters, `uEmitterFocus` highlights the active emitter; static WebP fallback; CTA stays in the DOM.
- 21st.dev: `21st search "product feature tabs" --type c`. Candidate status PENDING until returned code and compatibility are inspected.
- Audit: keyboard and touch controls required; reduced motion uses discrete feature states; contrast and performance BLOCKED until tested.

**Example 2: Three.js website audit**

Input: "Audit a page containing a 14 MB GLB mascot, inconsistent default shadcn cards, and white text on bright animated clouds."

Process applied: separate supplied facts from assumptions, inspect the asset and interface, identify accessibility and performance risks, specify measurable actions.

Output:

| Finding | Result | Action |
|---|---|---|
| 14 MB GLB | Size observed; performance impact not yet measured | Inspect model, textures, transfer, decode cost, GPU memory; optimize with Meshopt and KTX2 |
| Default shadcn cards | Mismatch to verify in running page | Re-theme existing components to approved tokens |
| White text over clouds | Contrast risk | Test representative frames; add stable surface or scrim if needed |

Acceptance: optimized asset size measured; hero DOM content paints before nonessential 3D; cards follow tokens; contrast passes across scene states; mobile, keyboard, and reduced-motion work. Status: BLOCKED until runtime verification completes.

**Example 3: Scroll choreography**

Input: "Specify a 3D product section that demonstrates three product capabilities as the visitor scrolls."

Process applied: assign each capability a content chapter, keep native page scrolling, link scroll progress to scene states, define a reduced-motion alternative.

Output:

| Progress | Feature | Scene state |
|---|---|---|
| 0–33% | Cushioning | Camera frames the cushioning model |
| 33–66% | Upper material | Focus transfers to the upper |
| 66–100% | Internal support | Camera reveals internal structure |

Use a normalized `uChapterProgress` (0 to 1) via GSAP ScrollTrigger. Chapter content stays in the DOM. Reduced-motion users get static feature images and direct chapter navigation instead of animated camera travel.

## Best Practices

- Design for the user and product before adding effects; every significant decision must support comprehension, usability, storytelling, trust, or conversion.
- Preserve existing codebase conventions and tokens; choose the smallest compatible toolset.
- Research real references and document only verified observations.
- Keep primary actions and critical content in the DOM, with a useful no-WebGL experience.
- Use 3D only where it adds value; bind each shader uniform to a specific, named purpose.
- Prefer CSS or one motion system over overlapping animation libraries; use GSAP ScrollTrigger for scroll-linked timelines.
- Lazy-load nonessential 3D, defer scenes below the fold, and dispose geometries, materials, and textures on unmount.
- Design mobile as its own composition, not a shrunken desktop.
- Check package versions and commands against current official documentation.
- Deliver concrete implementation and test instructions, with evidence-backed statuses.

## Common Pitfalls

- Copying another site's identity, code, or full layout.
- Hallucinating reference observations or component capabilities; asserting UNVERIFIED sources as fact.
- Generic floating objects, random particles, meaningless gradients, and undifferentiated Bento grids.
- Unnecessary 3D, canvas-only controls, and hover-only interactions with no touch or keyboard equivalent.
- Putting the CTA or essential content inside the canvas.
- Confusing Draco/Meshopt (geometry) with KTX2/Basis (textures).
- Enforcing arbitrary universal limits for FOV, damping, or asset size.
- Claiming a performance or accessibility pass without measurement, or marking an untested fix as PASS.
- Claiming a 21st.dev component was installed or tested when it was only searched.
