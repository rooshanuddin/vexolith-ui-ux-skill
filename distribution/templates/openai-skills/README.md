# Vexolith — OpenAI skills-only package

This portable Agent Plugin package carries the Vexolith skill and its on-demand knowledge
files. It deliberately does not bundle a local stdio MCP server for public OpenAI directory
submission. The public listing requires a stable, hosted MCP service for a connector; that
service has not yet been built or production-qualified.

## Local plugin testing

Install the plugin through a supported local marketplace source in the ChatGPT desktop app
or Codex desktop. The bundled onboarding skill invokes the workflow with the user's active
project and available host tools.

## Public-directory blockers

The package is a submission draft, not an accepted or published listing. Before a public
submission, verify current OpenAI requirements, including publisher identity, a production
website, privacy and terms pages, support URL, a public demo, package safety review and
submission test cases. Do not claim a public MCP connector until the remote HTTPS service,
authentication and tenant isolation are production-ready.
