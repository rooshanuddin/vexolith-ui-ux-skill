# Rust and Python worker architecture

**Status:** implemented as an optional first vertical slice on the JavaScript MCP runtime.

## Responsibilities

- The existing Node.js MCP server remains the host-facing interface and owns worker lifecycle.
- The Rust executable provides deterministic JSON Schema validation and project-root-scoped SHA-256 evidence verification.
- The Python worker provides evidence-grounded reference analysis through a configured OpenAI-compatible chat-completions endpoint.
- Playwright remains the existing browser capture and local visual-audit engine. It is not duplicated in Python or Rust.

This is deliberately not a rewrite of packages/core. Existing JavaScript contracts and tools continue to operate without either worker.

## Build and configure

From the repository root:

    cargo build --release --manifest-path rust/Cargo.toml
    python -m pip install -e ./python

The MCP server discovers the Rust executable at rust/target/release/vexolith-engine
(or rust/target/release/vexolith-engine.exe on Windows). Set VEXOLITH_RUST_ENGINE to
an explicit executable path when it is elsewhere.

The Python worker is started as python3 -m vexolith_intelligence on POSIX or
python -m vexolith_intelligence on Windows. Set VEXOLITH_PYTHON to override the
interpreter command.

Configure VEXOLITH_AI_API_KEY and VEXOLITH_AI_MODEL for analysis. VEXOLITH_AI_BASE_URL
defaults to https://api.openai.com/v1 and may point at another OpenAI-compatible API base
URL. VEXOLITH_AI_TIMEOUT_SECONDS defaults to 90 and accepts values from 1 to 300.

The base npm skill and existing MCP tools do not require Rust, Python or an AI API key.
The new worker tools report missing runtimes or provider configuration as structured errors.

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
limits outstanding requests, applies timeouts, rejects malformed protocol output, and
restarts a worker after process exit. A missing executable is reported without
terminating the MCP server.

Canonical protocol and result contracts live in contracts/schemas/. Rust embeds the
allow-listed schema documents at build time. Python loads reference-analysis.schema.json
from VEXOLITH_CONTRACTS_DIR (set by the MCP host) and validates model output with
jsonschema Draft 2020-12.

### Supported methods

| Method | Worker | Purpose |
|---|---|---|
| health | Rust and Python | Runtime and capability status |
| contracts.validate | Rust | Validate an instance against an embedded, allow-listed schema |
| evidence.verify_batch | Rust | Verify project-relative file paths and SHA-256 digests |
| intelligence.reference.analyze | Python | Analyse business context and supplied reference evidence |

A worker returns METHOD_NOT_SUPPORTED for methods belonging to the other worker. The Node
MCP layer routes each method to the correct process.

## Evidence and security boundaries

### Rust evidence verification

- The root is VEXOLITH_PROJECT_ROOT, configured by the MCP host; callers cannot override it per request.
- Artifact paths must be relative, use forward slashes and contain no parent, dot, empty or platform-prefix components.
- Symlinks are rejected at every path component.
- Resolved files must remain beneath the canonical project root and be regular files.
- A batch contains 1–1000 records; each file is limited to 256 MiB.
- Hashing is streamed in fixed-size buffers. Batch processing uses Rayon while preserving input order.
- The Rust validator only exposes an allow-list of embedded schemas; arbitrary schema URLs and remote references are not accepted through the worker API.

### Python reference analysis

- Business context and evidence observations are included in the provider request.
- Only PNG, JPEG and WebP evidence images are supported.
- Image paths must be project-relative, contain no symlinks, resolve inside the configured project root and match their supplied SHA-256 hashes.
- A request may include up to 6 images, with an 8 MiB per-image limit and 20 MiB combined decoded image limit.
- Image bytes are converted to data URLs and sent to the configured AI provider. This is an external data transfer; the caller must ensure the project's data-handling policy permits it.
- API credentials are read from the worker environment and are never included in output or logs.
- Provider endpoints must use HTTPS; plain HTTP is accepted only for loopback endpoints (`localhost`, `127.0.0.1` or `::1`) used by local inference servers.
- Model output is validated against the shared reference-analysis contract. The worker rejects invented evidence IDs, citations to unavailable evidence and claims that upgrade non-observed evidence to observed.
- The analysis is a model-generated interpretation, not proof that an interaction works. A screenshot cannot establish drag, hover, keyboard, touch or scroll behaviour unless those interactions were separately tested and recorded.

This worker does not authenticate to websites, bypass access controls, crawl references or download a site. It consumes evidence captured by the existing reference engine.

## MCP tools

- vexolith.runtime.status checks both optional processes and reports whether the Python AI provider is configured.
- vexolith.evidence.verify runs Rust evidence verification against the configured project root.
- vexolith.reference.analyze sends the supplied business context, observations and verified images to the configured provider and returns a schema-validated Reference Analysis.

The evidence.verify operation reports individual mismatch and path errors as result records. A completed verification request is not automatically a passing verification.

## Tests

From the repository root:

    npm test
    cargo test --manifest-path rust/Cargo.toml
    python -m pip install -e ./python
    PYTHONPATH=python/src VEXOLITH_CONTRACTS_DIR=contracts/schemas python -m unittest discover -s python/tests -v

CI runs the existing Node.js suite plus dedicated Rust and Python worker jobs. The Node worker-client tests exercise process reuse, response correlation, structured errors, timeout handling and malformed output.

## Known first-slice limitations

- The Python reference analyst currently uses an OpenAI-compatible chat-completions interface. Provider-specific native SDKs and non-compatible APIs are not included.
- Structured reference analysis is implemented; full business discovery, competitor research automation, creative-direction generation and visual screenshot critique remain future intelligence modules.
- Python image analysis is limited to supplied captured artifacts. The worker does not fetch image URLs.
- Rust verifies and validates artifacts; it does not perform visual AI evaluation or browser automation.
- Runtime auto-installation and signed cross-platform binary downloads are not yet implemented. Developers build the Rust binary and install the Python package explicitly.
- No performance improvement is claimed until representative benchmarks compare the Rust operations with the current JavaScript implementation.
