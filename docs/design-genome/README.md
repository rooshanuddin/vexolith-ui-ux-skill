# Design Genome Engine (experimental)

The Design Genome Engine models design tokens as evolvable genes. It supports token
creation, mutation, and crossover between two token sets.

This module is experimental and remains separate from the new shared core.

## MCP tools

- vexolith.genome.create — create a genome from tokens.
- vexolith.genome.mutate — create a mutated token set.
- vexolith.genome.breed — combine token sets.
- vexolith.genome.fitness — run the current token heuristic.
- vexolith.genome.list — list in-memory genomes.
- vexolith.federation.status — report the current in-memory registry.

The MCP server currently exposes 19 tools: 7 SPATIAL tools, 5 Design Genome tools,
1 legacy federation-status tool, and 17 shared-core project, evidence, design, release and distribution tools.

## Important limits

The existing scoreFitness implementation checks simple signals such as color-pair
contrast, spacing multiples, typography values, and motion durations. It does not inspect
actual rendered color pairings, browser performance, responsive behavior, accessibility
tree output, or visual quality. Its grade must not be presented as a WCAG or performance
certification.

Genome and federation registries are currently in-memory and reset when the MCP server
process exits. The documentation's remote federation example is aspirational until a
persistent and secured shared store is implemented.

Use the engine as an exploration aid, not an automatic design approval system.