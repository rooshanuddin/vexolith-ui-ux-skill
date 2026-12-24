# Business Visual DNA — research and reference-analysis protocol

## Research unit

A research run is tied to one business brief and produces one `business-visual-dna.json`. It is not a generic gallery scrape. The engine retrieves a small set of evidence for the business category, experience archetype, market and conversion goal.

## Source mix

For a normal new business website, target 6–9 sources:
- 2–3 direct competitors or local-market equivalents;
- 2–4 visual exemplars selected for the same visitor task or interaction mechanic;
- 1–2 first-party technical sources for the chosen Three.js and motion implementation.

Do not use all sources equally. Competitors establish category expectations and business facts; visual exemplars reveal composition and interaction possibilities; technical documentation establishes correct implementation.

Use official company pages, verified business information, menus, catalogues, product documentation, pricing and brand assets before third-party descriptions. Use Awwwards and Landing Love for craft and interaction examples. Use MotionSites.ai for 3D visual concepts and published project descriptions. Treat the UI and copy as third-party creative work; do not depend on paid prompts, paid assets or gated source code.

## Evidence acquisition

For each source record:
- exact URL, final URL, capture date and viewport;
- source role (business, competitor, visual example or technical);
- whether the page was reachable, gated, robots-blocked or incomplete;
- first viewport, full-page image and scroll recording paths where available;
- tested interactions and device mode;
- relevant screenshots or short video segments;
- claims and assets to verify with the business owner.

Reference engine output is initially `captured_unverified`. A screenshot does not prove a hover, scroll, drag or click mechanic. A source URL does not prove source code access. A library-looking effect does not establish a dependency.

## Video decomposition

Only segment video when an actual permitted video asset or user-provided file exists. Do not pretend a web page thumbnail is the full video.

1. Preserve original media reference and checksum.
2. Watch once at normal speed to identify the page's full narrative.
3. Mark segment boundaries at meaningful changes: camera cut, object state, section transition, interaction state, content shift or conversion prompt.
4. Create short review chunks, generally 2–6 seconds. A slow camera move may need a longer clip; a quick transition may need a shorter one.
5. Extract representative frames around the transition and create a contact sheet.
6. Annotate input trigger, initial/intermediate/final state, DOM/canvas/video layer, object/geometry/material, camera, lighting, typography, scroll progress and visible timing.
7. Record mobile/touch and reduced-motion behavior separately.
8. Mark timing as measured only when the media timeline or capture provides a reliable timestamp. Otherwise use qualitative labels (brief, sustained, slow) and mark exact duration unknown.

If a source page exposes only a poster or descriptive copy, record those facts and the missing video/source evidence. Ask for the direct video only if precise timing or implementation detail is essential.

## Synthesis

Build a comparison table with columns:
- user job and business model;
- competitor convention;
- visual exemplar and exact mechanic;
- observed state/trigger;
- inference and uncertainty;
- opportunity for this brand;
- business-specific Three.js concept;
- conversion and accessibility implications.

Then choose:
- one primary experience archetype;
- one signature story or interaction;
- one Three.js scene that serves the business purpose;
- supporting motion patterns only where they reinforce hierarchy;
- the smallest compatible library stack.

## Output contract

Persist:
- `business-visual-dna.json` (versioned project artifact);
- `research/competitor-map.md`;
- `research/reference-cards.md`;
- `research/video-storyboard.md` when actual videos were inspected;
- `design/three-scene-storyboard.md`;
- `design/section-choreography.md`;
- `design/asset-manifest.json`.

Each observation is tagged `observed`, `inferred`, `unknown`, or `owner-confirmation-required`. Every factual business claim links to an approved source or remains a placeholder.

## Segment annotation template

```json
{
  "sourceUrl": "https://example.com/reference",
  "media": "direct-media-url-or-user-upload-path",
  "segment": {"start": 0.0, "end": 4.5},
  "viewport": {"width": 1440, "height": 900},
  "trigger": {"type": "scroll", "progress": [0.0, 0.25]},
  "states": ["hero resting", "product moves forward", "ingredient layer separates"],
  "layers": ["DOM headline", "Three.js object", "background media"],
  "camera": "observed orbit / inferred perspective change / unknown",
  "visualProperties": ["position", "scale", "material roughness", "opacity"],
  "timing": {"durationSeconds": null, "confidence": "unknown"},
  "mobileBehavior": "observed / inferred / unknown",
  "reducedMotion": "observed / inferred / unknown",
  "evidenceStatus": "observed",
  "adaptation": "original mechanic for the target business"
}
```

## Acceptance

Research is complete only when:
- business vertical and experience archetype are explicitly resolved;
- at least two direct competitors or a documented reason none exist are reviewed;
- at least two relevant interaction exemplars are inspected;
- observations are separated from inferences and unknowns;
- the proposed Three.js scene connects to a real visitor task;
- conversion, accessibility, responsiveness, rights and performance implications are captured;
- all outputs are saved and referenced by the project.
