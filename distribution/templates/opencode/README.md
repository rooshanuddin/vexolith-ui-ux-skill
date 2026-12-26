# Vexolith OpenCode plugin

The native OpenCode plugin bundles and registers Vexolith as a native OpenCode Skill through `ctx.skill.transform`, and also exposes the `/vexolith` command. Its native Skill ID is `vexolith-opencode`, distinct from the canonical `vexolith` Skill installed into `.agents/skills` by the universal installer, so both routes can coexist without a duplicate-ID collision. The registered Skill is automatically discoverable by OpenCode; the command remains available for explicit workflow activation.
The shared Vexolith MCP server is a separate local process and must be configured separately
when you want the 47 MCP tools.

## Build the publishable package

Run these commands from a fresh clone of the Vexolith repository:

```bash
npm run build:plugins
cd .dist/plugins/opencode
npm pack --dry-run
```

Before publishing, verify that the package preview contains:
- `src/index.ts`
- `skills/vexolith-opencode/SKILL.md`
- `skills/vexolith-opencode/knowledge/business-visual-dna/`
- `skills/vexolith-opencode/knowledge/motion/`
- `skills/vexolith-opencode/knowledge/3d/`
- `skills/vexolith-opencode/knowledge/design-workflow/`
- `LICENSE`

The package manifest's `files` allowlist includes the generated `skills/` directory.
The plugin resolves SKILL.md relative to its own installed package path, not the user's
working directory. Do not publish if the dry-run listing omits the skill or knowledge files.

## Test locally before npm publication

Use this route for the restaurant acceptance test while the plugin is not yet published. It keeps
the test host project separate from the Vexolith checkout and does not modify the maintainer's
global OpenCode configuration.

1. Clone the exact review branch containing the installer and native plugin:

```bash
git clone --branch feat/design-workflow-governance --single-branch https://github.com/rooshanuddin/vexolith-ui-ux-skill.git vexolith
cd vexolith
npm ci
npm ci --prefix mcp-server
npm run build:plugins
```

2. Install the generated local plugin's dependencies. OpenCode does not install dependencies
   for a configured local plugin directory, so this step is required:

```bash
cd .dist/plugins/opencode
npm install --no-audit --no-fund
cd ../../..
```

3. Create a new empty demo project and install the canonical Agent Skill plus a project-scoped
   OpenCode MCP entry. The shared MCP runtime and dependencies are installed once under the user's
   `~/.vexolith/runtime` directory. Run the installer from the demo project so the Skill/MCP host
   entry use project scope:

```bash
mkdir ../opencode-restaurant-acceptance
cd ../opencode-restaurant-acceptance
node ../vexolith/scripts/cli.js setup --agent opencode --scope project
node ../vexolith/scripts/cli.js doctor --scope project
```

The doctor must confirm the canonical Skill, shared user runtime, MCP SDK dependency and
project-scoped OpenCode MCP attachment. A passing doctor is necessary but does not prove the native plugin loaded.

4. Merge the following top-level `plugins` entry into the project's generated `opencode.json`,
   keeping the existing `mcp.servers.vexolith` entry. Use the absolute path to the generated
   plugin directory, with forward slashes:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["/ABSOLUTE/PATH/TO/vexolith/.dist/plugins/opencode"],
  "mcp": {
    "servers": {
      "vexolith": {
        "type": "local",
        "command": ["node", "/ABSOLUTE/PATH/TO/USER_HOME/.vexolith/runtime/mcp-server/index.js"]
      }
    }
  }
}
```

The sample illustrates the merged shape only. `USER_HOME` is the operating-system user's home
directory containing the globally shared `.vexolith/runtime` installation. Preserve the actual MCP
command written by the installer; do not replace it with the illustrative path above. OpenCode accepts configured local
plugin directories in the top-level `plugins` array. See
https://opencode.ai/docs/plugins for current path and reload behavior.

5. Fully restart OpenCode in the demo project. Verify all three components separately:

- Canonical Skill: `.agents/skills/vexolith/SKILL.md` exists and its knowledge tree is present.
- Shared MCP: OpenCode reports the `vexolith` MCP server connected; call a harmless read-only tool
  such as `vexolith.design.catalog`; also confirm OpenCode's MCP tool list exposes all 47 Vexolith tools.
- Native plugin: OpenCode loads the local plugin package, registers the native Skill and exposes
  the `/vexolith` command. Inspect OpenCode startup logs if it does not appear.

Start a **new OpenCode session** after all three checks pass. Do not test the build in the session
that performed installation. The project-scoped installer files and isolated demo project should
be discarded and recreated for every independent model run.

This pre-publication path tests the source branch and generated local package. It is not proof that
the published npm package or any marketplace listing works. The release-level test below must be
run again against the exact published package version.

## Publish (maintainer action)

The npm scope must be owned or granted to the publisher account first. Check package ownership,
version availability and npm authentication before publishing. The repository root is an
internal/private workspace package; publish only the generated OpenCode package from this
directory, never the root project.

```bash
npm publish --access public --tag alpha
```

Publishing requires the maintainer's npm credentials. A successful local build or Git commit
does not publish the package and does not mean OpenCode has installed or tested it.

## Install in OpenCode after npm publication

Once the package is visible in the npm registry:

```bash
opencode plugin add @vexolith/opencode-plugin@alpha
opencode plugin list
```

Then restart OpenCode. Confirm that Vexolith appears in the native Skills list and that `/vexolith` is available for explicit activation. Verify the native Skill loads the complete Business Visual DNA, 20-category playbooks, experience archetypes, Design Brain workflow, motion system and task-selected visual-medium policy.
Use `opencode plugin check` to verify package update status.

## Connect the Vexolith MCP server

The plugin targets OpenCode's documented `@opencode/plugin` server API and should be tested against the OpenCode version used for the demo. The npm plugin and MCP server are separate components. To expose the MCP tools, clone the
repository on the machine running OpenCode, install the MCP server's dependencies, and add
the local server entry from `opencode.jsonc` with its command path changed to the absolute
path of that checkout:

```bash
git clone https://github.com/rooshanuddin/vexolith-ui-ux-skill.git
cd vexolith-ui-ux-skill
npm ci --prefix mcp-server
```

Example project/global OpenCode config:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "vexolith": {
        "type": "local",
        "command": ["node", "/ABSOLUTE/PATH/vexolith-ui-ux-skill/mcp-server/index.js"]
      }
    }
  }
}
```

Do not claim the MCP tools are connected until OpenCode reports the server ready and can call
a harmless read-only Vexolith tool. Local MCP access is not a public remote connector or
marketplace listing.
