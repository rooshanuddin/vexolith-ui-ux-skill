# Design Genome Engine

**Unique to vexolith-ui-ux-skill.** No other agent skill treats design as genetics.

Treat design tokens as evolvable "genes" with:
- **Dominance/recessiveness** — some traits override others when combined
- **Mutation rates** — random variations on each generation
- **Crossover / breeding** — combine two design systems into one child
- **Fitness scoring** — scored 0–1 based on WCAG 2.2 AA contrast, spacing consistency, typography scale, and motion sanity

## Why?

Design decisions are usually one-shot: you pick a color palette and stick with it. The Genome Engine lets you *evolve* your design system: mutate a color to see if it improves contrast, breed two palettes to combine their best traits, and score every generation for accessibility.

## The 11 MCP tools

| Tool | Purpose |
|------|---------|
| `vexolith.genome.create` | Create a genome from design tokens |
| `vexolith.genome.mutate` | Mutate a genome (random variations) |
| `vexolith.genome.breed` | Breed two genomes into a child (crossover) |
| `vexolith.genome.fitness` | Score fitness (a11y + performance) |
| `vexolith.genome.list` | List all genomes |
| `vexolith.federation.status` | Cross-harness federation status |

Plus the 7 core SPATIAL tools (strategy, reference, architecture, tokens, scene, audit, role-map).

## Example workflow

```bash
# 1. Create a design genome
vexolith.genome.create \
  --id "my-app-v1" \
  --name "My App Design System" \
  --tokens '{"color.primary": "#54E1C1", "color.bg": "#080B12", "spacing.md": "1rem", "motion.fast": "200ms"}'

# 2. Score its fitness
vexolith.genome.fitness --id "my-app-v1"

# 3. Mutate it (try a new color)
vexolith.genome.mutate --id "my-app-v1"

# 4. Breed two designs together
vexolith.genome.breed \
  --parentA "my-app-v1" \
  --parentB "my-app-v2-mutated" \
  --childName "my-app-v3-cross"

# 5. Score the child
vexolith.genome.fitness --id "my-app-v3-cross"

# 6. See all genomes
vexolith.genome.list

# 7. Check cross-harness federation
vexolith.federation.status
```

## Fitness scoring breakdown

| Signal | What it checks | Target |
|--------|--------------|--------|
| Color contrast | WCAG 2.2 AA ratio between color pairs | ≥ 4.5:1 |
| Spacing consistency | Multiples of 4px | All spacing values |
| Typography scale | Standard scale steps (0.75, 0.875, 1, 1.125, 1.25, 1.5, 2, 3) | All font sizes |
| Motion sanity | Duration between 100ms and 1000ms | All motion values |

Grade: A (≥0.8) · B (≥0.6) · C (≥0.4) · D (<0.4)

## Gene types

| Type | Examples | Mutation behavior |
|------|----------|-------------------|
| color | `color.primary`, `bg.surface` | Hue/lightness shift |
| spacing | `spacing.md`, `gap.lg` | Scale 0.8x–1.2x |
| typography | `font.size.base`, `line.height` | Size ±20% |
| motion | `motion.fast`, `transition.duration` | Duration ±50% |
| border | `border.radius` | Value shift |
| shadow | `shadow.md` | Blur/spread shift |

## Cross-harness federation

When you connect multiple harnesses to the same MCP server (deployed endpoint), genomes are shared across all of them. Create a genome in Claude Code, mutate it in OpenCode, breed it in Cursor — all share the same gene pool.

See `harnesses/federation/README.md` for deployment details.
