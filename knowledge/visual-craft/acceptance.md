# Vexolith Visual Craft Standard

This standard is mandatory for marketing sites, portfolios, product showcases, and any page
whose visual quality is part of the product promise. It is not a request to add decoration.
It defines the minimum craft required before a page can be called designed.

## 1. Art direction must be specific

Before implementation, record:
- One original visual concept and the reason it fits the product and audience.
- A reference matrix separating observed mechanics, inferred patterns, and subjective direction.
- A visual hierarchy for the first viewport and every major section.
- Typography roles, scale, line length, grid, spacing, surface language, color roles, and icon style.
- The signature graphic or interaction that makes the page recognizably belong to this product.
- A list of deliberate exclusions to prevent generic AI-template output.

Do not use a generic dark SaaS dashboard, gradient blob, floating orb, random particle field,
or repeated card grid as a substitute for art direction. A familiar pattern is acceptable only
when the composition and content make it specific to the product.

## 2. First viewport acceptance

The first viewport must communicate, without scrolling:
- What the product is.
- Who it is for.
- The concrete outcome it enables.
- The primary action and a useful secondary action.
- One original visual demonstration of the product or its core mechanism.

The hero needs deliberate composition, not merely a heading followed by a decorative rectangle.
Check alignment, type scale, line breaks, focal point, negative space, contrast, responsive
balance, and the relationship between copy and visual.

## 3. Asset integrity

Maintain an asset manifest for every non-trivial page:
- Exact repository path or verified external URL.
- Asset purpose and owning section.
- Dimensions/aspect ratio and format.
- License/source when applicable.
- Fallback behavior.

Before completion, verify every local path exists and every image loads in a real browser.
Never reference a guessed filename, nonexistent image, broken URL, placeholder logo, or emoji
as a brand mark. Prefer original inline SVG, CSS geometry, locally generated illustrations,
or properly licensed assets. Logos must have a deliberate mark, wordmark, spacing, and responsive
lockup; do not casually substitute text for the identity.

## 4. Interaction and motion are designed, not sprinkled on

For each interaction, state the user purpose and expected feedback. For motion, provide:
- A storyboard with trigger, initial state, final state, duration, easing, and sequencing.
- A clear relationship between the movement and the content being explained.
- Scroll choreography that preserves native scroll and does not trap the visitor.
- Keyboard and touch equivalents for hover or pointer behavior.
- Reduced-motion behavior and a static state that remains composed.
- A loading and failure fallback for canvas/WebGL.

A showcase landing page should demonstrate at least:
- One hero-level visual response or scene progression.
- One meaningful section reveal or transition system.
- One interactive product/architecture explanation.
- Small, consistent hover/focus feedback for controls.

Do not animate every element. Use hierarchy, pauses, and stillness. Motion should reveal,
connect, orient, explain, guide, or confirm—not merely keep the screen moving.

## 5. Responsive composition

Design at 1440, 1280, 768, 390, and 360 CSS pixels. Do not treat mobile as a compressed desktop:
re-compose the hero, diagram, navigation, typography, and content order. No horizontal overflow,
clipped essential labels, hover-only interactions, or tiny controls.

## 6. Technical and performance discipline

- Keep essential content and actions in semantic HTML.
- Use SVG for crisp diagrams, icons, and vector identity where appropriate.
- Select the visual medium from the actual visitor task and signature moment: live Three.js,
  pre-rendered 3D, shader, video, photography, SVG/canvas, or DOM/CSS. Three.js is not universal.
  A live scene needs meaningful spatial/interaction value, a measurable GPU budget and a tested
  fallback. Other media still require verified assets, responsive variants, reduced-motion behavior
  and a meaningful failure fallback.
- Lazy-load expensive scenes and pause offscreen render loops.
- Avoid mandatory third-party CDNs for core visuals or interactions.
- Respect reduced motion, keyboard input, touch, and low-power devices.
- Verify font and image loading, console errors, failed requests, layout shifts, and overflow.
- Keep dependencies free for the intended use and document exact versions and license class. Prefer MIT/Apache; explicitly review custom terms such as the GSAP Standard No Charge License (including its visual-animation-builder prohibition) and restrictions such as React Bits Commons Clause. Do not package restricted component source as a competing library.
- License every model, texture, HDRI, font, Lottie file and 3D asset separately from its renderer/player.
- No paid API, premium asset pack, paid component library, or required subscription.

## 7. Browser proof, not source-code optimism

A page is not visually accepted because the HTML parses, the build passes, or a smoke test finds
the expected headings. Use a real browser to:
1. Capture the first viewport at desktop and mobile.
2. Capture the full page and scroll through it at a human viewing pace.
3. Exercise every navigation item, tab, accordion, CTA, and interactive visual.
4. Inspect the page with reduced motion enabled.
5. Check every asset, font, console error, failed request, overflow, and focus state.
6. Review screenshots and recordings manually; record visual defects separately from runtime defects.
7. Fix the highest-impact defect and repeat the capture.

A browser test that only asserts selectors and viewport width is a functional smoke test, not
a visual QA report. Preserve screenshot artifacts for review.

## 8. Vexolith self-demonstration rule

Vexolith's own product landing page is a flagship acceptance test for the skill, shared core,
MCP tools, and provider packaging. It must not be held to a lower standard than a client project.

The Vexolith page must:
- Have a custom SVG identity and coherent brand system.
- Present a strong developer-product hero with a working installation path.
- Explain the skill, shared core, browser evidence engine, MCP surface, plugin ecosystem,
  release gates, and marketplace lifecycle through original diagrams and real product details.
- Use purposeful motion and interactive architecture/product demonstrations.
- Make the local-first/security boundary and alpha/production status clear.
- Use no fake provider endorsements, customer logos, metrics, awards, or published badges.
- Provide real links to the repository, documentation, package files, and verified submission routes.
- Pass the full browser proof workflow at desktop, tablet, mobile, and reduced-motion settings.

If the product's own landing page looks generic, static, broken, or materially less polished than
the capability it promises to create, the skill has failed its flagship acceptance test. Do not
publish or market Vexolith as a premium design-engineering system until this is corrected.
