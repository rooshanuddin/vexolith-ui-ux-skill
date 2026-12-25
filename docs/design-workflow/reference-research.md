# Reference research findings for Vexolith

Research notes are deliberately evidence-graded. A screenshot or marketing description is not
proof of source implementation. Preserve the original URL, capture date, viewport and artifacts
when a project uses one of these references.

## OpenRouter Universe 2026

**Observed / publicly described:** the campaign frames model usage and token activity as a personal
year-in-review narrative. Public OpenRouter material separately publishes aggregate ecosystem
statistics.

**Unavailable:** the complete personalized Universe experience is gated by sign-in. The full
experience, private user-specific scenes, implementation source and exact animation behavior were
not independently inspectable in the public session.

**Vexolith adaptation:** turn product or business information into a sequence with a thesis, reveal,
progression and meaningful ending. Use one cohesive visual world, not unrelated decorative scenes.
Do not claim to have inspected private/personalized content or infer its source stack.

Sources:
- https://openrouter.ai/
- https://openrouter.ai/data/newsletter/state-of-ai-2026

## 21st.dev — Inspiration, Taste, Canvas and review

**Publicly documented workflow:** users can find real screens/components/videos, save what they like
with a reason, and compare what an agent creates on a canvas. Its agent docs describe connecting
coding agents. The value is the feedback loop, not simply the component inventory.

**Vexolith adaptation:**
- Keep Taste project-scoped: liked/disliked details with rationale.
- Search references for a specific visitor moment or interaction, not only broad page categories.
- Produce multiple materially different visual directions.
- Compare previews and accept comments tied to a specific direction/version.
- Use a separate reviewer to compare implementation against the project preferences and approved
  component system.

Vexolith should implement these as native artifacts and validators. 21st.dev may be an optional
connected source; it must not become a required external dependency for the core workflow.

Sources:
- https://21st.dev/
- https://21st.dev/docs

## MotionSites.ai — inspect the actual build, not only the preview

### Bakery Tour — source-inspected case

The public repository includes its implementation, assets and a detailed original
PROMPT.md. Its prompt specifies typography, color, dimensions, responsive image variants,
multiple camera-transition video clips, interaction states and playback mappings.

**Source-observed implementation:** the public code uses a single HTML page with a WebGL canvas
and a custom shader. It composites prepared imagery and video frames; it uses MP4Box/WebCodecs
related decoding and frame preparation rather than a conventional live Three.js scene graph. The
repository describes the project and its code/assets license in its README.

**What is transferable:** unusually precise creative specifications; explicit initial/intermediate/
final states; separate visual asset, interface and interaction layers; responsive asset variants;
and performance-aware frame preparation.

**What must not be misrepresented:** this reference is not evidence that Three.js was used. Its
source pipeline is not a drop-in component. Any adaptation must be original, license-compatible,
and consistent with the current Vexolith Three.js gate.

Sources:
- https://www.motionsites.ai/design/bakery-tour
- https://github.com/Motionsites-AI/bakery-tour
- https://github.com/Motionsites-AI/bakery-tour/blob/main/PROMPT.md

### Food concepts without source inspection

- Rubelle Strawberry Melt: page description frames a strawberry-to-coulis/shortcake transformation.
- Blendy Smoothie Slider: page description shows a product/variant concept for a smoothie.
- Protein Snap Shop: page description proposes breaking a product and building a bundle.
- Ramen Bar: page description proposes a chef/noodle/bowl journey.

These descriptions are useful for archetype discovery. Do not infer original source code, exact camera path,
timing, model rig, checkout logic, mobile behavior or renderer unless separately inspected.

Sources:
- https://www.motionsites.ai/design/rubelle-strawberry-melt
- https://www.motionsites.ai/design/smoothie-slider
- https://www.motionsites.ai/design/protein-snap-shop
- https://www.motionsites.ai/design/ramen-bar

### Domain distinction

motionsites.dev is a separate marketplace and is not the official MotionSites.ai product.
MotionSites.ai publicly identifies motionsites.ai as its official domain. Do not treat prompts,
templates or assets from similarly named third-party marketplaces as licensed MotionSites material.

Sources:
- https://motionsites.ai/
- https://motionsites.dev/en

## React Bits

React Bits provides an open-source catalogue of animated React/Next.js components with source-oriented
installation and agent-facing support.

**Vexolith adaptation:** treat it as a source-code primitive catalogue, not a brand or creative
direction system. Search only for a component that solves a defined interaction; inspect the exact
source, dependencies, keyboard/touch behavior, reduced motion and license before installation.
Use the project's approved tokens and do not copy a component into Vexolith's own redistributable
library.

**License warning:** free components are distributed under MIT plus Commons Clause restrictions.
Client-app use is permitted, but redistribution as a competing component library/product is
restricted. Recheck the exact current repository license before using a component.

Sources:
- https://reactbits.dev/
- https://github.com/DavidHDev/react-bits

## Awwwards and original studio case studies

### Banzai — Izakaya Experience

Awwwards and the credited agency describe a Japanese izakaya experience that merges restaurant
identity with manga/video-game cultural cues and 3D noodle characters. The agency case page is the
more direct source for the creative thesis.

**Transferable lesson:** make interactions, visual metaphor, typography and imagery express the
specific cuisine and brand. Do not copy the characters or artwork.

**Unknown:** the reviewed agency/Awwwards material does not establish the precise rendering library
or entire frontend source stack.

Sources:
- https://www.awwwards.com/sites/banzai-izakaya-experience
- https://www.armandotesta.it/project/banzai-izaikaia-experience/

### Eatrenalin

The agency and development studio case studies describe a sensory dining concept. The development
studio identifies the historical project stack as TYPO3, Canvas/WebGL, GSAP MotionPath and OGL
for separate visual responsibilities.

**Transferable lesson:** the creative concept, brand identity, physical experience, navigation and
booking path must form one coherent story. This is not simply an example of adding a 3D hero.

**Unknown:** the historical case-study stack is not proof of the current production site's exact
implementation or its latest dependencies.

Sources:
- https://www.distylerie.com/
- https://www.netzbewegung.com/de/projekte/eine-kulinarische-sinnesreise-im-web

## Landing Love

Landing Love's key research advantage is its full-page scroll video archive and shorter clips
organized around page areas and effects. It allows a reviewer to study section progression, pacing
and transitions rather than infer behavior from a hero screenshot.

**Vexolith adaptation:** watch the entire permitted recording, then segment it at meaningful state
changes. Record trigger, initial/intermediate/final state, moving layer, timing confidence, scroll
relationship and mobile/reduced-motion behavior. Preserve the recording and annotate observations.
Do not invent exact durations when the media timeline is unavailable.

Source:
- https://www.landing.love/

## Research synthesis

The strongest references contribute different things:

| Source | Primary contribution | What it does not prove |
|---|---|---|
| OpenRouter Universe | Narrative framing and a cohesive campaign world | Private experience internals or source stack |
| 21st.dev | Taste capture, direction comparison, agent workflow and review | That a component choice itself creates good art direction |
| MotionSites Bakery Tour | Highly detailed prompt, controlled sequence, WebGL/media pipeline | Three.js use or universal suitability of its pipeline |
| React Bits | Reusable implementation primitives | Brand identity, UX strategy or suitability without adaptation |
| Awwwards / Banzai | Specific brand-driven art direction | Exact libraries unless credited source code confirms them |
| Eatrenalin studio case | Creative/technical coordination and WebGL composition | Current live-site stack |
| Landing Love | Full-page motion evidence | Source code or library identity |

Use these references to derive original concepts and technical choices. Vexolith must record what was
observed, inferred, unknown and adapted. It must not turn reference names into mandatory templates.
