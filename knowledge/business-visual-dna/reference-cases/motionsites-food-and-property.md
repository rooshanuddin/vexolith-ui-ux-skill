# Reference case studies: MotionSites food and property experiences

**Reviewed:** 2026-12-24  
**Evidence scope:** public MotionSites design pages, page metadata/descriptions and the rendered hero captures available during review.  
**Important limitation:** the design pages do not expose a directly downloadable project video or anonymous source bundle in the material inspected. The Code links for the sample pages route to MotionSites' access/pricing page. The MotionSites template directory advertises prompt and code access for free designs, but this is not proof that each source project is publicly accessible without account or entitlement. No original source code, paid prompts, private files or frame-accurate video timeline is reproduced here.

## What these examples teach

Do not classify a reference only as “food” or “real estate.” The examples demonstrate that one business category can contain multiple experience architectures and that a visual metaphor should be tied to a visitor task.

## Food and product examples

### Rubelle — Strawberry Melt

- **Source:** https://motionsites.ai/design/rubelle-strawberry-melt
- **Page metadata:** Food & Drink; landing page; tagged strawberry, fruit, food, 3D, dark and red; labeled Free on the page.
- **Page description:** scrolling turns a strawberry into a pour of coulis and shortcake.
- **Hero capture notes:** dark burgundy/red editorial environment, large high-contrast display typography, strawberry as the hero object and a compact navigation/action layer.
- **Evidence status:** the scroll transformation is stated in the page description; the initial hero composition is visible in the capture. Exact states, geometry, material, camera, shaders, scroll trigger thresholds, duration, easing, mobile sequence and renderer are not established by the public page text.
- **Archetype mapping:** reveal/transformation + editorial campaign + process/craft story.
- **Business application:** for a dessert restaurant, patisserie or food brand, make the signature dish or ingredient the visual protagonist. The 3D scene should explain the dish, ingredient or preparation idea; keep dish name, allergen facts, price, menu and reserve/order controls in DOM.
- **Original adaptation:** a brand-specific dish or ingredient transformation. Do not copy the strawberry, brand name, layout, copy or exact choreography.

### Blendy — Smoothie Slider

- **Source:** https://motionsites.ai/design/smoothie-slider
- **Page metadata:** Food & Drink; website; tagged smoothie bottle, berries, bottle, 3D and purple; labeled Free on the page.
- **Page description:** a berry bottle sits in front of oversized “Berry” typography, flying berries decorate a lilac scene, and tabs expose kiwi and banana flavors.
- **Hero capture notes:** single dominant product bottle, outsized flavor typography, floating ingredient accents, high-color environment, distinct product-navigation affordances and an action to shop.
- **Evidence status:** named flavors and visual concept are page-described. The actual component state model, flavor-selection mechanics, transition duration, camera movement, model rig, source renderer and responsive fallback are not verified.
- **Archetype mapping:** configure/compare + product reveal + marketplace/catalog.
- **Business application:** beverage companies, cafes, juice bars or packaged food products can use a product-led 3D hero with true variants. Selection must update real product content/price/availability rather than just change decorative color.
- **Original adaptation:** model the actual product, flavor or ingredient system with licensed assets or original geometry. A restaurant menu is not automatically a flavor slider.

### Protein Snap Shop — Protein Bar E-commerce

- **Source:** https://motionsites.ai/design/protein-snap-shop
- **Page metadata:** E-commerce; landing page; tagged protein bar, strawberries, photo and pink; labeled Free on the page.
- **Page description:** a snapped protein bar bursts in front of oversized flavor typography and users build a box of bars.
- **Hero capture notes:** broken product/bar as a high-energy focal object, crumbs or ingredient accents, bright pink product world and a bundle-oriented primary action.
- **Evidence status:** break/reveal and box-building are described by the page. Detailed cart logic, quantity rules, state persistence, actual 3D model, interaction timing and source implementation are unknown.
- **Archetype mapping:** reveal/transformation + build/bundle + e-commerce/catalog.
- **Business application:** subscription food, bakery boxes, meal plans, gift boxes and multi-SKU products can make configuration the story, with a clear running total and accessible add/remove controls.
- **Original adaptation:** use business-accurate product geometry, a truthful bundle builder and DOM price/quantity state. Do not fake checkout or create inaccessible canvas-only controls.

## Real-estate and hospitality examples

### Fjordlund — Villa Tour

- **Source:** https://motionsites.ai/design/villa-tour
- **Page metadata:** Real Estate; website; tagged mountains, village, lake, photo, light and gray; labeled Premium.
- **Page description:** an aerial view of wooden houses near a misty fjord and mountains; a pin selects a street.
- **Hero capture notes:** aerial settlement as the spatial overview, calm muted atmosphere and an overlaid selection panel with homes/streets/room/price facts in the visual capture.
- **Evidence status:** map/pin-to-street concept is described. Actual map provider, 3D terrain, map data, pin behavior, listing API, camera path and booking integration are not verified.
- **Archetype mapping:** discover/map + marketplace/catalog + configure/compare.
- **Business application:** brokerage, property developers, resort communities and multi-property rental businesses can use a location-led 3D scene where spatial selection changes real listing information.
- **Original adaptation:** use verified geospatial/property data. A stylized procedural terrain can be used if the business has no model or map rights, but pins, distances, property counts and prices must be real or explicitly labeled demo data.

### Deepfrost — Cabin Tour

- **Source:** https://motionsites.ai/design/cabin-tour
- **Page metadata:** Real Estate; website; tagged cabin, house, snow, mountains, photo, blue and white; labeled Premium.
- **Page description:** an isolated illuminated dark cabin on snowy hills near a fjord, with oversized “Deep Frost” typography.
- **Hero capture notes:** atmospheric single-property hero, strong light/dark contrast, landscape depth, restrained navigation and booking CTA in the rendered capture.
- **Evidence status:** page description establishes the cabin setting and visual mood. The page name implies a tour, but the inspected page text alone does not establish a working 3D walkthrough, camera path, user-controlled tour or exact scroll sequence. These remain unknown.
- **Archetype mapping:** editorial campaign + tour/walkthrough + book/reserve.
- **Business application:** holiday rentals, boutique hotels, villas and lodges can lead with one property-specific spatial scene, then connect it to real rooms, amenities, location, dates and booking terms.
- **Original adaptation:** create a verified property model or licensed photo/GLB scene. Never invent room count, location, availability, views or amenities.

## Cross-reference synthesis

| Example | Vertical/subvertical | Primary visitor job | Primary archetype | 3D scene opportunity |
|---|---|---|---|---|
| Rubelle | Dessert / patisserie | Understand the signature dessert | Reveal / transformation | Ingredient-to-dessert transformation |
| Blendy | Smoothie / beverage brand | Explore flavors and product variants | Configure / compare | Bottle and ingredient variants |
| Protein Snap Shop | Packaged nutrition / e-commerce | Build a product box | Build / bundle | Product reveal with configurable bundle |
| Fjordlund | Villa / property collection | Find a street/property | Discover / map | Terrain/site scene with real listing data |
| Deepfrost | Cabin rental / hospitality | Imagine and book a place | Tour / book | Property exterior-to-interior scene |

The examples do not justify a single restaurant template or a single real-estate template. They imply a category research system that first understands the business model and conversion, then selects the experience archetype and business-specific 3D metaphor.

## Video and source-code audit result

| Requested material | Result from public inspection | What Vexolith must do |
|---|---|---|
| Full video timeline | No direct media/video download link was exposed in the inspected page text | Do not claim to have generated clips or exact timestamps; capture a browser scroll recording on a permitted accessible live preview if one is available |
| Original project source | Code action on the inspected design pages routes to MotionSites' access/pricing page | Do not infer the original framework or recreate source; implement an independent stack |
| Published prompt | Copy Prompt is shown, but the prompt text was not exposed in the public page response | Use page description + visual capture as design evidence; do not claim to have copied the prompt |
| Hero images | Preview images and hero captures are visible | Record only visible composition and content hierarchy, not hidden interaction logic |
| Premium references | Fjordlund and Deepfrost are labeled Premium | Treat as view-only inspiration unless the user has separate rights to source prompts/assets |

MotionSites' free-template directory says its free designs are distributed with prompts and full code. The category directory also shows that its own content is grouped across many industries (food, real estate, health, finance, agency, SaaS, cars/industry, travel, stores and more). This reinforces category breadth but does not make the premium page source or its assets free. Always check individual page access and license state.

## References

- https://motionsites.ai/design/rubelle-strawberry-melt
- https://motionsites.ai/design/smoothie-slider
- https://motionsites.ai/design/protein-snap-shop
- https://motionsites.ai/design/villa-tour
- https://motionsites.ai/design/cabin-tour
- https://motionsites.ai/templates/free
- https://motionsites.ai/templates/restaurant
- https://opencode.ai/docs/plugins/
- https://opencode.ai/docs/build/plugins/server

## Confidence labels

- **Page-described:** text directly present in the published design page.
- **Capture-observed:** visible in the rendered hero capture.
- **Inferred:** archetype mapping and possible new adaptation.
- **Unknown:** original code, framework, shader, camera, timeline, asset model, mobile fallback and interaction behavior not exposed by the inspected public material.
