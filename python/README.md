# Vexolith Python Local Intelligence Worker

This package is a deterministic local capability used by the Vexolith MCP server. It is
**not an AI model, model gateway, provider adapter or inference service**.

The active agent harness (OpenCode, Claude Code, Antigravity, Cursor or another supported
host) supplies the model and performs all reasoning. Python only prepares local information
for that agent.

## Capabilities

- BM25 retrieval over the bundled Vexolith knowledge base.
- Static project profiling: declared framework/library dependencies, CSS custom properties,
  colour literals, font families, breakpoints, static HTML landmarks, headings and images
  missing alt text.
- Image/video/font/3D asset inventory.
- Structural inspection of glTF and GLB JSON metadata, including mesh, node, material,
  texture, image, animation and scene counts.

The results are evidence and measurements, not model-generated judgements or quality scores.
The host agent must interpret them alongside live browser captures, screenshots and tested
interactions.

## Development setup

From the repository root:

    python -m pip install -e ./python
    PYTHONPATH=python/src python -m vexolith_intelligence

The worker uses the Python standard library plus jsonschema for the shared contract.
It communicates with the Node.js MCP host through versioned JSON Lines on stdin/stdout.
Stdout is reserved for protocol responses; diagnostics go to stderr.

## MCP usage

The host exposes this capability through `vexolith.intelligence.context`:

    {
      "query": "luxury property spatial discovery and walkthrough",
      "vertical": "real-estate",
      "archetype": "spatial exploration",
      "topK": 6,
      "inspectProject": true
    }

Set `VEXOLITH_KNOWLEDGE_DIR`, `VEXOLITH_PROJECT_ROOT` and
`VEXOLITH_CONTRACTS_DIR` through the MCP host. No AI API key, model name, provider URL,
external network access or second model installation is required.

## Boundaries

- BM25 is lexical retrieval, not semantic embedding search.
- Project inspection is static and never executes project code.
- It does not inspect rendered layout, runtime JavaScript state, animation behaviour or
  accessibility conformance. Use the existing Playwright browser audit and the agent's
  visual review for those tasks.
- The worker does not send project files, screenshots or prompts anywhere.
- The active harness model is the only reasoning engine; do not ask Python to invent design
  recommendations or infer unobserved behaviour.
