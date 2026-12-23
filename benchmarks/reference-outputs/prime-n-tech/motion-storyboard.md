# Prime N Tech — Motion Storyboard

**Status:** Prototype specification only. No animation is marked implemented or performance-tested.

## Scene identity

One modular architectural structure represents a business's connected digital systems. It should use clean geometry, careful lighting, restrained material contrast, and a camera position that supports the text rather than competing with it.

The hero remains understandable when the WebGL scene is disabled.

## Timeline

| Beat | Trigger | Scene motion | DOM/content relationship | Fallback |
|---|---|---|---|---|
| 01 — Establish | Page load | Structure rests in a composed three-quarter view; subtle material light shift only | Headline and CTAs are immediately visible | Static hero artwork |
| 02 — Reveal layers | Scroll progress 0.15–0.35 | Main structure separates into four aligned modules | Labels introduce Websites, Apps, Dashboards, Management Systems | Four static service illustrations |
| 03 — Connect systems | Scroll progress 0.35–0.55 | Modules reconnect through restrained connection paths | Explain how products share data and workflows; do not claim integrations unsupported by the brief | Static architecture diagram |
| 04 — Product translation | Scroll progress 0.55–0.72 | Camera shifts toward one module; geometry resolves into a framed interface composition | Transition into real project screenshots or clearly labelled conceptual UI | Ordinary DOM product preview |
| 05 — Release | Scroll progress 0.72–0.80 | Scene settles and de-emphasizes | Case studies and process content become primary | Static still |

## Motion rules

- Native scroll remains in control; no scroll hijacking.
- One GSAP ScrollTrigger timeline controls scene progress.
- Three.js render loop pauses when offscreen.
- No perpetual high-cost particle system.
- Camera movement uses bounded interpolation and does not rotate the entire world continuously.
- Pointer interaction is optional and never required to discover content.
- Touch users receive the same content without hover dependencies.
- prefers-reduced-motion: reduce displays a stable composition and disables scroll-linked camera choreography.
- If WebGL context creation fails, use the static fallback without blocking text or navigation.
- Do not use sound by default.

## Implementation handoff

The first prototype should test only Beats 01 and 02. Do not build the entire timeline until the hero composition, responsive behavior, reduced-motion mode, and loading budget pass browser review.
