# ChatGPT / Codex — Vexolith distribution status

The current Vexolith MCP server uses local stdio transport. It is not a public hosted MCP
service and cannot be made into a universal public connector by pointing an Action at
`mcp-server/index.js`.

## Local / skills-only use

Use the generated package under `.dist/plugins/openai-skills/` as a local portable skill
package where the installed ChatGPT or Codex desktop client supports Agent Plugins. It
contains the skill and knowledge files, but intentionally does not bundle the local stdio
MCP server for a public directory submission.

The generated package is an alpha draft, not an accepted or published listing.

## Public OpenAI directory submission — post-production only

Before submitting:
1. Pass every Vexolith production release gate.
2. Build the public Agent Plugin ZIP and complete package safety checks.
3. For a public MCP connector, deploy a stable HTTPS Streamable HTTP endpoint with the
   required authentication, publisher/domain verification and appropriate tenant isolation.
4. Publish production website, support, privacy and terms pages.
5. Prepare a public demo and the provider-required positive and negative tool test cases.
6. Re-check the current OpenAI Plugins submission instructions and submit through the
   official Plugins directory route.

The documented local/desktop stdio path is restricted to approved partners. Do not claim
that Vexolith is an official OpenAI connector until the provider confirms and publishes it.
