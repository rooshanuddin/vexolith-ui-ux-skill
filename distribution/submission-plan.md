# Vexolith — post-production marketplace distribution plan

**Release gate:** This workflow starts only after vexolith.release.evaluate returns
productionReady: true from a report with evidence for every required gate.

## Official submission and distribution routes

| Provider / ecosystem | Route | Submission action | Current blocker |
|---|---|---|---|
| OpenAI ChatGPT / Codex | Public Plugins directory | Upload a portable Agent Plugin ZIP, resolve automated findings, submit for review, then publish after approval. | The current MCP is local stdio. A public remote listing needs a stable HTTPS Streamable HTTP endpoint, secure auth, domain verification, production website, support/privacy/terms pages, demo, and five positive plus three negative MCP test cases. The desktop-only local MCP path requires OpenAI partner eligibility. A skills-only draft bundle is prepared separately. |
| Anthropic Claude | Claude plugin directory | Submit a remote MCP connector or GitHub-hosted plugin bundle with Agent Skills through https://claude.ai/directory/manage; monitor safety scan and review, publish after approval. | Paid Claude plan access and final production package/docs. |
| Google Antigravity | Native Marketplace | Run agy plugin validate, install/test locally, include plugin.json, README and square logo, submit partner intake. | Native package still requires local CLI validation and production install/security tests. |
| Cursor | Cursor Marketplace | Test under ~/.cursor/plugins/local/, publish public repo, submit at https://cursor.com/marketplace/publish; undergo review under publisher terms. | Cursor manifest and local install testing; no listing is implied by package creation. |
| OpenCode | npm plugin + MCP configuration | Publish a versioned npm plugin package and document the supported local/remote MCP setup. | Package name ownership, target-version testing, npm release, and eventual remote endpoint. This is package distribution, not a curated marketplace approval. |
| Gemini CLI | Official Extension Gallery | Publish the valid public extension repo and add the gemini-cli-extension topic; the Gallery indexes matching repositories. | Clean extension install test, final README and repository topic. |
| Cline | MCP Marketplace | Submit an issue at https://github.com/cline/mcp-marketplace/issues/new?template=mcp-server-submission.yml with repository URL, 400×400 PNG logo, reason for addition, and a clean-install walkthrough. | Cline clean-install test, PNG listing asset, and review. |
| Official MCP Registry | Registry metadata index | Publish package/endpoint, verify namespace, create valid server.json, authenticate mcp-publisher, publish and verify registry search. | Public package/endpoint, production namespace and registry validation. Registry metadata does not host the MCP server itself. |
| Qwen Code | Portable Agent Plugin / extension | Publish a tested portable Agent Plugin or GitHub/npm extension; users can install from GitHub or npm. | Clean Qwen Code install/upgrade test; no separate global Qwen-owned marketplace submission has been identified. |
| VS Code | Visual Studio Marketplace / Open VSX | Only if a useful VS Code extension wrapper is implemented, package with vsce, register publisher, and publish. | No VS Code extension is being claimed from a skill-only package. |
| Roo Code | Manual MCP configuration and potential community Marketplace | Keep a tested MCP installation guide; ask maintainers to confirm a current third-party submission route. | No official third-party intake route was documented by the sources reviewed. |
| Windsurf | Manual MCP configuration | Maintain a tested MCP connection guide. | No public Marketplace submission route has been verified. |

## Submission workflow

1. Freeze the production release and create a signed/versioned release artifact.
2. Run clean-install tests for each generated provider package from a fresh machine/profile.
3. Confirm exact MCP tool inventory and tool input/output contracts for every supported transport.
4. Run dependency, license, secret, static-analysis, and package-content scans.
5. Produce provider-specific listing copy, icon assets, screenshots, demo, support, privacy, and terms pages.
6. Verify all provider submission forms and requirements again on the day of submission.
7. Submit only through the official route recorded in the registry.
8. Record a submission as submitted only after a real portal/issue confirmation exists.
9. Track review feedback, remediate findings, and publish only after provider approval.
10. Add an official marketplace badge/link to the Vexolith website only after the listing is actually live.
11. Keep packages and support channels maintained after approval.

## OpenAI-specific release materials

For a public remote-MCP plugin submission, prepare:
- Stable HTTPS MCP endpoint using Streamable HTTP.
- Authentication with supported OAuth flow; no fixed bearer token or API key in the public submission.
- Verified domain and publisher identity.
- Public production, support, privacy and terms URLs.
- Public demo recording.
- Five positive and three negative tool test cases, actually executed against the released endpoint.
- Complete listing metadata, release notes, and package/transport scans.

The local stdio integration is appropriate for local/desktop-compatible hosts but must not be presented
as the OpenAI universal public remote-MCP integration.

## Antigravity-specific release materials

Prepare a native .antigravity-plugin/plugin.json, mcp_config.json, skill directory,
README, square bundled icon and up to three starter prompts. Validate with the official
agy plugin validate tool and install/test the bundle locally before partner intake.

## Cursor-specific release materials

The plugin repository must be public and open source for Marketplace review. Test it as a
local plugin first, verify the mcp.json and .cursor-plugin/plugin.json, then submit
through the publisher page. Review and ongoing support obligations apply.

## Status tracking

Use knowledge/marketplace/targets.json as the route registry and the
vexolith.distribution.readiness MCP tool to calculate missing prerequisites per provider.
Use vexolith.distribution.record to record confirmed external outcomes only; it does not
submit forms or contact provider teams.
