# Vexolith Model Benchmark Protocol

## Objective

Measure whether Vexolith improves quality and reduces model-token consumption for the
same underlying model. Do not claim model-independent superiority without repeated results.

## Arms

- A: Model alone.
- B: Same model with Vexolith Skill only.
- C: Same model with Skill and MCP tools.
- D: Same model with the complete Vexolith workflow and browser verification.

Keep the brief, repository, available assets, model version, temperature/settings, and
tool permissions the same across arms. Record provider/model identifiers and date.

## Initial benchmark

Prime N Tech agency homepage:
- original brand-specific art direction
- meaningful hero concept
- complete service and case-study story
- responsive desktop/mobile
- purposeful scroll choreography
- Three.js only if the WebGL gate justifies it
- working primary inquiry interaction
- free and commercially usable dependencies

## Measurements

Record input/output tokens, tool calls, elapsed active execution time, build attempts,
runtime errors, broken interactions, responsive defects, measured accessibility issues,
measured performance, and independent visual evaluation.

Run at least three trials per arm where practical. Blind the visual evaluator to the arm.
Report median and range, not only the best run.

## Scoring and release gates

Visual evaluation is separate from deterministic release gates. A broken build, non-working
primary CTA, critical mobile overflow, inaccessible essential content, or missing required
fallback fails release regardless of the visual score.

Do not claim a token reduction unless measured against the same baseline task and model.
Do not claim quality superiority unless repeated evaluations support it.
