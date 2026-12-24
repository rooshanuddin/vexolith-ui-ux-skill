# Vexolith Color Intelligence

Color selection is a design decision, not a random theme generator and not a vertical stereotype.

## Required inputs
- Product and primary user task.
- Audience and usage context.
- Desired brand personality and emotional direction.
- Content and imagery: product photography, charts, maps, code, dashboards, menus, or long-form reading.
- Existing brand constraints: approved logo colors, legacy tokens, campaign colors and contrast requirements.
- Display context: light, dark, or both; ambient lighting; dense data versus marketing content.

Ask only for missing information that would materially change the recommendation. If a brand exists, preserve it and derive supporting roles rather than replacing it.

## Selection sequence
1. Infer the product vertical and actual primary action from the brief.
2. Select two or three candidate directions from visual-catalog.json using product, audience, mood and display scheme.
3. Explain why each direction fits and its trade-offs.
4. Assign semantic roles: canvas, surface, elevated surface, primary text, muted text, primary action, secondary action, accent, border, success, warning and danger.
5. Define foreground-on-action colors separately. Never assume white text is readable on every brand primary.
6. Check actual text, icon, border, focus, disabled, hover, selected and chart states. The MCP palette tool reports baseline pairs, not a full WCAG audit.
7. Test real content and imagery. A mathematically valid palette can still produce poor hierarchy or muddy photography.
8. Persist the selected palette, rationale, rejected alternatives and evidence in the project's design decision record.

## Principles
- Use neutrals to establish hierarchy; use saturated colors to communicate action or category.
- Assign color by semantic role, not arbitrary hex literals.
- One dominant action color is usually clearer than competing accents.
- Status colors must remain distinguishable from brand accents.
- Charts need a data palette with distinguishable series, not copies of the primary accent.
- Light and dark themes are separate token sets; do not mechanically invert every color.
- Approved brand colors are constraints, not suggestions.
- Do not use color alone to communicate status; pair it with text, shape or iconography.

## Output contract
Include palette ID, rationale, semantic roles, CSS custom properties, foreground on filled controls, contrast checks, light/dark strategy, state variants, brand constraints and rejected alternatives.

Use vexolith.design.palette.recommend to shortlist directions. Then adapt semantic roles and run vexolith.design.tokens.validate and vexolith.design.contrast on actual interface pairs. Never claim WCAG conformance from palette selection alone.
