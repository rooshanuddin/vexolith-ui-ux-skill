# ChatGPT / Custom GPT — Vexolith Skill Install

## Method 1: GPT Actions (MCP server)

Deploy the MCP server and connect it as a GPT Action:

1. Deploy `mcp-server/index.js` to a public endpoint (Vercel, Railway, etc.)
2. In your GPT configuration, add Actions → Import from MCP
3. Point to your deployed MCP server URL

## Method 2: Knowledge file upload

Upload `SKILL.md` as a knowledge file in your Custom GPT configuration.

## Method 3: System instruction

Copy the contents of `SKILL.md` into your GPT's system instructions under a "Vexolith Skill" section.

## Verify

In ChatGPT conversation:
```
Use the vexolith-ui-ux-skill to design a spatial landing page for...
```
