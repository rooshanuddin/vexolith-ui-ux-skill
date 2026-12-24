# Vexolith Motion and Interaction Catalog

This is a decision catalogue, not a checklist to apply wholesale. The machine-readable source is visual-catalog.json.

## Families
| Family | Included patterns | Use when |
|---|---|---|
| Entrance / exit | fade, directional slide, scale/pop, mask/clip, blur, flip, bounce, stagger | Establish hierarchy or reveal a meaningful state |
| Attention / feedback | pulse, shake | Signal live status or validation |
| Ambient / background | float, marquee, gradient flow, particle field, orbit | Add restrained motion or represent actual data |
| Scroll choreography | parallax, scrub, sticky story, horizontal track | Explain connected content or spatial progression |
| Typography | split text, typewriter, scramble, text fill, number counter | Emphasize short display copy or verified values |
| Hover / focus | underline, fill sweep, lift/press, card tilt, spotlight, image zoom, icon shift, glitch | Confirm affordance and provide pointer feedback |
| Page / route | crossfade, shared-element, curtain, iris, cube | Preserve or intentionally change spatial context |
| Loading / progress | skeleton shimmer, determinate/indeterminate progress | Communicate a real wait or measured process |

## Implementation order
Prefer the least complex mechanism that produces the required result:
1. CSS transitions and keyframes for simple state changes.
2. IntersectionObserver for one-time reveal triggers.
3. Web Animations API for imperative timelines without a framework dependency.
4. CSS scroll-driven animations where browser support is verified; otherwise use a tested library or a non-scrubbed fallback.
5. View Transitions API for route/state continuity, with direct-navigation fallback.
6. Framer Motion or React Spring for React orchestration when state complexity warrants it.
7. Three.js / React Three Fiber for actual spatial storytelling, not decoration.

Check installed versions, browser support, license, maintenance and build constraints. Default to free/open-source commercially usable dependencies. Do not add GSAP or another paid/commercially restricted dependency without explicit owner approval.

## Motion tokens
- --motion-duration-instant: 100ms
- --motion-duration-fast: 160ms
- --motion-duration-normal: 280ms
- --motion-duration-reveal: 520ms
- --motion-duration-scene: 720ms
- --motion-ease-standard: cubic-bezier(0.2, 0, 0, 1)
- --motion-ease-enter: cubic-bezier(0.16, 1, 0.3, 1)
- --motion-ease-exit: cubic-bezier(0.4, 0, 1, 1)
- --motion-ease-linear: linear

These are starting points, not universal constants. Long scroll timelines and scene transitions require narrative justification.

## Selection rules
- Every animation has a purpose, trigger, start/end state, duration, easing, interruption behavior and fallback.
- Hover patterns need keyboard-focus and touch equivalents.
- Do not delay navigation, checkout, booking or form feedback.
- Prefer transform and opacity over layout-affecting properties.
- Do not use infinite motion for static content. Pause ambient motion offscreen where practical.
- Preserve native scroll. Avoid scroll hijacking and forced horizontal-only navigation.
- Do not scramble, typewrite or clip essential information.
- Reduced motion must remove non-essential movement, not merely shorten it. Preserve content and state.
- A static fallback is a designed state, not an empty placeholder.
- Limit concurrent motion: one signature sequence plus restrained micro-interactions is usually enough.

Use vexolith.motion.recommend to shortlist patterns by task, trigger, intensity and implementation mechanism. Then create a storyboard and validate it with vexolith.motion.validate. A recommendation is not proof that the effect fits the final composition.
