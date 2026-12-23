# Vexolith Model Benchmark Protocol

## Objective

Measure whether Vexolith improves design and implementation quality while reducing unnecessary
model-token consumption for the same underlying model. Do not claim model-independent
superiority without repeated, controlled results.

## Benchmark subject

The first product-site benchmark is Vexolith's own flagship landing page. The fixed product brief,
creative direction, architecture and motion specification are stored in:
- benchmarks/briefs/vexolith-platform.yaml
- benchmarks/reference-outputs/vexolith/creative-direction.md
- benchmarks/reference-outputs/vexolith/page-architecture.yaml
- benchmarks/reference-outputs/vexolith/motion-storyboard.md

Prime N Tech is not the benchmark subject.

## Arms

- A: Model alone, with the same product brief and repository.
- B: Same model with the Vexolith Skill only.
- C: Same model with the Skill and MCP tools.
- D: Same model with the full workflow, browser evidence and local visual audit.

Keep the brief, repository commit, assets, model version, temperature/settings and tool
permissions identical across arms. Record provider/model identifiers and date.

## Measurements

Record:
- Input and output tokens.
- Tool calls and active execution time.
- Build attempts and runtime errors.
- Broken interactions and asset failures.
- Responsive defects at 1440, 1280, 768, 390 and 360 CSS pixels.
- Keyboard, focus, reduced-motion and semantic-accessibility defects.
- Measured performance and resource loading.
- Independent visual evaluation of hierarchy, composition, typography, art direction,
  visual originality, motion quality, content clarity and responsive craft.

Run at least three trials per arm where practical. Blind the visual evaluator to the arm.
Report median and range, not only the best run. Compare artifacts from the same commit and
record all manual interventions.

## Scoring and release gates

Visual evaluation is separate from deterministic release gates. A broken build, non-working
primary CTA, critical mobile overflow, inaccessible essential content, broken asset, or missing
required fallback fails release regardless of the visual score.

A selector-only browser smoke test is a functional test, not a visual QA report. Preserve
desktop/mobile screenshots and a paced scroll recording; inspect them manually before scoring.

Do not claim token reduction unless measured against the same baseline task and model.
Do not claim quality superiority unless repeated evaluations support it.
