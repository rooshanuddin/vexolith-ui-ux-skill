# Restaurant website baseline — GLM 5.3

**Disposition:** Failed visual acceptance; baseline evidence incomplete.

This report records what is visible in the two supplied screenshots and what the owner reported.
It does not assign causality to GLM 5.3 or to a particular Vexolith component.

## Evidence retained

- Owner admin screenshot: 1920 × 1816, SHA-256 recorded in evidence/evidence-index.json.
- Public restaurant website screenshot: 707 × 2047, SHA-256 recorded in evidence/evidence-index.json.
- Owner reports that the agent asked restaurant-specific questions before implementation.

The screenshots remain in the original conversation attachments and are not embedded in this
repository snapshot. The original source project, discovery transcript, exact user prompt, agent
session, MCP tool trace and browser report are not available.

## Findings

### Public website

1. The hero composition is not controlled: the central food visual competes with the supporting
   copy and the primary calls to action.
2. The food visual reads as a decorative floating object rather than a convincing signature-dish
   story with deliberate materials, lighting, composition and narrative purpose.
3. The menu cards use illustrative placeholders that do not establish a polished food identity.
4. The content progression is conventional and visually repetitive; section transitions do not
   create a distinctive story.
5. The location/contact area contains unresolved placeholders and a map-coming-soon message.

### Owner admin

1. Menu items are edited through a dense list of form fields in a constrained scrolling region.
2. Settings use a flat, repetitive full-width field layout.
3. The UI explicitly says opening hours remain editable directly in data.json.
4. Orders and bookings appear as message dumps rather than structured records with operational
   status, customer, schedule, details and an obvious next action.

## Positive behavior

The agent asked questions about the restaurant before designing. This is a behavior to preserve.
It is not evidence that the answers became a distinct visual thesis, approved design contract or
verified implementation.

## Missing evidence and limitations

No project source or asset files were supplied, so code-level root-cause analysis is not possible.
No agent transcript or tool trace was supplied, so Skill/MCP/plugin activation cannot be verified.
No controlled repeat exists, so the result cannot be used to rank models or attribute failure to a
model. The exact user prompt and runtime versions are also unknown.

## Next benchmark rule

The next attempt must be a fresh run with a new project folder. It must preserve the same brief and
discovery inputs while recording the exact prompt and all component versions. The implementation
agent must not repair or copy this baseline.
