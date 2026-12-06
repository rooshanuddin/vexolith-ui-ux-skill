/**
 * vexolith-ui-ux-skill — Design Genome Engine
 *
 * Treats design tokens as evolvable "genes" with:
 *   - Dominance/recessiveness (some traits override others)
 *   - Mutation rates (random variations)
 *   - Crossover / breeding (combine two design systems into one)
 *   - Fitness scoring (based on a11y + performance metrics)
 *
 * This is unique to vexolith: no other agent skill treats design as genetics.
 */

'use strict';

const crypto = require('crypto');

// ---------------------------------------------------------------------------
// Gene types
// ---------------------------------------------------------------------------

/**
 * A single design gene.
 * @typedef {Object} Gene
 * @property {string} id - Gene identifier (e.g. 'color.primary')
 * @property {string} type - Gene type: 'color' | 'spacing' | 'typography' | 'motion' | 'border' | 'shadow'
 * @property {any} value - Current expressed value
 * @property {any} dominant - Dominant allele (expressed when present)
 * @property {any} recessive - Recessive allele (hidden unless homozygous)
 * @property {number} dominance - 0..1 probability this gene expresses over a conflicting gene
 * @property {number} mutationRate - 0..1 probability of mutation per generation
 * @property {number} fitness - 0..1 fitness score (set by evaluator)
 * @property {string[]} sources - Where this gene came from (parent design systems)
 * @property {number} generation - Generation number
 */

// ---------------------------------------------------------------------------
// Genome (a complete design system)
// ---------------------------------------------------------------------------

/**
 * A genome = a complete design system with all its genes.
 * @typedef {Object} Genome
 * @property {string} id - Genome identifier
 * @property {string} name - Human-readable name
 * @property {Map<string, Gene>} genes - All genes by id
 * @property {number} generation - Generation number
 * @property {number} overallFitness - Aggregate fitness (0..1)
 * @property {string[]} parents - Parent genome IDs
 * @property {Date} createdAt - Creation timestamp
 */

/**
 * Create a new gene.
 */
function createGene(id, type, value, opts = {}) {
  return {
    id,
    type,
    value,
    dominant: opts.dominant ?? value,
    recessive: opts.recessive ?? value,
    dominance: opts.dominance ?? 0.5,
    mutationRate: opts.mutationRate ?? 0.05,
    fitness: opts.fitness ?? 0,
    sources: opts.sources ?? [],
    generation: opts.generation ?? 0,
  };
}

/**
 * Create a new genome from a design token object.
 * Tokens format: { 'color.primary': '#54E1C1', 'spacing.md': '1rem', ... }
 */
function createGenome(id, name, tokens, opts = {}) {
  const genes = new Map();
  let i = 0;
  for (const [tokenId, value] of Object.entries(tokens)) {
    const type = classifyGeneType(tokenId);
    genes.set(tokenId, createGene(tokenId, type, value, {
      dominance: 0.5,
      mutationRate: 0.05,
      sources: [id],
      generation: 0,
      ...opts,
    }));
    i++;
  }
  return {
    id,
    name,
    genes,
    generation: 0,
    overallFitness: 0,
    parents: [],
    createdAt: new Date().toISOString(),
  };
}

/**
 * Classify a token ID into a gene type.
 */
function classifyGeneType(tokenId) {
  const lower = tokenId.toLowerCase();
  if (lower.includes('color') || lower.includes('bg') || lower.includes('background') || lower.includes('text') || lower.includes('border')) return 'color';
  if (lower.includes('spacing') || lower.includes('margin') || lower.includes('padding') || lower.includes('gap') || lower.includes('size')) return 'spacing';
  if (lower.includes('font') || lower.includes('typography') || lower.includes('line') || lower.includes('weight')) return 'typography';
  if (lower.includes('motion') || lower.includes('transition') || lower.includes('duration') || lower.includes('easing')) return 'motion';
  if (lower.includes('border') || lower.includes('radius')) return 'border';
  if (lower.includes('shadow')) return 'shadow';
  return 'spacing';
}

// ---------------------------------------------------------------------------
// Mutation
// ---------------------------------------------------------------------------

/**
 * Mutate a single gene based on its mutation rate.
 * Colors shift hue/lightness; spacing scales; typography changes family/size;
 * motion changes duration/easing.
 */
function mutateGene(gene, rng = Math.random) {
  if (rng() > gene.mutationRate) return gene;

  const mutated = { ...gene };
  mutated.generation = (gene.generation || 0) + 1;
  mutated.sources = [...new Set([...(gene.sources ?? []), 'mutation'])];

  switch (gene.type) {
    case 'color': {
      // Shift hex color by small amount
      mutated.value = shiftHexColor(gene.value);
      mutated.dominant = mutated.value;
      break;
    }
    case 'spacing': {
      // Scale by 0.8x to 1.2x
      const match = String(gene.value).match(/^([\d.]+)(.*)$/);
      if (match) {
        const num = parseFloat(match[1]) * (0.8 + rng() * 0.4);
        const unit = match[2];
        mutated.value = `${num.toFixed(2)}${unit}`;
      }
      break;
    }
    case 'typography': {
      // Slight size tweak or weight shift
      const match = String(gene.value).match(/^([\d.]+)(.*)$/);
      if (match) {
        const num = parseFloat(match[1]) * (0.9 + rng() * 0.2);
        const unit = match[2];
        mutated.value = `${num.toFixed(1)}${unit}`;
      }
      break;
    }
    case 'motion': {
      // Duration +/- 25%
      const match = String(gene.value).match(/^([\d.]+)(ms|s)$/);
      if (match) {
        const num = parseFloat(match[1]) * (0.75 + rng() * 0.5);
        mutated.value = `${num.toFixed(2)}${match[2]}`;
      }
      break;
    }
    default:
      break;
  }
  return mutated;
}

/**
 * Shift a hex color by a random amount.
 */
function shiftHexColor(hex) {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{3,6}$/.test(clean)) return hex;
  const padded = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const r = Math.min(255, Math.max(0, parseInt(padded.slice(0, 2), 16) + Math.floor((Math.random() - 0.5) * 40)));
  const g = Math.min(255, Math.max(0, parseInt(padded.slice(2, 4), 16) + Math.floor((Math.random() - 0.5) * 40)));
  const b = Math.min(255, Math.max(0, parseInt(padded.slice(4, 6), 16) + Math.floor((Math.random() - 0.5) * 40)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Mutate an entire genome. Returns a new genome; original unchanged.
 */
function mutateGenome(genome, opts = {}) {
  const rng = opts.rng ?? Math.random;
  const newGenes = new Map();
  for (const [id, gene] of genome.genes) {
    newGenes.set(id, mutateGene(gene, rng));
  }
  return {
    id: `${genome.id}-mut${Date.now().toString(36)}`,
    name: `${genome.name} (mutated)`,
    genes: newGenes,
    generation: genome.generation + 1,
    overallFitness: 0,
    parents: [genome.id],
    createdAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Crossover / Breeding
// ---------------------------------------------------------------------------

/**
 * Breed two genomes into a child genome.
 * For each gene:
 *   - If both parents have it: dominant allele wins with probability = dominance;
 *     otherwise recessive. If only one parent has it, inherit directly.
 *   - Child mutation rate = average of parents.
 */
function breedGenomes(parentA, parentB, childName = 'crossbreed', rng = Math.random) {
  const childGenes = new Map();
  const allIds = new Set([...parentA.genes.keys(), ...parentB.genes.keys()]);

  for (const id of allIds) {
    const geneA = parentA.genes.get(id);
    const geneB = parentB.genes.get(id);

    let childGene;
    if (geneA && geneB) {
      // Both parents have this gene — dominance battle
      if (rng() < geneA.dominance) {
        childGene = { ...geneA };
      } else {
        childGene = { ...geneB };
      }
      childGene.sources = [...new Set([...(geneA.sources ?? []), ...(geneB.sources ?? []), 'cross'])];
      childGene.dominance = (geneA.dominance + geneB.dominance) / 2;
      childGene.mutationRate = (geneA.mutationRate + geneB.mutationRate) / 2;
    } else {
      // Only one parent has it — inherit directly
      const source = geneA ?? geneB;
      childGene = { ...source };
      childGene.sources = [...new Set([...(source.sources ?? []), 'cross'])];
    }
    childGene.generation = Math.max(parentA.generation || 0, parentB.generation || 0) + 1;
    childGenes.set(id, childGene);
  }

  return {
    id: `cross-${Date.now().toString(36)}`,
    name: childName,
    genes: childGenes,
    generation: Math.max(parentA.generation || 0, parentB.generation || 0) + 1,
    overallFitness: 0,
    parents: [parentA.id, parentB.id],
    createdAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Fitness scoring
// ---------------------------------------------------------------------------

/**
 * Score a genome's fitness based on accessibility and performance signals.
 * Returns a score 0..1 and a breakdown object.
 *
 * Signals considered (higher = better):
 *   - Color contrast ratios (WCAG 2.2 AA target: 4.5:1 for normal text)
 *   - Color pair count (more complementary pairs = better)
 *   - Spacing consistency (powers of 2 or 4 = better)
 *   - Typography scale consistency
 *   - Motion duration sanity (not too fast, not too slow)
 */
function scoreFitness(genome, context = {}) {
  const genes = genome.genes;
  let score = 0;
  let maxScore = 0;
  const breakdown = {};

  // --- Color contrast (WCAG 2.2 AA) ---
  const colorGenes = [...genes.values()].filter(g => g.type === 'color');
  if (colorGenes.length >= 2) {
    let contrastScore = 0;
    let pairs = 0;
    for (let i = 0; i < colorGenes.length; i++) {
      for (let j = i + 1; j < colorGenes.length; j++) {
        const ratio = contrastRatio(colorGenes[i].value, colorGenes[j].value);
        // WCAG AA: 4.5:1 normal, 3:1 large. Score peaks at 4.5.
        contrastScore += Math.min(1, ratio / 4.5);
        pairs++;
      }
    }
    if (pairs > 0) {
      breakdown.colorContrast = contrastScore / pairs;
      score += contrastScore / pairs;
      maxScore += 1;
    }
  }

  // --- Spacing consistency ---
  const spacingGenes = [...genes.values()].filter(g => g.type === 'spacing');
  if (spacingGenes.length > 0) {
    const values = spacingGenes.map(g => parseFloat(String(g.value)));
    const consistent = values.filter(v => v > 0 && v % 4 === 0).length; // multiples of 4px
    breakdown.spacingConsistency = consistent / values.length;
    score += breakdown.spacingConsistency;
    maxScore += 1;
  }

  // --- Typography scale ---
  const typeGenes = [...genes.values()].filter(g => g.type === 'typography');
  if (typeGenes.length > 0) {
    const sizes = typeGenes.map(g => parseFloat(String(g.value)));
    const consistent = sizes.filter(s => [0.75, 0.875, 1, 1.125, 1.25, 1.5, 2, 3].includes(Math.round(s * 8) / 8)).length;
    breakdown.typographyScale = consistent / sizes.length;
    score += breakdown.typographyScale;
    maxScore += 1;
  }

  // --- Motion sanity ---
  const motionGenes = [...genes.values()].filter(g => g.type === 'motion');
  if (motionGenes.length > 0) {
    const sane = motionGenes.filter(g => {
      const ms = parseDurationMs(g.value);
      return ms >= 100 && ms <= 1000; // 100ms to 1s is sane
    }).length;
    breakdown.motionSanity = sane / motionGenes.length;
    score += breakdown.motionSanity;
    maxScore += 1;
  }

  const overall = maxScore > 0 ? score / maxScore : 0;
  return {
    overall: Math.round(overall * 100) / 100,
    breakdown,
    grade: overall >= 0.8 ? 'A' : overall >= 0.6 ? 'B' : overall >= 0.4 ? 'C' : 'D',
  };
}

/**
 * Calculate WCAG contrast ratio between two colors.
 */
function contrastRatio(color1, color2) {
  const rgb1 = hexToRgb(color1);
  const rgb2 = hexToRgb(color2);
  if (!rgb1 || !rgb2) return 1;
  const lum1 = luminance(rgb1);
  const lum2 = luminance(rgb2);
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{3,6}$/.test(clean)) return null;
  const padded = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  return {
    r: parseInt(padded.slice(0, 2), 16),
    g: parseInt(padded.slice(2, 4), 16),
    b: parseInt(padded.slice(4, 6), 16),
  };
}

function luminance(rgb) {
  const sRGB = [rgb.r, rgb.g, rgb.b].map(c => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * sRGB[0] + 0.7152 * sRGB[1] + 0.0722 * sRGB[2];
}

function parseDurationMs(value) {
  const match = String(value).match(/^([\d.]+)(ms|s)$/);
  if (!match) return 0;
  const num = parseFloat(match[1]);
  return match[2] === 's' ? num * 1000 : num;
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

module.exports = {
  createGene,
  createGenome,
  mutateGene,
  mutateGenome,
  breedGenomes,
  scoreFitness,
  contrastRatio,
  classifyGeneType,
};
