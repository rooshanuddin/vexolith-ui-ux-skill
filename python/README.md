# Vexolith Python Intelligence Worker

The worker provides evidence-grounded reference analysis through a configurable
OpenAI-compatible chat-completions endpoint. It uses the standard library for process
and HTTP handling; jsonschema validates model output against the canonical Vexolith contract.

## Development

From the repository root:

    python -m pip install -e ./python
    PYTHONPATH=python/src python -m vexolith_intelligence

The worker speaks the versioned JSON Lines protocol in contracts/schemas/. It writes
protocol responses to stdout and diagnostics to stderr.

## Provider configuration

Configure the MCP server process with:

- VEXOLITH_AI_API_KEY — API key for the configured endpoint.
- VEXOLITH_AI_MODEL — model identifier.
- VEXOLITH_AI_BASE_URL — optional API base URL; defaults to https://api.openai.com/v1.
  Non-loopback endpoints must use HTTPS; HTTP is accepted only for local inference on loopback.
- VEXOLITH_AI_TIMEOUT_SECONDS — optional request timeout; defaults to 90.

The endpoint must implement the OpenAI-compatible /chat/completions API and JSON
object response mode. When evidence images are supplied, the selected model must support
image input. Vexolith does not send screenshots unless their project-relative paths and
SHA-256 hashes are supplied with the request and locally verified.

Business context and supplied evidence are sent to the configured provider for analysis.
Do not provide confidential customer information unless the project's data-handling
policy permits that transfer. API keys are never included in worker responses or logs.

Without a configured key and model, the health method remains available, but analysis
returns PROVIDER_NOT_CONFIGURED; it does not substitute a fabricated analysis.
