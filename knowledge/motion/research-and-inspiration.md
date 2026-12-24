# Motion Design Research and Inspiration

**Research date:** 2026-12-24  
**Purpose:** Give coding agents a repeatable, evidence-led way to study motion-rich websites and choose free implementation tools.  
**Primary sources:** Awwwards, Landing Love, MotionSites.ai, Three.js, React Bits and official library repositories.

## Research findings

### Awwwards — interaction mechanics, not just finished pages

Awwwards' Elements and Inspiration galleries are useful for isolating a single motion technique. The inspected WebGL interaction example, *Mammoth Meatball*, labels the element with WebGL, interaction, hover, mouse and animation, and provides desktop/mobile states plus preloader and typography examples. Awwwards also surfaces 3D-scroll and WebGL scene-transition examples.

Use it to answer:
- What exact input triggers the response: hover, pointer move, scroll, click or load?
- Does the animation affect the camera, geometry, material, text, cursor or DOM?
- What is the resting state before interaction and how does the effect settle?
- How does the same effect change on mobile?
- Does the interaction clarify product value or only add spectacle?

Reference URLs:
- https://www.awwwards.com/inspiration/
- https://www.awwwards.com/inspiration/webgl-interaction-mammoth-meatball
- https://www.awwwards.com/inspiration/3d-scroll-mantis
- https://www.awwwards.com/inspiration/webgl-transition-between-scenes-emotion-agency-promo

### Landing Love — full-page motion recordings

Landing Love provides whole-page video recordings, not only first-viewport captures. Its categories include 3D Website, Horizontal Scroll, WebGL, ThreeJS, GSAP, and effect groupings for 3D/WebGL, Scroll Animation, Text Animation, Image Animation, Page Transition, Loading, and Cursor/Hover. This makes it useful for studying how animation sequences connect across an entire page.

Research process:
1. Watch the page from load to footer at normal playback speed.
2. Watch again while noting section boundaries, scroll distance and pause duration.
3. Record when an animation starts, when it reaches its final state and whether it reverses on scroll-up.
4. Identify which layers move independently: DOM, SVG, canvas/WebGL, video, camera, lights or model.
5. Inspect the mobile recording or live mobile site separately.
6. Write a reference card containing observed facts, inferred implementation and unknown details. Never infer a site's exact library from appearance alone.

Reference URLs:
- https://www.landing.love/
- https://www.landing.love/about/

### MotionSites — design patterns and 3D template study

The official MotionSites domain is **motionsites.ai**. Its 3D & Interactive collection describes mouse-reactive scenes, scroll animations and interactive worlds, with examples such as Gym Flythrough, Coffee Spiral, Exploded Sneaker Slider, Abyssal Ink Reveal, and Alpine Tower Ride. Use these as visual choreography prompts, not as evidence that a specific source library was used.

Important domain distinction: the inspected **motionsites.dev** page is a separate prompt/template marketplace with paid membership listings. MotionSites.ai itself explicitly identifies motionsites.ai as its only official domain and disclaims affiliation with other similarly named sites. Do not tell agents that motionsites.dev is the official MotionSites product. Do not depend on paid prompts, templates or assets.

Reference URLs:
- https://www.motionsites.ai/
- https://www.motionsites.ai/templates/3d
- https://motionsites.dev/en (domain check only; not an approved free asset source)

### Three.js and React Three Fiber — implementation references

Use the official Three.js examples as the first implementation reference for low-level WebGL/Three.js behavior. For React products, React Three Fiber provides a declarative React renderer, while Drei supplies reusable helpers. Add post-processing, physics or 3D UI only when a specific scene requirement justifies each extra package.

Reference URLs:
- https://threejs.org/examples/
- https://threejs.org/docs/
- https://r3f.docs.pmnd.rs/
- https://github.com/pmndrs/drei
- https://github.com/pmndrs/react-postprocessing
- https://github.com/pmndrs/react-three-rapier
- https://github.com/pmndrs/uikit

### Motion and timeline tooling

- Motion: open-source MIT library for DOM/React/Vue animation, layout, gestures, spring transitions and scroll-linked effects.
- GSAP: official repository says all plugins are now free for commercial use; it uses the GSAP Standard License, not an MIT/Apache license. Read the current terms before adding it.
- Theatre.js: Core uses Apache-2.0; Studio uses AGPL-3.0 and is a separate authoring tool. Keep Studio out of production bundles.
- React Bits: free components are MIT + Commons Clause. Client-app use is allowed, but do not sell, sublicense or redistribute components as a component library, template/UI kit, or competing product. Vexolith must not republish React Bits code inside its own agent design-system package.
- Lottie player: player code is MIT; each animation asset has its own licensing and attribution conditions.
- Lenis: MIT, but smooth scrolling remains optional. Never use it to hijack wheel, touch, keyboard or anchor navigation.

See `library-registry.json` for install commands, supported frameworks, capability tags, license classes, use restrictions and recommendations. The registry records a verified baseline; the agent must re-check the current upstream license and compatibility before installation.

## Reference capture contract

For every selected reference, create a motion reference record with:
- Source URL, capture date, viewport, browser and evidence path.
- Product vertical, intended audience and page section.
- Trigger and interaction type.
- Initial state, final state and intermediate states.
- Motion property: opacity, transform, clip, text, camera, geometry, material, shader, video or DOM layout.
- Direction, distance, scale, duration, easing, stagger and loop behavior where observable.
- Relationship to scroll progress and whether it reverses on scroll-up.
- Mobile and reduced-motion behavior.
- Accessibility and performance observations.
- **Observed facts**, **inferences**, and **unknowns** kept separate.
- Original implementation concept that adapts the mechanic without copying assets, identity, source code or copy.

Screenshots are not enough for motion verification. Preserve short clips or a full-page recording where legally and technically available, and inspect them manually.

## Agent execution order

1. Inspect product, existing stack, installed packages and brand constraints.
2. Research 2–4 relevant examples across Awwwards/Landing Love/MotionSites.ai; avoid random browsing without a design question.
3. Write reference cards and an original motion direction.
4. Generate the motion system contract and section storyboard.
5. Query the library registry and choose the least complex free-compatible toolchain.
6. For 3D, justify the scene and choose the renderer architecture before writing scene code.
7. Implement one representative interaction, then validate behavior and performance before scaling it across the page.
8. Test desktop, mobile, keyboard, touch, reduced-motion, offscreen, low-power and WebGL-unavailable states.
9. Record package versions, lockfile changes, license identifiers, and separately licensed assets.

Never copy a reference site's source, design identity, text or media. Reconstruct the general interaction principle in an original composition.
