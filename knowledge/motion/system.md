# Vexolith Motion Design System

This document defines the system agents must design before composing motion. The 85-item motion catalogue is the pattern inventory; this file is the choreography, token, architecture and quality standard that turns those patterns into a coherent product motion language.

## 1. Motion is a product behavior system

Every motion sequence must do at least one of the following:
- **Orient:** show where something entered or where it moved.
- **Reveal:** expose information in a hierarchy the user can follow.
- **Connect:** show relationships between sections, states or objects.
- **Explain:** make a process, transformation, data relationship or spatial model easier to understand.
- **Confirm:** acknowledge a user action or system state.
- **Delight:** add restrained brand character after usability and clarity are already satisfied.

If an effect does none of these, omit it.

## 2. Define motion personality before effects

The motion brief must choose 2–3 attributes and one exclusion:
- **Precise:** short, direct, minimal overshoot, restrained easing.
- **Calm:** slower deceleration, low travel distance, long stillness.
- **Confident:** controlled entrances, clear hierarchy, decisive landing.
- **Playful:** spring, bounce, asymmetric timing, only for non-critical states.
- **Cinematic:** large spatial changes and scene choreography, used sparingly.
- **Technical:** measured movement, grid alignment, data-led transitions, no random particles.
- **Organic:** soft damping and continuous morphs with a clear physical metaphor.
- **Editorial:** mask reveals, typography, staged pauses and clear reading rhythm.

Do not combine contradictory traits without documenting how they are assigned to different layers. Choose one signature behavior and 2–4 supporting behaviors rather than applying every effect in the catalogue.

## 3. Motion tokens

Define the same semantic tokens across CSS, JavaScript/React and 3D animation code. The values below are Vexolith defaults; projects may tune them with a written rationale.

| Token | Default | Intent |
|---|---:|---|
| `--motion-duration-instant` | 100ms | Immediate state acknowledgement |
| `--motion-duration-fast` | 160ms | Hover/focus and icon response |
| `--motion-duration-normal` | 280ms | Control and component transitions |
| `--motion-duration-reveal` | 520ms | Section and text reveals |
| `--motion-duration-scene` | 720ms | Major scene or route transition |
| `--motion-ease-standard` | `cubic-bezier(0.2,0,0,1)` | Neutral movement |
| `--motion-ease-enter` | `cubic-bezier(0.16,1,0.3,1)` | Arrival / deceleration |
| `--motion-ease-exit` | `cubic-bezier(0.4,0,1,1)` | Departure / acceleration |
| `--motion-ease-linear` | `linear` | Continuous loops and progress |

Also define:
- Distances: `micro`, `short`, `medium`, `long` with values in CSS pixels.
- Scale ranges: component feedback, display entrance, and camera/scene movement kept separate.
- Stagger intervals: `tight`, `normal`, `relaxed`.
- Spring profiles: `snappy`, `standard`, `gentle` using engine-specific stiffness/damping mappings.
- Loop profile: duration, direction, pause-on-hover/focus, visibility pause and reduced-motion fallback.

Do not use the same timing values for hover, reading reveals, scene transitions and ambient loops. Long ambient cycles must be declared as loops in the motion plan; one-shot interface transitions remain short.

## 4. Choreography model

A motion plan is a timeline with ordered sequences, not a list of unrelated CSS classes. Every sequence specifies:
- Stable ID, purpose and section/component.
- Trigger: load, scroll, hover, focus, click, pointer, time or state.
- Start/end state and properties being animated.
- Duration, easing, delay/stagger and loop behavior.
- Relationship to scroll progress: trigger once, scrub reversibly, or remain pinned.
- Interruption and cancellation behavior.
- Focus and touch equivalent.
- Reduced-motion alternative and static fallback.
- Mobile behavior, including a non-hover equivalent.
- Performance cost and whether the effect may run concurrently with another sequence.

Sequence groups must have an explicit order and concurrency budget. Avoid animating multiple high-cost effects at once. Do not delay primary navigation, checkout, booking, form feedback or access to essential content.

## 5. Page-level motion grammar

A normal marketing page should use a layered motion grammar:

1. **Entry:** one controlled hero entrance; avoid an extended preloader unless the product genuinely needs asset initialization.
2. **Signature:** one distinctive hero or product behavior that demonstrates the product.
3. **Section rhythm:** reveals and transitions vary in scale, direction and stillness; do not make every section fade-up identically.
4. **Scroll storytelling:** tie a scene to native page progress only when it explains a sequence or transformation.
5. **Micro-interactions:** consistent hover/focus/press states for buttons, links, cards and navigation.
6. **Exit/route:** preserve continuity with a small transition, not a full-page curtain for every route.
7. **Ambient:** limit to one meaningful ambient layer and pause it when hidden or when reduced motion is enabled.

A dashboard or enterprise app should prioritize state, focus, loading and feedback over cinematic scroll animation. Its selected signature medium should explain a real system, workflow, data relationship or product model rather than add cinematic noise. Use a live Three.js scene only when the approved medium is live-3d. Motion is not a visual theme applied equally to every product.

## 6. Implementation engine decision

Choose one primary DOM motion engine per page/app and a Three.js renderer for the required business-specific scene:
- **CSS transitions/keyframes:** default for small hover, focus, press and simple state changes.
- **Web Animations API:** imperative browser-native animation with no extra runtime package.
- **Motion:** React/DOM choreography, gestures, layout changes and scroll-linked animation.
- **GSAP:** detailed cross-element timelines, scroll orchestration, SVG morphing or motion paths when its additional control is justified. Its Standard No Charge License permits commercial use on websites, web applications and digital interfaces, but prohibits use in tools that let users create, edit or manage visual animations in a way that competes with Webflow-style animation builders without prior written permission. It is a custom license, not an MIT/Apache substitute. Declare `hasVisualAnimationBuilder` before recommending it.
- **Theatre.js Core:** authored keyframe/timeline choreography for 3D or DOM; Studio remains a separate AGPL development tool.
- **Lottie player:** short, pre-rendered vector animations where vector assets are properly licensed.
- **Lenis:** optional smooth scrolling only when the product has a genuine reason; do not hijack native scroll.
- **Three.js / React Three Fiber / Threlte:** the required business-specific 3D scene; it is not a replacement for ordinary DOM interface transitions.

Do not install Motion, GSAP and another animation engine by habit. Avoid overlapping engines unless the responsibility boundary is explicit (for example: Motion for DOM controls, Three.js for scene rendering, and Theatre Core for the authored camera path).

## 7. Scroll contract

- Preserve native document scroll, wheel, touch and keyboard behavior.
- Use IntersectionObserver for one-time reveal; use scroll-linked timelines only when progress conveys a meaningful state.
- A scrubbed animation must reverse naturally when the user scrolls backward.
- A pinned scene needs an obvious start/end, escape path, mobile alternative and reduced-motion alternative.
- Avoid horizontal-only navigation unless a native horizontal scroller is clearly discoverable and keyboard operable.
- Avoid scroll smoothing as a hidden prerequisite for animation.
- Never hide essential text or controls until an animation completes.

## 8. 3D interaction contract

- The camera, object, lighting and DOM UI must have distinct responsibilities.
- Pointer movement should be subtle and bounded; no large cursor-follow effects on touch.
- Scroll-to-camera synchronization must use the page's actual scroll progress without capturing wheel events.
- Provide accessible DOM text, buttons and state announcements for anything interactive in the scene.
- Do not require a WebGL renderer to understand the page or complete its primary task.
- Add context-loss and WebGL-unavailable fallbacks.
- Use the library registry and 3D architecture guide before selecting packages.

## 9. Reduced motion and input parity

Respect `prefers-reduced-motion` at both CSS and JavaScript/3D layers. Reduced motion must remove spatial movement, parallax, camera dolly, cursor tracking, looping ambient animation and non-essential scrubbing—not just reduce durations to near zero. Show the complete static composition or direct state change. Respect coarse pointers and touch. Provide `:focus-visible`, click/tap state and non-hover content paths.

## 10. Performance and lifecycle

- Animate `transform` and `opacity` for DOM where possible; avoid layout-triggering loops.
- Lazy-load 3D libraries, scenes and models.
- Pause animation loops while the scene is offscreen or document is hidden.
- Keep render resolution and device-pixel ratio bounded; profile on mobile hardware.
- Avoid unnecessary postprocessing, high-poly models, large textures and many transparent layers.
- Dispose geometries, materials, textures, event handlers and animation subscriptions on unmount.
- Track frame time, scene load size, model/texture sizes and long tasks during browser verification.
- Provide static fallback artwork and a usable DOM layout for GPU failure.

## 11. Motion design contract output

Every non-trivial project produces:
- Motion personality and exclusions.
- Semantic timing, distance, scale, stagger and spring tokens.
- Page-level choreography map.
- Component interaction-state map.
- Motion library selection with versions, licenses and why alternatives were rejected.
- A selected visual-medium specification for every visual website/product experience, including business purpose, signature moment, assets, performance budget, fallback and reduced-motion behavior. Only include a live Three.js scene specification when the approved medium is live-3d. Other media require their own asset/rendering and failure contract. Non-visual deliverables must record why the visual-medium gate is not applicable.
- Reduced-motion, touch, keyboard and low-power behavior.
- Performance budget and browser evidence.
- A final `vexolith.motion.validate` report.

The motion catalogue is a menu of techniques, not an instruction to use them all.
