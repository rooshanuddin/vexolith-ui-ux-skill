# Business Visual DNA — the category-aware design intelligence system

**Status:** implementation specification for the Vexolith agent, plugin and MCP surfaces.  
**Principle:** a customer describes a business outcome; Vexolith derives the visual experience, motion language and Three.js scene without requiring the customer to name a technology.

## 1. The two-axis model

Never treat an industry label as a design. Resolve two independent dimensions:

1. **Business vertical and subvertical** — what the organization sells, to whom, through which model, in which market.
2. **Experience archetype** — what the visitor should understand, discover, choose, configure, book, compare, build or feel.

A restaurant can be a chef-led tasting experience, a QSR order funnel, a bakery product story, a delivery-first kitchen, a cafe discovery page or a packaged-food brand. A real-estate business can be brokerage search, a developer's community launch, a luxury villa tour, a cabin booking journey or a commercial property portfolio. Their visual systems must not collapse into one vertical template.

The vertical registry supplies priors, questions and evidence targets. The archetype registry supplies interaction grammar. The brief and research evidence decide the final composition. Never force a preset when the evidence disagrees.

## 2. What the user says versus what Vexolith infers

Input examples:
- "Build a restaurant website."
- "Design our agency site."
- "Make a website for my SaaS."
- "Create a site for our cabins."

Infer, then verify:
- industry, subindustry and business model;
- audience, geography, price/positioning and purchase context;
- offer, differentiator and available proof;
- visitor intent and primary conversion;
- digital journey (browse, compare, configure, reserve, order, inquire, subscribe, visit);
- brand maturity, asset ownership and existing implementation constraints;
- experience archetype and its best evidence-backed visual metaphor;
- a signature visual experience, the medium that best expresses it, its interactions and responsive equivalent.

Ask a question only when an unknown changes the core experience or factual content. Otherwise state assumptions in the brief, use neutral placeholders, and keep fabricated details visibly marked as demo content.

## 3. Category research matrix

Always load `vertical-matrix.json` as the canonical category source. Load `knowledge/verticals/<vertical>.yaml` only when that supplemental profile exists; the YAML directory intentionally contains selected legacy/deep-dive profiles, not one file per matrix category. If no exact profile exists, use the matrix's subverticals, conversion defaults, visitor questions, evidence targets, visual-medium intents, optional Three.js scene intents and avoid list, then verify them through business-specific research. A nearby legacy profile may be consulted only for transferable patterns, never as a substitute category or assumed source of truth. The matrix covers restaurants/food, hospitality/travel, real estate, architecture/interiors, agencies/professional services, SaaS, developer tools, e-commerce/CPG, fashion/luxury, retail, health/wellness, finance/insurance, education, automotive/mobility, entertainment/media, fitness/sports, industrial/logistics, local services, events/venues and nonprofit/community.

For every category research:
- customer decision criteria and common objections;
- primary conversion and its shortest credible path;
- category vocabulary, information conventions and trust evidence;
- competitive sameness and whitespace (what most sites repeat versus what a brand can own);
- physical/digital product, context, materials, movement and scale that could become a meaningful visual metaphor; decide whether spatial depth is truly needed;
- legal, regulatory, safety, privacy and factual constraints;
- mobile-first and local-market behavior.

Do not infer customer proof from competitor websites. Never invent location, prices, hours, availability, certifications, outcomes, reviews, partnerships, awards or inventory.

## 4. Experience archetypes

Select one primary archetype and at most two supporting archetypes from `experience-archetypes.json`:

- **Reveal / transformation:** a material or product changes as the story progresses.
- **Configure / compare:** users select options and see a meaningful state change.
- **Build / bundle:** users assemble a set, plan or package with a clear total.
- **Discover / map:** people explore a set of places, routes, areas or inventory.
- **Tour / spatial walkthrough:** users move through a real or product space.
- **Book / reserve:** availability, location, seating, time or capacity drives action.
- **Process / craft story:** a service, production process or provenance is demonstrated.
- **Portfolio / proof narrative:** work, expertise and results are explored as evidence.
- **Product explainer / system model:** complex software, a workflow or service is made legible.
- **Data / live-state exploration:** users inspect connected, changing or comparative information.
- **Editorial / campaign:** a focused launch or narrative creates attention and moves to one action.
- **Marketplace / catalog:** users filter, compare and choose from a structured inventory.

A category does not dictate one archetype. A subvertical, business model, audience and conversion determine the match.

## 4A. Reference case study baseline

Read `reference-cases/motionsites-food-and-property.md` before using the five MotionSites
specimens as examples. It distinguishes page-described facts, capture-observed composition,
inference and unknown implementation details. Use it to learn the category/archetype split,
not to copy the reference artwork or choreography.

## 5. Evidence-led research loop

Build a small, high-signal research set instead of browsing endlessly:

1. **Business evidence:** official site, menus/catalog/pricing/docs, approved brand materials, actual locations and verified customer proof.
2. **Competitors:** 2–3 direct competitors in the same market or subvertical. Study their information architecture, conversion path, category conventions and gaps.
3. **Visual exemplars:** 2–4 relevant examples from MotionSites.ai, Awwwards, Landing Love and other reputable galleries. Select by interaction mechanic and experience archetype, not merely by category label.
4. **Technical references:** official Three.js / React Three Fiber / Threlte / animation-library docs and examples for the chosen implementation, never guessed source stacks.

For each page:
- Capture initial viewport, full page and a paced scroll recording where permitted and technically accessible.
- Inspect the live page at desktop and mobile; test relevant hover, pointer, drag, click and scroll states.
- If a public video asset is directly available and access is permitted, download only that asset, preserve its source URL and checksum, and segment it at scene changes into short review clips (typically 2–6 seconds). Extract representative frames around state changes (roughly 0.5–1 second sampling for fast scenes; slower sampling for long holds). Create a contact sheet/storyboard and annotate each segment.
- If no video file or timeline is exposed, do not claim frame-by-frame analysis. Use available live interaction, full-page capture and visible states; record the missing evidence. Ask the user for a direct video or upload only when exact timing materially matters.
- Never bypass login, robots restrictions, access controls or paywalls; do not scrape gated prompts or proprietary source.

Each segment record must separate:
- **Observed:** visible state, input, direction, camera/object/text behavior, scene boundaries, scroll relationship and timing only when measurable.
- **Inferred:** plausible renderer or mechanism, clearly labeled as inference.
- **Unknown:** unexposed implementation, asset, shader, camera path, timing, mobile fallback or source code.
- **Adaptation:** original idea to express the same user benefit, not a reconstruction of the reference.

Never state a specific library was used just because an effect looks like that library. Network resource names are hints, not proof.

## 6. The Business Visual DNA output

Before writing UI code, create a versioned `business-visual-dna.json` artifact with:

- `businessContext`: vertical, subvertical, businessModel, market, audience, positioning, offer, primaryConversion, secondaryConversions, verifiedFacts, assumptions and unresolvedQuestions.
- `researchSet`: source URLs, source roles, capture date, viewport, artifact paths, access status and evidence confidence.
- `competitiveMap`: competitor patterns, table stakes, category sameness, gaps and opportunity.
- `experienceModel`: primaryArchetype, supportingArchetypes, visitorJobs, journey and conversion path.
- `visualThesis`: one-sentence concept, emotional register, visual metaphor, signature moment and differentiation.
- `visualLanguage`: typography, type scale, palette roles, composition, grid, surfaces, depth, materials, lighting, image treatment and art direction.
- `contentModel`: sections, visitor question, message, evidence, media requirement and action for every section.
- `assetPlan`: exact asset needs, source/owner, license, local path, optimization and fallback. No invented asset paths.
- `threeDScene`: purpose, framework adapter, renderer, scene graph, geometry/material strategy, camera path, lights, interaction model, asset policy, render budget and fallback.
- `motionScore`: triggers, initial/intermediate/final states, timing/easing/stagger, scroll mapping, interruption and reduced-motion behavior.
- `responsiveContract`: desktop/tablet/mobile scene behavior and touch alternatives.
- `domContract`: all essential content, controls, forms and CTAs outside canvas.
- `qualityBudgets`: startup/loading, GPU/memory, DPR, draw calls, asset weight and main-thread targets selected for the actual project.
- `rightsAndRisk`: software licenses, asset rights, consent, privacy and claims to verify.
- `acceptanceCriteria`: implementation and evidence that must exist before sign-off.

Keep assumptions and verified facts in separate fields. Persist the artifact with the project so the agent can resume without repeating research.

## 7. Evidence-led visual-medium principle

Every new visual project needs an original, business-specific signature experience. Its medium is selected from the visitor task, narrative, verified assets, rights, device constraints and measurable performance budgets. Three.js is a first-class capability, not a universal deliverable. The user does not need to name a technology; Vexolith should infer and justify the medium.

Consider live Three.js only when direct spatial inspection, assembly, configuration or camera motion materially improves understanding or action. Consider pre-rendered 3D when a fixed transformation tells the story without real-time manipulation; video for truthful temporal footage; photography for authentic products, people and places; SVG/canvas for precise diagrams and data; and DOM/CSS for editorial content, menus, forms, pricing and conversion. Examples of potential spatial stories when live-3D is actually justified:
- restaurant / food: ingredient-to-dish transformation, signature dish/product reveal, spatial dining atmosphere, menu item material study or an interactive flavor/meal composition;
- real estate / hospitality: property massing, spatial room/cabin tour, site/map discovery or an honest floor-plan/room configurator;
- agency: a crafted representation of the agency's actual process, portfolio system or capabilities;
- SaaS / developer tool: a model of real product entities, data flow, deployment topology or workflow states;
- fashion / CPG: garment/material/product construction, fit/variant selection, packaging or product assembly;
- education / health / industrial: a subject model, safe process visualization, equipment or spatial data explanation appropriate to the domain.

The scene can be one controlled hero, a scroll-linked story, a section-level explainer or a configurator. Do not turn the entire website into a canvas. Navigation, readable content, menus, forms, prices, inventory, booking, checkout and accessibility controls remain semantic DOM.

Every project must:
- name the signature moment and explain why the selected medium serves the visitor task;
- verify media authenticity, rights, source, responsive variants and failure fallback;
- keep essential content, navigation, labels and conversion controls in semantic DOM;
- provide touch, keyboard and reduced-motion equivalents for meaningful interactions;
- test the selected medium on the target device profile and measure its relevant performance costs.

A live-3D decision additionally requires a verified model or a specific procedural-geometry plan, a meaningful spatial interaction/storyboard, measured GPU/asset budgets, bounded DPR, a tested WebGL-unavailable/context-loss poster, offscreen pause and GPU-resource disposal. If those costs outweigh the user value, choose a lighter medium rather than a token 3D scene.

## 8. Originality, rights and safety

Use inspiration to understand choreography, hierarchy, interaction logic and craft. Never copy page source, paid prompts, private files, text, branded geometry, signature artwork or unlicensed 3D assets. A free listing does not automatically grant rights to every embedded asset; verify the terms for each item. Treat premium references as view-only evidence unless the user independently licenses them.

For sensitive categories, keep the design factual, avoid unsubstantiated outcomes and do not make a visual model that could mislead or cause harm. No fake social proof or fabricated regulatory badges.

## 9. Implementation sequence and hard gates

1. Inspect product, existing repository and brand assets.
2. Classify vertical/subvertical and primary conversion.
3. Research category competitors and experience exemplars.
4. Inspect captures/videos and create evidence cards.
5. Select experience archetype and write Business Visual DNA.
6. Define content, design tokens, assets and responsive behavior.
7. Select the visual medium, signature moment, responsive treatment and motion storyboard; design a Three.js scene only when live-3D is justified.
8. Build the semantic DOM architecture and integrate the selected medium as one coordinated experience.
9. Integrate conversion actions, data and real business facts.
10. Validate functional behavior, visual quality, accessibility, mobile, reduced motion, the selected medium's failure fallback and performance.
11. Record results, screenshots and a paced scroll recording.

A release is blocked if the Business Visual DNA artifact, justified visual-medium decision, DOM/fallback contract, rights evidence, responsive proof or required browser validation is missing. When live-3D is selected, the rendered business-specific scene and its GPU/WebGL evidence are mandatory. Never count a decorative sphere or unrelated particle cloud as business-specific.
