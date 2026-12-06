# Harness Capability Matrix

This document lists what each agent harness supports for the vexolith-ui-ux-skill,
including installation routes, component availability, and known limits.

## Overview

| Harness | Skill File | Plugin | MCP Server | Marketplace | Auto-detect |
|---------|-----------|--------|------------|-------------|-------------|
| Claude Code | ✅ | ✅ | ✅ | ✅ | ✅ |
| OpenCode | ✅ | ❌ | ✅ | ❌ | ✅ |
| Codex CLI | ✅ | ✅ | ✅ | ❌ | ✅ |
| Cursor | ✅ | ✅ | ✅ | ✅ | ✅ |
| Qwen Code | ✅ | ❌ | ✅ | ❌ | ✅ |
| DeepSeek Harness | ✅ | ❌ | ✅ | ❌ | ✅ |
| Antigravity CLI | ✅ | ✅ | ✅ | ❌ | ✅ |
| ChatGPT / GPT | ✅ (knowledge) | ❌ | ✅ (Actions) | ❌ | ❌ |
| Generic / Any | ✅ | ❌ | ✅ | ❌ | ❌ |

Legend: ✅ Supported, ❌ Not natively supported (use MCP fallback)

---

## Claude Code

**Installation routes:**
1. Plugin marketplace: `/plugin marketplace add vexolith/vexolith-ui-ux-skill` then `/plugin install vexolith-ui-ux-skill@vexolith-ui-ux-skill`
2. Direct: copy `SKILL.md` to `~/.claude/skills/vexolith-ui-ux-skill/`
3. Plugin directory: copy `.claude-plugin/` to `~/.claude/plugins/vexolith-ui-ux-skill/`

**Components loaded:**
- Skills: `vexolith-ui-ux-skill` from `SKILL.md`
- MCP server: 7 tools (`vexolith.strategy`, `vexolith.reference`, `vexolith.architecture`, `vexolith.tokens`, `vexolith.scene`, `vexolith.audit`, `vexolith.role-map`)
- Plugin hooks: none

**Verify:**
```bash
claude plugin list
claude mcp list
```

---

## OpenCode

**Installation routes:**
1. Global skills: copy `SKILL.md` to `~/.config/opencode/skills/vexolith-ui-ux-skill/`
2. MCP server: add to `~/.config/opencode/opencode.json` MCP servers config

**Components loaded:**
- Skills: `vexolith-ui-ux-skill`
- MCP server: 7 tools

**Verify:**
```bash
# Skill auto-loads on OpenCode startup
# Invoke by name in conversation: vexolith-ui-ux-skill
```

---

## Codex CLI

**Installation routes:**
1. Native marketplace or generated artifacts
2. Direct: copy `SKILL.md` to `~/.codex/skills/vexolith-ui-ux-skill/`
3. MCP server: add `[mcp_servers.vexolith]` to `~/.codex/config.toml`

**Components loaded:**
- Skills: `vexolith-ui-ux-skill`
- MCP server: 7 tools

**Verify:**
```bash
codex plugin list
codex mcp list
```

---

## Cursor

**Installation routes:**
1. Plugin marketplace: search "vexolith" and click Install
2. Direct: copy `SKILL.md` to `~/.cursor/skills/vexolith-ui-ux-skill/`
3. MCP server: add to `~/.cursor/mcp.json`

**Components loaded:**
- Skills: `vexolith-ui-ux-skill`
- MCP server: 7 tools
- Project rules: none

**Verify:**
```bash
# In Cursor Agent chat:
/skill vexolith-ui-ux-skill
```

---

## Qwen Code

**Installation routes:**
1. Extension: `qwen extensions install vexolith/vexolith-ui-ux-skill`
2. Direct: copy `SKILL.md` to `~/.qwen-code/skills/vexolith-ui-ux-skill/`
3. MCP server: add to Qwen Code MCP config

**Components loaded:**
- Skills: `vexolith-ui-ux-skill`
- MCP server: 7 tools

**Verify:**
```bash
qwen extensions list
```

---

## DeepSeek Harness

**Installation routes:**
1. Skill CLI: `skills add vexolith/vexolith-ui-ux-skill --all`
2. Direct: copy `SKILL.md` to `~/.deepseek/skills/vexolith-ui-ux-skill/`
3. MCP server: add to DeepSeek harness MCP config

**Components loaded:**
- Skills: `vexolith-ui-ux-skill`
- MCP server: 7 tools

**Verify:**
```bash
# Invoke in DeepSeek harness:
/skill vexolith-ui-ux-skill
```

---

## Antigravity CLI

**Installation routes:**
1. Plugin install: `agy plugin install https://github.com/vexolith/vexolith-ui-ux-skill`
2. Direct: copy `SKILL.md` to `~/.antigravity/skills/vexolith-ui-ux-skill/`
3. MCP server: add to Antigravity MCP config

**Components loaded:**
- Skills: `vexolith-ui-ux-skill`
- MCP server: 7 tools

**Verify:**
```bash
agy plugin list
```

---

## ChatGPT / Custom GPT

**Installation routes:**
1. GPT Actions (MCP server): deploy `mcp-server/index.js` to a public endpoint, add as GPT Action
2. Knowledge file: upload `SKILL.md` as a knowledge file
3. System instruction: copy `SKILL.md` content into system instructions

**Components loaded:**
- Knowledge: `SKILL.md` content
- MCP server: 7 tools (via GPT Actions)

**Verify:**
In ChatGPT conversation:
```
Use the vexolith-ui-ux-skill to design a spatial landing page for...
```

---

## Generic / Any Agent-Skill-Compatible Harness

**Installation routes:**
1. Skill file: copy `SKILL.md` to your harness's skills directory
2. MCP server: add to your harness MCP config:
   ```json
   {
     "mcpServers": {
       "vexolith": {
         "command": "node",
         "args": ["/absolute/path/to/vexolith-ui-ux-skill/mcp-server/index.js"]
       }
     }
   }
   ```

**Components loaded:**
- Skills: `vexolith-ui-ux-skill`
- MCP server: 7 tools

---

## Unified Install (all harnesses)

```bash
# Clone
git clone https://github.com/vexolith/vexolith-ui-ux-skill.git
cd vexolith-ui-ux-skill

# Install to all harnesses
node scripts/install.js all

# Or install to a specific harness
node scripts/install.js claude-code

# Or use Makefile
make install-claude-code
make install-opencode
make doctor

# Verify
node scripts/doctor.js
# Expected: vexolith_doctor_OK
```

---

## Model Aliases

Vexolith does not specify model aliases — it works with any model your harness provides. If your harness uses model aliases (opus, sonnet, haiku, etc.), Vexolith runs with the default model.

---

## Tool Permissions

Vexolith requests these tool permissions:
- `Read` — read project files and SKILL.md
- `Write` — write skill files and project scaffolding
- `Edit` — edit project files
- `Bash` — run validation scripts, gltf-transform, npm
- `Glob` — find project files
- `Grep` — search project content

No network access is required by the skill itself. The MCP server runs locally over stdio.
