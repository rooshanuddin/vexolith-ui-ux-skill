# Google Antigravity — Vexolith installation

Vexolith includes a native Antigravity plugin template under
`distribution/templates/antigravity/`. The generated local package is under
`.dist/plugins/antigravity/`.

## Validate the native plugin

Run the current Antigravity plugin validator against the generated package:

~~~bash
agy plugin validate .dist/plugins/antigravity --strict
~~~

Resolve every error and verify any host-specific warning against the currently installed
Antigravity version. Install the package locally and test its bundled skill and MCP server
before relying on it.

## Runtime dependencies

Node.js 20+ is required. Install runtime dependencies inside the generated package:

~~~bash
npm ci --prefix .dist/plugins/antigravity/mcp-server
npm ci --prefix .dist/plugins/antigravity/reference-engine
~~~

Install Chromium only when using public reference capture:

~~~bash
.dist/plugins/antigravity/reference-engine/node_modules/.bin/playwright install chromium
~~~

The MCP server stores project data under the plugin-managed `PLUGIN_DATA` directory. No
OAuth client secret or private credential is included in the plugin manifest.

## Marketplace submission

After the Vexolith production release has passed its evidence-backed gates, use the official
Antigravity partner intake route recorded in `distribution/submission-plan.md`. A local
plugin validation or install does not mean that Google has accepted or published a listing.
