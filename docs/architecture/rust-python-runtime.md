# Rust and Python worker architecture

**Architecture rule:** Vexolith is an agent-harness skill/plugin pack. It is not a second
AI application and must not ask users to configure a separate model provider.

The model hosted by OpenCode, Claude Code, Antigravity or another supported harness is the
only reasoning engine. Vexolith supplies instructions, curated knowledge, deterministic
tools and evidence. The host agent interprets the returned information and makes design
decisions in its existing conversation/runtime.

## Responsibilities

| Layer | Responsibility |
|---|---|
| Agent harness model | Business understanding, reference interpretation, creative direction, trade-offs, implementation decisions and visual judgement |
| Vexolith Skill and knowledge | Workflows, research protocols, cross-industry playbooks, design principles, acceptance criteria and anti-patterns |
| TypeScript MCP host | Stable harness-facing tools, local project persistence, browser capture, worker lifecycle and compatibility |
| Python local intelligence | BM25 retrieval over the bundled knowledge base and deterministic static project profiling |
| Rust execution engine | Shared-contract validation, path-safe evidence verification, SHA-256 hashing and bounded parallel processing |

Python and Rust do not call, proxy, configure or replace the model in the host harness.

## Build and configure

From the repository root:

    cargo build --release --manifest-path rust/Cargo.toml
    python -m pip install -e ./python

The MCP server discovers the Rust executable at `rust/target/release/vexolith-engine`
(or `rust/target/release/vexolith-engine.exe` on Windows). Set `VEXOLITH_RUST_ENGINE`
to override discovery.

The Python worker starts as `python3 -m vexolith_intelligence` on POSIX or
`python -m vexolith_intelligence` on Windows. Set `VEXOLITH_PYTHON` to override the
interpreter command.

The MCP host supplies these local paths to Python:

- `VEXOLITH_PROJECT_ROOT` — current project root to inspect.
- `VEXOLITH_KNOWLEDGE_DIR` — bundled Vexolith knowledge corpus.
- `VEXOLITH_CONTRACTS_DIR` — shared JSON contracts.

There are no `VEXOLITH_AI_API_KEY`, `VEXOLITH_AI_MODEL` or `VEXOLITH_AI_BASE_URL`
settings. The worker has no model-provider HTTP client and makes no outbound requests.
The base Skill and TypeScript MCP tools remain usable when optional workers are absent.

## Worker protocol

Workers use protocol version 1 over newline-delimited JSON (JSONL). One request and one
response occupy one UTF-8 JSON line. Stdout is reserved for protocol messages; diagnostics
are written to stderr.

Request envelope:

    {
      "protocolVersion": "1",
      "requestId": "unique-id",
      "method": "health",
      "params": {}
    }

Successful response:

    {
      "protocolVersion": "1",
      "requestId": "unique-id",
      "ok": true,
      "result": {}
    }

Error response:

    {
      "protocolVersion": "1",
      "requestId": "unique-id",
      "ok": false,
      "error": {
        "code": "ERROR_CODE",
        "message": "Safe diagnostic message",
        "retryable": false
      }
    }

The Node client keeps each worker process alive, correlates responses by requestId,
limits outstanding requests, applies timeouts, rejects malformed protocol output and
reports missing executables without terminating the MCP server. Worker environments are
allow-listed; AI credentials are not forwarded to either worker.

## Supported methods

| Method | Worker | Purpose |
|---|---|---|
| `health` | Rust and Python | Runtime and capability status |
| `contracts.validate` | Rust | Validate an instance against an embedded, allow-listed schema |
| `evidence.verify_batch` | Rust | Verify project-relative file paths and SHA-256 digests |
| `intelligence.context.build` | Python | Retrieve relevant knowledge and optionally inspect the local project |

## Python intelligence context

The MCP tool `vexolith.intelligence.context` combines two deterministic capabilities.

### Knowledge retrieval

- Indexes local Markdown, MDX, TXT, JSON and YAML documents under the bundled `knowledge`
  directory.
- Uses BM25 term-frequency/inverse-document-frequency ranking.
- Returns source paths, section headings, relevance scores and bounded excerpts.
- Accepts a business vertical and visitor-experience archetype as additional retrieval terms.
- Does not use embeddings, hosted search, an LLM or network access.

Retrieval is a relevance aid, not an assertion that a document describes the current target
website. The host agent must verify live references and use its own reasoning.

### Project profiling

When `inspectProject=true`, Python scans the configured local project root without
executing project code. It reports:

- Declared frontend frameworks and libraries from the root package manifest.
- CSS custom properties, frequent colour literals, font families and media-query breakpoints.
- Static HTML landmarks, headings, forms, buttons, links and images missing alt text.
- Image, video, font and 3D asset inventory.
- Structural glTF/GLB metadata such as mesh, node, material, texture, image, animation and
  scene counts.

This report is static source evidence. It cannot establish computed browser styles, visual
quality, accessibility conformance, runtime behaviour, responsive rendering or whether an
interaction works. Use the existing Playwright capture/audit and the host agent's screenshot
and interaction review for those questions.

The output contract explicitly records:

- `reasoningOwner: active-agent-harness`
- `modelInvocations: 0`
- `providerCalls: 0`

### How the host agent should use it

1. Read the relevant Skill workflow and business-specific playbooks.
2. Call `vexolith.intelligence.context` with the business/task query.
3. Inspect the retrieved source paths and decide which guidance applies.
4. When useful, set `inspectProject=true` to obtain deterministic repository facts.
5. Use reference capture and browser tools to gather live evidence.
6. Interpret the combined information in the active harness model. Keep observed facts,
   inferences and unknowns separate.

## Rust evidence and security boundaries

- The root is `VEXOLITH_PROJECT_ROOT`; callers cannot override it per request.
- Artifact paths must be relative, use forward slashes and contain no parent, dot, empty or
  platform-prefix components.
- Symlinks are rejected at every path component.
- Resolved files must remain beneath the canonical project root and be regular files.
- A batch contains 1–1000 records; each file is limited to 256 MiB.
- Hashing is streamed in fixed-size buffers. Batch processing uses Rayon while preserving input order.
- The Rust validator exposes only an allow-list of embedded schemas; arbitrary remote schema
  URLs are not accepted.

## MCP tools

- `vexolith.runtime.status` reports optional Rust and Python worker availability.
- `vexolith.evidence.verify` verifies SHA-256 hashes for files under the configured project root.
- `vexolith.intelligence.context` retrieves local Vexolith knowledge and optionally profiles
  local project files.

## Tests

From the repository root:

    npm test
    cargo test --manifest-path rust/Cargo.toml
    python -m pip install -e ./python
    PYTHONPATH=python/src VEXOLITH_CONTRACTS_DIR=contracts/schemas python -m unittest discover -s python/tests -v

CI runs the existing Node/browser suite plus dedicated Rust and Python worker jobs.

## Known limitations

- BM25 is lexical rather than vector/semantic retrieval.
- The Python project profiler is static and intentionally does not execute untrusted project code.
- Browser rendering and interaction checks remain with Playwright and the host agent.
- Runtime auto-installation and signed cross-platform Rust binary downloads are not yet implemented.
- No performance improvement is claimed until representative benchmarks compare Rust operations
  with the current JavaScript baseline.
