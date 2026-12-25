# Universal installation for Vexolith

Vexolith ships one canonical Agent Skill, one shared local MCP runtime, and small adapters for the settings format used by each supported host. You do not need a different Vexolith implementation for every model provider.

## Fast install

Requirements: Node.js 20 or newer, npm, Git, and an MCP-compatible AI coding agent.

Run this in PowerShell, macOS Terminal, or Linux:

```bash
npm exec --yes --package=github:rooshanuddin/vexolith-ui-ux-skill -- vexolith setup --auto
```

For a persistent global command, install the GitHub package once:

```bash
npm install --global github:rooshanuddin/vexolith-ui-ux-skill
vexolith setup --auto
```

The one-line npm exec command above is the no-global-install option.

`vexolith update` is an idempotent re-apply of the version already installed. It does not run `git pull` or update the global npm/GitHub package on its own. Upgrade that package first, then run `vexolith update --auto` to refresh managed Skill/runtime files.

The command:
1. Detects supported agent CLIs and existing MCP configuration files.
2. Installs the complete Vexolith skill, including its knowledge directory, into the shared Agent Skills folder and only the necessary native compatibility paths.
3. Copies one shared MCP runtime to `~/.vexolith/runtime`.
4. Installs the MCP server's pinned Node dependencies once.
5. Adds the MCP server to detected hosts while preserving existing unrelated config entries.
6. Creates backups before changing existing JSON/JSONC configuration files.

Restart the agent if it does not refresh its skill list automatically.

## Business Visual DNA workflow

The shared MCP exposes four project-scoped Business Visual DNA operations: `vexolith.business-dna.create`, `vexolith.business-dna.validate`, `vexolith.business-dna.save`, and `vexolith.business-dna.get`. Use `vexolith.design.catalog` to inspect the vertical and archetype registries, then call `vexolith.vertical.get` with the inferred `vertical` and optional `subvertical`.

Interpret the resolver explicitly:
- `matched`: use the returned canonical vertical and subvertical in the DNA artifact.
- `needs-research`: preserve the user's niche wording and research it; do not silently substitute a nearby category. Record an explicit assumption/question and clear the readiness gap with evidence or an approved registry update.
- `custom`: keep the business brief-led rather than forcing it into a predefined category.
- `unresolved`: do not invent a category mapping. Use a custom profile or ask one focused question when the distinction changes the experience.

A draft may be saved while research is incomplete. `ready` and `approved` require source-backed business facts and competitor/exemplar research, capture dates and viewport metadata, and actual evidence/asset files on disk under the active project root. Missing screenshots, symlinked evidence, unresolved subverticals, or undocumented competitor gaps block sign-off.

## Commands

```bash
# Detect supported agents and configure the ones found
vexolith setup --auto

# Install skill + MCP adapters for all listed hosts
vexolith setup --all

# Select one or more hosts
vexolith setup --agent claude-code,codex,opencode

# Install only the skill (no MCP runtime)
vexolith setup --no-mcp

# Include optional public-reference browser capture
vexolith setup --with-browser

# Install into the current repository instead of the user profile
vexolith setup --scope project

# Check the actual local MCP handshake and tool inventory
vexolith doctor

# Upgrade the globally installed Vexolith CLI/package from GitHub
npm install --global github:rooshanuddin/vexolith-ui-ux-skill

# Reapply the version now installed to Skills and MCP runtime
vexolith update --auto

# Remove only paths/config entries created by the Vexolith installer
vexolith uninstall

# List native adapters and generic fallbacks
vexolith list
```

Without a global install, prefix later commands with `npm exec --yes --package=github:rooshanuddin/vexolith-ui-ux-skill --`, for example: `npm exec --yes --package=github:rooshanuddin/vexolith-ui-ux-skill -- vexolith doctor`.

## Supported hosts

| Host | Skill discovery | MCP setup |
|---|---|---|
| Claude Code | `~/.claude/skills/vexolith` | Claude CLI adapter |
| Codex CLI / IDE | `~/.agents/skills/vexolith` | Codex CLI adapter |
| OpenCode | `~/.agents/skills/vexolith` | `opencode.json` adapter |
| Cursor | `~/.cursor/skills/vexolith` (plus shared `.agents/skills`) | `~/.cursor/mcp.json` adapter |
| Cline | `~/.cline/skills/vexolith` (plus shared `.agents/skills`) | Cline MCP settings adapter |
| Qwen Code | `~/.agents/skills/vexolith` | Qwen settings adapter |
| Google Antigravity | `~/.agents/skills/vexolith` | Antigravity MCP config adapter |
| Gemini CLI | `~/.agents/skills/vexolith` | Gemini CLI adapter |
| VS Code GitHub Copilot | `~/.copilot/skills/vexolith` (personal) or `.github/skills/vexolith` (workspace) | `$COPILOT_HOME/mcp-config.json` or `~/.copilot/mcp-config.json`; workspace `.mcp.json` when workspace MCP config is enabled |
| Windsurf | Generic skill path where supported | MCP adapter only |

The shared skill is placed once in `~/.agents/skills/vexolith`; Claude Code, Cursor, Cline and VS Code Copilot also receive copies in their documented native skill directories. VS Code Copilot uses `$COPILOT_HOME/skills/vexolith` when COPILOT_HOME is set, otherwise `~/.copilot/skills/vexolith`. Codex, OpenCode, Qwen Code, Gemini CLI and Antigravity can use the shared Agent Skills path. Host-specific MCP configuration remains separate because each product uses a different config file or CLI command. For team-shared or remote workspaces, commit a project-scoped skill under the host's project path rather than relying on a local user's global skill.

The exact adapter registry and documentation links are in `distribution/agent-support.json`. A separate VS Code Copilot Agent Plugin 1.0 bundle is generated under `.dist/plugins/vscode-copilot/`; it includes the Vexolith Skill and local MCP server. The portable Agent Plugin bundles for generic hosts, Qwen Code and VS Code Copilot also include `mcp-bootstrap.js`, which installs the pinned MCP dependencies into `${PLUGIN_DATA}` on first launch and keeps project state there; no `npm ci` inside a read-only plugin folder is needed. The local installer still writes personal/workspace config for users who prefer not to install the plugin. Publishing to the VS Code Marketplace is a separate maintainer action and is not implied by a successful build. VS Code Copilot workspace MCP setup writes `.mcp.json`; enable the Copilot workspace-root MCP configuration setting for the workspace file to be loaded. The personal config is the default for all workspaces.

## Optional browser capture

Normal setup installs only the shared MCP runtime. Vexolith's reference-capture tools need Playwright and Chromium, which are larger optional downloads:

```bash
vexolith setup --with-browser
```

Without the browser package, the main design, research planning, motion, Three.js architecture, validation and MCP workflows remain available; browser capture reports that the optional dependency is missing.

## What the installer changes

Global installs are stored under:
- Skill: `~/.agents/skills/vexolith` (plus Claude Code, Cursor, Cline and VS Code Copilot native paths)
- MCP runtime: `~/.vexolith/runtime`
- Installer metadata: `~/.vexolith/.vexolith-install.json`

The installer backs up existing JSON/JSONC config files before editing them. Backups are stored outside the project at `~/.vexolith/backups/` and are intentionally retained after uninstall. It adds or updates only the named `vexolith` MCP entry; unrelated servers are kept. Rewriting JSONC to JSON preserves data entries but normalizes formatting and removes comments; the backup retains the original file. If a different server already uses the name `vexolith`, setup stops instead of overwriting it. Cline's `autoApprove` remains empty. `CLINE_DIR` relocates Cline's global configuration root and native Skill directory together; `CLINE_MCP_SETTINGS_PATH` and `CLINE_DATA_DIR` override the MCP settings file and data directory independently.

The doctor starts the installed MCP server, performs an initialize + tools/list handshake, and checks that all 47 tools—including canonical subvertical resolution, the Business Visual DNA lifecycle, versioned creative-direction approval, rendered-design conformance, isolated benchmark evidence, motion intelligence and Three.js recommendations—are available. Project records created by Vexolith 2.4 are migrated from schema v1 to v2 on first read; the migration preserves completed work while aligning the phase order with the 11-phase skill workflow. For release evaluation, a visual website/product cannot mark `threeDScene` not applicable. A non-visual artifact must set `deliverableType: "non_visual"` and supply `nonVisualReason`.

Project-scope Codex setup writes a clearly marked block to `.codex/config.toml`; Claude Code and Gemini CLI use their project scopes, while hosts without a safe project-level MCP route are left for manual configuration. Project-scope host config points to the shared runtime in the current user's home directory and is therefore machine-specific: do not commit those generated MCP entries for team use. Add the relevant config file to `.git/info/exclude` or `.gitignore`, or use global scope for personal installations. Project uninstall removes only project files/configuration and deliberately retains the shared user runtime. Global uninstall removes the managed user runtime. Uninstall removes only directories containing a Vexolith ownership marker. It leaves unmarked files and unknown MCP entries untouched. CLI-managed host entries may display their explicit provider removal command rather than deleting an entry the installer cannot independently verify.

## Scope and limitations

- This local installer supports hosts that can load Agent Skills, local STDIO MCP, or both. A host without either capability needs its own plugin/extension adapter.
- ChatGPT web's public MCP connectors require a hosted remote HTTPS MCP service. This local STDIO installer does not host, authenticate, or publish that remote service.
- Installing a native bundle or local adapter does not mean the provider has officially approved Vexolith for its marketplace.
- For unsupported agents, copy `SKILL.md` plus the `knowledge/` folder into that host's Agent Skills directory and add the local STDIO server using the host's MCP settings.
- The installer requires Node.js 20+, npm and Git. `--force` first copies an unmarked conflicting install path to `~/.vexolith/backups/` and only then replaces it; the original data is preserved outside the project. Browser capture is optional; core MCP tools do not require Chromium.
