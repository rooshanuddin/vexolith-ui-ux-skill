# Vexolith design approval, conformance and benchmark protocol

This document defines the governance boundary between discovery, approved design decisions,
implementation, independent review and retained benchmark evidence.

## 1. Non-negotiable experiment rule

A benchmark run is a new experiment. A generated project is disposable and must never become
the source tree for the next run.

Canonical layout:

    benchmarks/runs/<benchmarkId>/<runId>/
      manifest.json                 # created once; never overwritten
      events.jsonl                  # append-only, SHA-256 chained
      project/                      # fresh generated project for this run only
      discovery/                    # transcript, answers and unresolved questions
      research/                     # source cards, screenshots, captures and claims
      design/                       # Taste, directions, approvals and frozen contracts
      agent/                        # host/session/tool traces and invocation inventory
      evidence/
        screenshots/
        scroll-recordings/
        interactions/
        browser-audits/
      evaluation/                   # independent review, scores and final report

The core BenchmarkRunStore creates this structure and an immutable manifest. It uses an
append-only event log with sequence numbers, previous-event hashes and SHA-256 hashes. Every evidence entry must reference an existing regular file inside the run directory and include the file's SHA-256 digest; verify re-hashes these files to detect later modification. The
manifest digest is included in the initial run.created event. verify() checks the manifest
digest and event chain. This is tamper-evident evidence, not WORM storage: a filesystem owner can
still rewrite files, but the integrity check detects uncoordinated edits. Preserve the Git
history or a trusted artifact archive for stronger retention.

### Run state machine

    created -> prepared -> running -> evaluated -> sealed
       \          \           \          \
        \----------+-----------+-----------> aborted

- created: run manifest, isolated directories and initial hash-chain event exist.
- prepared: the brief, model, Vexolith versions, host integration and fresh project are verified.
- running: implementation begins in this run's project/ directory.
- evaluated: browser evidence and independent review have been recorded.
- sealed: no more events may be appended. The store requires at least one evidence-record event and re-hashes every attached evidence file before accepting the seal. Any correction or repeat is a new run.
- aborted: run was stopped before sealing; retain it and its failure evidence.

Only the lifecycle events above change run state. Discovery, research, direction, implementation,
review, test and evidence events are append-only records. A sealed or aborted run rejects further
writes.

### Required run manifest

Record these fields for every reproducible run:

- Exact user prompt and its SHA-256. If unavailable, use promptStatus: not-preserved; never
  recreate or paraphrase it as though it were exact.
- Model provider, model name and version; reasoning or effort setting when available.
- Agent host and version.
- Vexolith commit/ref, canonical Skill version, MCP version and native plugin version.
- Runtime environment, operating system, browser, viewport matrix and hardware constraints.
- Discovery fixture/transcript, business facts, assumptions and unresolved questions.
- Fresh isolated project path. basedOnRunId must be null and copiedFromBaseline false.
- All generated code, assets, lockfiles, tool invocation traces, browser reports and evaluation.
- Missing evidence explicitly identified with a reason.

A new run may reuse the same brief and discovery fixture for a controlled comparison. It must
not reuse a previous run's implementation files, generated assets or unapproved design.

## 2. Preserve the Foodie's-Spot failure as baseline evidence

run-001-glm-5.3-baseline is an evidence-only baseline. The available material consists of
two user-supplied screenshots and the user's account that the agent asked restaurant questions
before implementation. The original project source, exact prompt, OpenCode session transcript,
MCP call trace, model provider/version metadata and runtime environment were not supplied.
These unknowns are recorded as unknown; they are not reconstructed.

The screenshot index records original attachment names, dimensions and SHA-256 digests. The
binary images remain in the originating conversation attachments and are not duplicated in
this repository snapshot. To make an export fully self-contained, include those exact original
files in the baseline evidence/screenshots/ directory and verify their digests against
evidence-index.json. Do not replace them with edited, compressed or regenerated copies.

### Baseline observations

**Public website screenshot**
- The hero visual competes with and overlaps the supporting copy and primary actions.
- The hero food object appears decorative rather than a controlled explanation of the restaurant's
  actual food or preparation.
- Menu cards use placeholder-like illustration treatment instead of convincing dish photography
  or a distinct visual system.
- The page falls into a predictable hero/cards/menu/story/contact/footer sequence with little
  section-to-section visual progression.
- The visible location/contact information remains placeholder content and the map is described
  as coming soon.

**Owner admin screenshot**
- Menu editing is a dense, independently scrolling field list with weak column and group hierarchy.
- Settings are exposed as a long sequence of generic fields.
- Opening hours still require direct edits to data.json.
- Booking and order records are shown as raw message-like blocks rather than operational work items
  with clear status, customer, date, order summary and next action.

**Positive behavior reported by the owner**
- The agent asked questions about the restaurant before designing. Preserve this discovery behavior.
  It does not, by itself, prove that the agent used the answers to create a distinct visual direction.

These are screenshot-visible or owner-reported observations, not a diagnosis of the model. The
available evidence cannot establish whether GLM 5.3, the prompt, missing MCP calls, skill activation,
the implementation process or quality review caused the failure.

## 3. Discovery and project Taste

Keep business facts and creative preferences distinct.

- Business facts: offer, service model, address, opening hours, price, menu, booking rules, audience,
  proof and claims. Each fact is verified, assumed, or owner-confirmation-required.
- Taste preferences: references the owner likes/dislikes and why. Example: "I like this page's
  generous whitespace because the menu is easy to scan on a phone."
- Constraints: budget, platform, content ownership, accessibility, device, speed, licensing and
  integrations.
- Unknowns: questions that materially affect positioning, conversion or design.

Taste is project-scoped by default. Do not infer approval from a bookmark, competitor page or
reference capture. One owner may like a reference's typography but dislike its color palette.
Record the liked aspect and rationale separately.

## 4. Creative direction lifecycle

The creative-direction contract has these states:

    draft -> presented -> approved -> superseded
      \                       |
       +---- revised version <-+

Before implementation, the project must have a saved, valid and ready Business Visual DNA artifact at
`docs/vexolith/<projectId>/business-visual-dna.json`. The direction proposal records the artifact's
SHA-256 digest; changing research or the approved brief after presentation invalidates the proposal
and requires a new direction version. Before implementation, present at least two materially different directions. A direction must
define concept, visual thesis, differentiator, audience fit, hero composition, typography, named
palette roles, composition, section narrative, signature interaction, mobile adaptation, exclusions,
a Three.js scene approach consistent with the current repository policy, and a real preview artifact path, type and SHA-256 digest.

Superficial color swaps are not materially different directions. Compare the visitor's experience,
brand metaphor, composition, content hierarchy, media treatment and interaction thesis.

### Approval

The owner selects one named direction after seeing a preview. The host must preserve the exact source-message reference. The approval string is:

    I APPROVE VEXOLITH DIRECTION <directionId> VERSION <version>

Before approval is persisted, every direction preview must exist inside the project root, be a regular file (not a symlink), and match its recorded SHA-256. The proposal is first written once to:

    docs/vexolith/<projectId>/creative-directions-v<version>-proposed.json

The approval tool loads that stored proposal by project ID/version, re-verifies the previews, and requires the source-message reference. The approved object contains its selected ID, approver label, timestamp, approval statement and SHA-256 frozen snapshot hash. It is written once to:

    docs/vexolith/<projectId>/creative-directions-v<version>.json

The same version cannot be overwritten. A material change creates the next version with a
supersedes reference to the previous frozen hash, then requires a new presentation and approval.

**Trust boundary:** the MCP tool can validate and record the exact approval statement, but it
cannot authenticate the person who typed it. The Skill/host must only invoke the approval tool
immediately after receiving explicit owner approval and should preserve the corresponding
conversation-message reference. If a host can enforce an authenticated approval action, use it.
Do not describe the text token as cryptographic human authentication.

## 5. Implementation authority and change control

The approved direction and Business Visual DNA form the design authority for the run. The
implementation agent must read them at the start of every resumed session.

The agent may choose implementation details only within the approved contract and the repository's
approved technology/license constraints. It may not silently change:

- visual thesis, signature interaction or experience archetype;
- semantic palette roles, typography or composition;
- section sequence, content hierarchy or responsive behavior;
- selected component patterns, motion language or Three.js scene purpose;
- asset treatment, source, license or fallback;
- essential content/controls boundaries between DOM and canvas.

When an approved choice is technically impossible or harmful, the agent records the conflict,
explains the evidence and proposes a revised direction. It does not silently substitute its own
design system.

The selected visual medium is now an explicit Business Visual DNA and page-architecture contract.
Three.js is selected only when spatial inspection, direct manipulation or a business-specific
camera journey materially improves the visitor task and a measurable GPU budget plus fallback
support it. Pre-rendered 3D/video, photography, SVG/canvas or DOM/CSS may be the correct choice.
MotionSites' Bakery Tour is a useful example of a prepared-frame/raw-WebGL sequence, but the
reference's implementation must not be mislabelled as Three.js. Keep the observed mechanic,
transferable principle and original adaptation separate in the reference card.

## 6. Independent rendered-design conformance

A successful build, passing tests, complete Business Visual DNA or screenshot capture is not
design conformance.

The conformance MCP tool loads the stored approved direction by project ID/version, then derives the
expected contract ID, version, SHA-256, design tokens, fonts, sections, assets, interactions and
motion sequences from that selected direction. The implementation agent does not supply its own
expected contract. The conformance report must bind to that exact approved contract ID, version and SHA-256. It records:

- Implementation agent identity and a different reviewer identity.
- Browser-measured computed design tokens, computed font families and loaded font faces.
- Visible required section IDs and loaded asset paths.
- Tested required interactions and motion-sequence evidence.
- Proof essential content and conversion actions work without a canvas or other media runtime.
- Desktop (1440×900), tablet (768×1024), mobile (390×844) and reduced-motion screenshots.
- Independent manual checks for composition, brand alignment, content hierarchy, interaction
  quality, motion quality, accessibility, performance, visual-medium justification, media/asset quality and the selected medium's failure fallback.
- Exact evidence paths and SHA-256 digests where available.

The reviewer must not be the implementation agent. The reviewer ID is still a host-supplied assertion, not cryptographic authentication; a human review process or trusted second agent/host is required. Manual checks must contain notes and evidence.
A check without evidence is blocked; a measured deviation is a failure. Conformance is not a
single aesthetic score, WCAG certification or automated proof of originality. Expert visual
judgment remains necessary.

The MCP conformance tool itself captures the running local page through the Playwright local audit, then passes the measured facts and screenshot hashes to the core validator. Preserve its screenshots, scroll recording and measurements alongside the independent review. The reviewer identity is supplied by the host and is not authenticated by the MCP server.

## 7. Public website and owner dashboard are separate deliverables

Do not apply a landing-page rubric to an operational dashboard.

**Public experience:** brand recognition, customer questions, food/product presentation, menu
discovery, trust, location/hours and the primary order/reservation journey.

**Owner operations:** daily tasks, menu maintenance, order/booking triage, status transitions,
customer/contact details, inventory/availability when in scope, settings, data integrity, error
prevention, role permissions and audit history.

They may share an underlying brand token system, but have different information architecture,
density, interaction patterns and accessibility priorities. Evaluate them as separate surfaces and
record their workflows separately in the benchmark.

## 8. Controlled model comparison

To attribute an outcome to the model, hold constant:

- Exact user prompt and discovery answers.
- Vexolith commit, Skill/MCP/plugin versions and enabled tools.
- Agent host/version, repository template, dependencies and environment.
- Approved references, direction-selection process and asset constraints.
- Test data, viewport sizes, interaction script and independent rubric.

Change only the model/provider setting being tested. Run at least three independent trials per
condition where practical, each in a fresh project. Report individual results and median/range.
Capture token/time/cost measurements only when the provider exposes reliable data.

Do not compare a GLM run with discovery questions against a second model that receives a prefilled
brief and call the difference a model-quality result. Do not claim causal improvement based on a
single run.
