# Prime N Tech — First Vexolith Design Task

**Status:** Initial creative direction generated using the Vexolith alpha workflow. Not yet a browser-tested implementation.

## 1. Brief interpretation

Prime N Tech needs to be perceived as a capable software engineering partner, not a generic freelancer portfolio or a newly launched template agency. The audience ranges from SMEs to larger businesses. The site must quickly explain that the company builds websites, mobile applications, web applications, dashboards, and custom management systems.

Primary conversion: qualified project inquiry.

Primary action: **Discuss a project**.

Secondary action: **Explore our work**.

No customer proof, delivery metrics, awards, team size, or client logos should be fabricated.

## 2. Creative concept — Business systems as digital architecture

The visual metaphor is a precise, modular digital architecture: a central business system composed of connected layers. As the visitor moves through the page, the architecture resolves into the actual capabilities that businesses buy—websites, applications, dashboards, and management systems.

The metaphor is deliberately structural rather than cosmic. Avoid a generic planet, floating sphere, random particle cloud, or decorative wireframe globe. The 3D scene should help visitors understand how separate digital products fit together into a working business system.

## 3. Art direction

### Composition

- Use an editorial 12-column desktop grid.
- Keep the headline and essential proposition in the DOM.
- Give the hero a strong text-led left composition with a spatial visual occupying the right side.
- Use generous margins and a clear hierarchy rather than a dense stack of cards.
- Transition into real product-interface compositions below the hero.

### Brand treatment

- Preserve the horizontal icon + wordmark logo composition.
- Treat #ebeae8 as a confirmed canvas reference, not permission to invent a complete brand palette.
- Before implementation, inspect the actual logo and any current brand assets.
- Propose a restrained ink/neutral palette and one accent only after checking brand consistency and text contrast.
- Fonts remain provisional until the brand assets and licensing constraints are checked.

### Hero copy direction

**Headline:** We build the digital systems that move businesses forward.

**Supporting message:** From customer-facing websites and mobile apps to the dashboards and management systems behind daily operations, we engineer software around the way businesses work.

This copy is a proposed direction, not approved final copy.

### Hero calls to action

- Primary: Discuss a project
- Secondary: Explore our work

Both remain ordinary accessible links/buttons in the DOM, never embedded only inside WebGL.

## 4. Homepage architecture

| Section | Visitor question | Content job | Visual treatment |
|---|---|---|---|
| Hero | What does this company build? | Explain positioning and invite inquiry | Modular architecture scene plus clear copy |
| Capabilities | Can they build what my business needs? | Introduce websites, apps, dashboards, management systems | Architecture separates into product modules |
| Selected work | Can I see the quality? | Prove delivery with real work | Large editorial project compositions |
| Business systems | What changes for my operations? | Explain how manual processes become connected software | Workflow-to-dashboard transformation |
| Delivery process | How will a project be handled? | Explain discovery through deployment | Sequential process timeline |
| Engagement | What is the next step? | Qualify a project inquiry | Focused inquiry form and direct CTA |

Do not create filler sections solely to increase page length. Add case studies only when real project evidence exists.

## 5. WebGL decision

The intended visual concept has a real spatial storytelling role, so a modest Three.js hero is worth prototyping. It is not approved for full implementation until the following are enforced:

- Initial 3D asset budget: 2.5 MB compressed maximum for the first prototype.
- One primary scene and one camera choreography.
- No mandatory high-resolution texture download before the page proposition is visible.
- DOM-first hero; defer WebGL loading until after first paint.
- Static image fallback.
- Reduced-motion mode freezes the scene in a composed still.
- Mobile and low-power fallback must remain visually intentional.
- No scroll hijacking.

These are proposed project budgets, not measured performance results.

## 6. OpenRouter / Awwwards / Landing Love adaptation

### OpenRouter Universe — primary reference

Prior research identified the useful principle as transforming product or usage information into a themed, personal visual narrative. The personalized route was not fully captured in this benchmark, so no claim is made about its complete gated interactions.

**Adaptation:** make the agency's engineering capabilities unfold as one coherent digital architecture, rather than copying OpenRouter's visual identity or personal recap format.

### Awwwards — secondary reference

Use the collection to study composition, typography, WebGL craftsmanship, and original art direction. No individual project is marked freshly inspected by this benchmark until its browser capture artifacts are reviewed.

**Adaptation:** judge the quality of composition and interaction, not award badges or superficial visual effects.

### Landing Love — third reference

Use full-page recordings to study scroll pacing, section transitions, and how the first viewport hands off to the rest of the narrative. Existing research references are not treated as fresh local capture evidence.

**Adaptation:** build a single continuous architecture-to-product story with readable section boundaries and native scrolling.

## 7. Acceptance criteria

- The company proposition is clear in the first viewport.
- The first CTA is obvious and functional.
- Each service is understandable without watching animation.
- No unsupported trust claims appear.
- All sections have distinct content jobs.
- The 3D scene explains the system metaphor and has a static fallback.
- Mobile content and CTAs remain immediately accessible.
- The site is checked at 1440, 1280, 768, 390, and 360 CSS pixels.
- The browser QA report includes console errors, overflow, navigation, accessibility signals, reduced-motion behavior, and measured performance where available.

**Benchmark discipline:** this direction is one run of the Vexolith workflow. It does not yet prove design-quality or token-efficiency superiority. Compare multiple runs against the same free model without Vexolith.
