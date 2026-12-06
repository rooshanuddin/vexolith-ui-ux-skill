# Cross-Harness Skill Federation

**Unique to vexolith-ui-ux-skill.** Install the skill once, and it federates across ALL your agent harnesses simultaneously.

## What is federation?

When you install vexolith-ui-ux-skill in one harness (e.g. Claude Code), the MCP server's federation registry records it. If you later install it in OpenCode, Codex, Cursor, Qwen Code, DeepSeek, Antigravity, or ChatGPT, each registration is tracked in the same registry.

Call `vexolith.federation.status` via MCP to see which harnesses have the skill active and how many skills/MCP tools each has registered.

## How it works

1. **Install once:** Run `node scripts/install.js all` or `make install` to install to all harnesses at once.
2. **Each harness registers:** When a harness starts the MCP server, it calls `registerHarness()` with its ID and name.
3. **Federation status:** Query `vexolith.federation.status` to see the full cross-harness picture.
4. **Design Genome federation:** Design genomes created in one harness are available to all harnesses sharing the same MCP server instance (local file store can be shared via a common path).

## Federation status example

```
# Vexolith Federation Status

**Version:** 1.0.0
**Harnesses registered:** 4
**Skills federated:** 1

- Claude Code (claude-code): 1 skills, 11 MCP tools, installed 2026-12-06T...
- OpenCode (opencode): 1 skills, 11 MCP tools, installed 2026-12-06T...
- Codex CLI (codex): 1 skills, 11 MCP tools, installed 2026-12-06T...
- Cursor (cursor): 1 skills, 11 MCP tools, installed 2026-12-06T...
```

## Design Genome federation

The Design Genome Engine stores genomes in memory per MCP server session. If you run a shared MCP server (deployed to a public endpoint), all harnesses connecting to it see the same genomes — mutate a design in Claude Code, breed it in Cursor, audit it in OpenCode.

### Shared MCP server deployment

Deploy `mcp-server/index.js` to any Node.js host (Vercel, Railway, fly.io, etc.), then configure each harness to point to the same URL:

```json
{
  "mcpServers": {
    "vexolith": {
      "command": "node",
      "args": ["https://your-deployed-vexolith-mcp-server.com/mcp"]
    }
  }
}
```

All harnesses then share one genome store — true cross-harness design evolution.
