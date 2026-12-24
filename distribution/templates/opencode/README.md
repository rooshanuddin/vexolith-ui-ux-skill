# Vexolith OpenCode plugin

The native OpenCode plugin bundles and registers Vexolith as a native OpenCode Skill through `ctx.skill.transform`, and also exposes the `/vexolith` command. Its native Skill ID is `vexolith-opencode`, distinct from the canonical `vexolith` Skill installed into `.agents/skills` by the universal installer, so both routes can coexist without a duplicate-ID collision. The registered Skill is automatically discoverable by OpenCode; the command remains available for explicit workflow activation.
The shared Vexolith MCP server is a separate local process and must be configured separately
when you want the 36 MCP tools.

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
- `LICENSE`

The package manifest's `files` allowlist includes the generated `skills/` directory.
The plugin resolves SKILL.md relative to its own installed package path, not the user's
working directory. Do not publish if the dry-run listing omits the skill or knowledge files.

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

Then restart OpenCode. Confirm that Vexolith appears in the native Skills list and that `/vexolith` is available for explicit activation. Verify the native Skill loads the complete Business Visual DNA, category matrix, experience archetypes, motion system and Three.js scene policy.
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
