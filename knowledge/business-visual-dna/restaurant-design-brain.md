# Restaurant Design Brain — Vexolith domain playbook

**Purpose:** give a small implementation model explicit restaurant-domain judgment. This is a decision system, not a restaurant template. Read it whenever the business is a restaurant, burger shop, cafe, bakery, bar, food truck, takeaway or delivery kitchen.

## 1. Decide what kind of restaurant this actually is

Do not stop at the label "restaurant". Use the owner discovery and verified business facts to classify the business model, price position, service model, audience and main conversion.

| Business evidence | Working subvertical | Primary visitor job | Likely experience grammar |
|---|---|---|---|
| Burgers, fried chicken, pizza, counter service, fast casual | Quick service / QSR | Choose food and order quickly | Product reveal + menu/catalog + bundle builder |
| Broad menu, family/neighborhood dining, table service | Casual dining | Understand atmosphere, menu and visit options | Editorial story + menu/catalog + reserve |
| Tasting menu, chef-led experience, premium service | Chef-led restaurant / fine dining | Trust the craft and reserve | Editorial campaign + process/craft + reserve |
| Takeaway/delivery is the core business | Delivery-first kitchen | Find an item, customize and place an order | Menu/catalog + bundle builder |
| Coffee, tea, light food, stay/work atmosphere | Cafe | Understand the space, offer and daily menu | Atmosphere/editorial + menu |
| Bread, pastry, cake, dessert | Bakery / patisserie | See the product and choose an item/box | Product reveal + craft story + catalog |

If the evidence does not support an exact registry subvertical, preserve the owner's wording, mark the taxonomy as needs-research/custom and explain the decision. Never silently map a burger shop to fine dining or a generic "casual dining" profile just to satisfy a registry.

## 2. Lock the visitor journey before visual styling

Choose exactly one primary conversion and make it the clearest action in the first viewport:
- **Order:** use "Order now" and route to a real order/cart flow or clearly labeled demo. Do not lead with "Book a table" when the business is takeaway-only.
- **Reserve:** show "Book a table" and the real reservation path. Do not fake live availability.
- **Visit:** make address, hours, directions and phone easy to find. Do not imply reservations or delivery if unavailable.
- **Buy:** for packaged food, show product variants, price, delivery and checkout path.

Secondary actions must be visually quieter. A guest should not have to infer whether the restaurant wants an order, reservation, call or visit.

## 3. Build a distinct visual thesis, not a preset palette

The direction must connect three things: the actual food, the restaurant's positioning and the guest's decision. State a one-sentence thesis in this format:

> "Make [signature offer/experience] feel [emotional quality] through [visual metaphor/material/light/composition], so [target guest] can [primary action] with confidence."

Examples are decision prompts, not designs to copy:
- A burger-led QSR can use oversized condensed type, confident blocks, close-cropped food photography, warm paper/ink or high-energy brand colors, bold price/action hierarchy and a fast order path.
- A chef-led restaurant can use restrained editorial typography, generous negative space, ingredient provenance only when verified, cinematic dish photography and a reservation-led narrative.
- A neighborhood family restaurant can use warm hospitality photography, readable menus, clear value cues, friendly copy and location-first information.
- A patisserie can use precise product still-life, delicate material/texture, craft sequences and a box-selection flow.

Do not default every restaurant to beige backgrounds, serif headlines, rounded cream cards and green buttons. Do not default every burger shop to black/red/yellow. Palette, type and surfaces must be justified by the business identity and market evidence.

## 4. Hero composition rules

The first viewport is one composed scene, not a pile of centered elements. It must contain:
1. Restaurant identity and a concise, specific food/experience promise.
2. One primary conversion and at most one secondary action.
3. One dominant, believable visual focal point (real approved photography, licensed imagery or an original high-craft scene).
4. A supporting line that adds useful detail rather than repeating the headline.
5. Enough contrast and negative space that text and controls remain readable.

Composition decisions:
- Choose the hero structure based on the visual thesis: asymmetrical editorial split, full-bleed image with controlled text panel, product-led centered composition, or spatial atmosphere scene. Do not reuse one layout automatically.
- Give the food visual its own intentional area. Never place a busy 3D object behind the headline, copy or buttons.
- The image focal point must be clear at desktop and mobile crops. Specify crop/subject position; do not stretch the same desktop scene into a narrow phone.
- Use one visual anchor. Secondary garnish, ingredient particles, decorative icons and badges must not compete with the food, headline or CTA.
- If the model cannot produce a credible food image/scene, use a strong, restrained photographic composition from rights-cleared assets rather than a low-quality pseudo-3D burger.

## 5. Food imagery and signature visual

Food is judged by appetite, material, texture, freshness and context. A plate-shaped primitive or stack of colored ellipses is not an acceptable substitute for a dish.

For every key image/scene, define:
- Exact dish/product and the visible ingredients that are confirmed.
- Camera angle and crop (macro detail, three-quarter hero, overhead spread, room/environment).
- Lighting (direction, softness, contrast, warmth) and background/material.
- Texture cues: crust, glaze, steam, crumb, sauce, char, condensation or cut surface—only where appropriate.
- Composition and focal hierarchy; leave deliberate text-safe space.
- Source, rights, dimensions, responsive crop and fallback.

Use a coherent image treatment across the page. Three unrelated placeholder illustrations do not form a brand system. Do not claim a generated image depicts the restaurant's actual food unless the owner confirms it.

### Three.js decision

The Vexolith scene requirement is not permission to make the hero worse. Choose a scene only if it contributes a real story:
- Signature burger: a restrained ingredient/assembly reveal, with the actual menu item and price in DOM.
- Chef-led dining: a short preparation/material sequence tied to a verified signature dish.
- Cafe: a spatial view of the counter/space only if it helps the visitor understand the experience.
- Bakery: dough-to-bake or pastry-layer reveal, with the product catalog remaining in DOM.

Use one focal object, controlled camera, believable materials and lighting, bounded motion and a static poster fallback. Keep the scene out of the headline/CTA text-safe area. Do not use generic orbs, random particles, floating ingredient confetti or cartoon geometry. If a scene cannot be made credible within the asset, performance or model constraints, raise a design blocker and propose a static art-directed alternative for approval; never ship an obviously low-quality scene just to tick a box.

## 6. Menu UX is a core product surface

The menu is not a decorative card gallery. It is the guest's decision interface.

Required behavior:
- Use real categories and menu data. Keep item name, concise description and price together.
- Make category navigation obvious; on mobile, use a touch-friendly horizontal category scroller or compact accessible selector.
- Keep prices aligned and visually scannable. Do not bury them in body copy.
- Use images selectively for signature/high-consideration dishes; avoid a grid of identical placeholder images.
- Support long names, missing images, unavailable items, modifiers and dietary/allergen labels only when their facts are verified.
- Make "add", quantity, customization and cart states explicit when ordering is in scope. If there is no backend, label the experience as a demo and do not imply a real order was sent.
- Preserve keyboard access, visible focus, readable type and touch targets.

Menu composition can vary: editorial list for fine dining, compact categorized rows for QSR, visual product tiles for bakery, or a hybrid. Choose from service model and menu size, not personal preference.

## 7. Page narrative and section variety

Every section needs a visitor question and a distinct composition job. A useful restaurant sequence may include:
- Hero: what is served and the primary action.
- Signature offer: why this food is distinctive.
- Menu: what can I order and at what price?
- Craft/story: why trust or care about the experience?
- Atmosphere/gallery: what is the space or food experience like?
- Visit/order/reserve: where, when and how?
- Footer: repeat essential contact and navigation.

This is not a mandatory fixed order. Remove irrelevant sections; add catering, events, group dining, delivery zones or dietary guidance only when the business actually offers them.

Do not render every section as three rounded cards. Vary composition intentionally: full-width image, split editorial section, typographic interlude, menu rows, asymmetric gallery, map/location panel, process timeline or one focused feature. Establish a rhythm of dense and quiet sections. Transitions should connect the story, not animate every block.

## 8. Location and trust are launch blockers

Before release, verify or explicitly mark demo:
- Restaurant name, address, phone, opening hours and service model.
- Menu items, prices, availability and dietary/allergen claims.
- Order, reservation, directions and social destinations.
- Image rights and any testimonial/review attribution.

A placeholder such as "[Street address placeholder]", "map coming soon", a zeroed phone number or unresolved CTA is not a finished client website. For a fictional benchmark, label the business as a fictional demo and make every demo fact consistent; do not mix polished marketing copy with hidden operational placeholders.

## 9. Owner admin is a separate application

If the scope includes an owner dashboard, do not style it like a long settings form:
- Orders/bookings should be structured records with customer, date/time, items/party size, status and next action.
- Use status filters and a detail panel; show the next operational action clearly.
- Menu editing should use a table/list with a deliberate edit surface, grouped fields, validation and save feedback.
- Hours, location and contact settings should be editable in the UI when in scope; do not tell owners to edit JSON files.
- Provide useful empty/loading/error states, responsive behavior and accessible controls.

## 10. Restaurant visual acceptance — fail fast

Fail the restaurant visual review if any of these occur:
- The food visual overlaps or competes with the headline, supporting copy or primary action.
- Food is represented by flat primitive stacks, generic clip-art or obviously low-fidelity placeholders.
- The hero has no clear focal point or no clear order/reserve/visit action.
- The page repeats the same card grid and fade-up treatment section after section.
- Menu item, description and price are hard to associate or difficult to scan on mobile.
- A primary action routes nowhere, is mislabeled, or claims a real transaction that does not occur.
- Address, hours, phone, menu or booking/order availability are unresolved or fabricated.
- The owner admin uses dense horizontal form rows, raw message dumps or requires direct JSON editing for normal operations.
- The Three.js scene obscures content, blocks conversion or exists only as a decorative compliance checkbox.

A passing result must show a clear visual thesis, a deliberately composed hero, credible food imagery, varied section rhythm, usable menu and a truthful primary conversion. Passing the technical conformance tool alone does not establish these qualities.

## 11. Small-model execution order

Use this short sequence; do not dump every knowledge file into context:
1. Read this playbook and the canonical food-beverage profile.
2. Finish discovery and classify the actual business model/subvertical.
3. Choose the primary conversion and one primary + at most two supporting archetypes.
4. Write the visual thesis and hero/menu/location composition before component code.
5. Create an asset manifest and settle the food visual source/rights.
6. Present materially distinct directions; wait for owner approval.
7. Implement the approved direction in small vertical slices: hero, menu, conversion/location, supporting story, then admin if scoped.
8. Capture desktop/mobile screenshots and inspect them. Fix the largest visual defect first.
9. Run the restaurant-specific visual acceptance list plus the general Vexolith conformance and independent review.

Do not start by generating a generic navbar, hero, three cards and footer. Do not generate the whole page from one undifferentiated code pass.
