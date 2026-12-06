# vexolith-ui-ux-skill — Multi-harness Makefile
# Install the Vexolith skill into any supported agent harness.
#
# Usage:
#   make install                    # install to all detected harnesses
#   make install-claude-code        # install to Claude Code only
#   make install-opencode           # install to OpenCode only
#   make install-codex              # install to Codex CLI only
#   make install-cursor             # install to Cursor only
#   make install-qwen-code          # install to Qwen Code only
#   make install-deepseek           # install to DeepSeek Harness only
#   make install-antigravity        # install to Antigravity CLI only
#   make install-chatgpt            # install to ChatGPT / Custom GPT only
#   make install-generic            # install to generic harness
#   make doctor                     # verify installation across harnesses
#   make uninstall                  # remove from all harnesses
#   make validate                   # validate SKILL.md structure
#   make scaffold PROJECT=name      # scaffold a new project

SHELL := /bin/bash
HOME_DIR := $(HOME)
SKILL_MD := $(CURDIR)/SKILL.md
MCP_SERVER := $(CURDIR)/mcp-server/index.js
PLUGIN_DIR := $(CURDIR)/.claude-plugin

.PHONY: all install install-% uninstall doctor validate scaffold help clean

all: help

help:
	@echo "vexolith-ui-ux-skill — Multi-harness Makefile"
	@echo ""
	@echo "Install targets:"
	@echo "  make install                    Install to all harnesses"
	@echo "  make install-claude-code        Install to Claude Code"
	@echo "  make install-opencode           Install to OpenCode"
	@echo "  make install-codex              Install to Codex CLI"
	@echo "  make install-cursor             Install to Cursor"
	@echo "  make install-qwen-code          Install to Qwen Code"
	@echo "  make install-deepseek           Install to DeepSeek Harness"
	@echo "  make install-antigravity        Install to Antigravity CLI"
	@echo "  make install-chatgpt            Install to ChatGPT / Custom GPT"
	@echo "  make install-generic            Install to generic harness"
	@echo ""
	@echo "Utility targets:"
	@echo "  make doctor                     Verify installation across harnesses"
	@echo "  make validate                   Validate SKILL.md structure"
	@echo "  make scaffold PROJECT=name      Scaffold a new project"
	@echo "  make uninstall                  Remove from all harnesses"
	@echo "  make clean                      Remove generated artifacts"
	@echo "  make federation-status          Show cross-harness federation status"
	@echo "  make genome-example             Run Design Genome example"
	@echo ""
	@echo "Examples:"
	@echo "  make install-claude-code        # Claude Code only"
	@echo "  make install-opencode           # OpenCode only"
	@echo "  make doctor                     # Check all harnesses"

# ── Install to all harnesses ──────────────────────────────────────────

install: install-claude-code install-opencode install-codex install-cursor install-qwen-code install-deepseek install-antigravity install-chatgpt install-generic
	@echo ""
	@echo "✅ Installed to all harnesses."
	@echo "Invoke in any conversation: /skill vexolith-ui-ux-skill"

# ── Per-harness install targets ───────────────────────────────────────

install-claude-code:
	@echo "📦 Installing for Claude Code..."
	@mkdir -p "$(HOME_DIR)/.claude/skills/vexolith-ui-ux-skill"
	@cp $(SKILL_MD) "$(HOME_DIR)/.claude/skills/vexolith-ui-ux-skill/SKILL.md"
	@mkdir -p "$(HOME_DIR)/.claude/plugins/vexolith-ui-ux-skill"
	@cp -r $(PLUGIN_DIR)/* "$(HOME_DIR)/.claude/plugins/vexolith-ui-ux-skill/" 2>/dev/null || true
	@echo "  ✓ SKILL.md → $(HOME_DIR)/.claude/skills/vexolith-ui-ux-skill/"
	@echo "  ✓ plugin → $(HOME_DIR)/.claude/plugins/vexolith-ui-ux-skill/"

install-opencode:
	@echo "📦 Installing for OpenCode..."
	@mkdir -p "$(HOME_DIR)/.config/opencode/skills/vexolith-ui-ux-skill"
	@cp $(SKILL_MD) "$(HOME_DIR)/.config/opencode/skills/vexolith-ui-ux-skill/SKILL.md"
	@echo "  ✓ SKILL.md → $(HOME_DIR)/.config/opencode/skills/vexolith-ui-ux-skill/"

install-codex:
	@echo "📦 Installing for Codex CLI..."
	@mkdir -p "$(HOME_DIR)/.codex/skills/vexolith-ui-ux-skill"
	@cp $(SKILL_MD) "$(HOME_DIR)/.codex/skills/vexolith-ui-ux-skill/SKILL.md"
	@echo "  ✓ SKILL.md → $(HOME_DIR)/.codex/skills/vexolith-ui-ux-skill/"

install-cursor:
	@echo "📦 Installing for Cursor..."
	@mkdir -p "$(HOME_DIR)/.cursor/skills/vexolith-ui-ux-skill"
	@cp $(SKILL_MD) "$(HOME_DIR)/.cursor/skills/vexolith-ui-ux-skill/SKILL.md"
	@echo "  ✓ SKILL.md → $(HOME_DIR)/.cursor/skills/vexolith-ui-ux-skill/"

install-qwen-code:
	@echo "📦 Installing for Qwen Code..."
	@mkdir -p "$(HOME_DIR)/.qwen-code/skills/vexolith-ui-ux-skill"
	@cp $(SKILL_MD) "$(HOME_DIR)/.qwen-code/skills/vexolith-ui-ux-skill/SKILL.md"
	@echo "  ✓ SKILL.md → $(HOME_DIR)/.qwen-code/skills/vexolith-ui-ux-skill/"

install-deepseek:
	@echo "📦 Installing for DeepSeek Harness..."
	@mkdir -p "$(HOME_DIR)/.deepseek/skills/vexolith-ui-ux-skill"
	@cp $(SKILL_MD) "$(HOME_DIR)/.deepseek/skills/vexolith-ui-ux-skill/SKILL.md"
	@echo "  ✓ SKILL.md → $(HOME_DIR)/.deepseek/skills/vexolith-ui-ux-skill/"

install-antigravity:
	@echo "📦 Installing for Antigravity CLI..."
	@mkdir -p "$(HOME_DIR)/.antigravity/skills/vexolith-ui-ux-skill"
	@cp $(SKILL_MD) "$(HOME_DIR)/.antigravity/skills/vexolith-ui-ux-skill/SKILL.md"
	@echo "  ✓ SKILL.md → $(HOME_DIR)/.antigravity/skills/vexolith-ui-ux-skill/"

install-chatgpt:
	@echo "📦 Installing for ChatGPT / Custom GPT..."
	@echo "  ℹ Upload SKILL.md as a knowledge file or add to system instructions"
	@echo "  ℹ SKILL.md is at: $(SKILL_MD)"

install-generic:
	@echo "📦 Installing for generic harness..."
	@echo "  ℹ Copy SKILL.md to your harness skills directory"
	@echo "  ℹ SKILL.md is at: $(SKILL_MD)"

# ── Doctor: verify installation ───────────────────────────────────────

doctor:
	@echo "🔍 vexolith-ui-ux-skill — Installation Verification"
	@echo ""
	@node $(CURDIR)/scripts/doctor.js

# ── Federation status ─────────────────────────────────────────────────

federation-status:
	@echo "🌐 vexolith-ui-ux-skill — Cross-Harness Federation Status"
	@echo ""
	@node -e "const { Server } = require('@modelcontextprotocol/sdk'); const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio'); console.log('Federation registry logic is in mcp-server/index.js. Run: node scripts/install.js all, then call vexolith.federation.status via MCP.')" 2>/dev/null || echo "  Run: node scripts/install.js all, then use MCP tool vexolith.federation.status"

# ── Design Genome example ─────────────────────────────────────────────

genome-example:
	@echo "🧬 vexolith-ui-ux-skill — Design Genome Example"
	@echo ""
	@node -e "const { createGenome, mutateGenome, breedGenomes, scoreFitness } = require('./design-genome/engine/genome'); const g1 = createGenome('app-v1', 'App v1', { 'color.primary': '#54E1C1', 'spacing.md': '1rem', 'motion.fast': '200ms' }); const g2 = mutateGenome(g1); const g3 = breedGenomes(g1, g2, 'cross-v1'); console.log('Parent fitness:', JSON.stringify(scoreFitness(g1))); console.log('Mutant fitness:', JSON.stringify(scoreFitness(g2))); console.log('Cross fitness:', JSON.stringify(scoreFitness(g3)));"

# ── Validate SKILL.md ─────────────────────────────────────────────────

validate:
	@echo "🧪 Validating SKILL.md structure..."
	@node $(CURDIR)/scripts/validate-skill.js

# ── Scaffold a new project ────────────────────────────────────────────

scaffold:
	@if [ -z "$(PROJECT)" ]; then \
		echo "❌ Usage: make scaffold PROJECT=name"; \
		exit 1; \
	fi
	@node $(CURDIR)/scripts/scaffold-project.js $(PROJECT)

# ── Uninstall ─────────────────────────────────────────────────────────

uninstall:
	@echo "🗑️  Uninstalling vexolith-ui-ux-skill from all harnesses..."
	@rm -rf "$(HOME_DIR)/.claude/skills/vexolith-ui-ux-skill" 2>/dev/null || true
	@rm -rf "$(HOME_DIR)/.claude/plugins/vexolith-ui-ux-skill" 2>/dev/null || true
	@rm -rf "$(HOME_DIR)/.config/opencode/skills/vexolith-ui-ux-skill" 2>/dev/null || true
	@rm -rf "$(HOME_DIR)/.codex/skills/vexolith-ui-ux-skill" 2>/dev/null || true
	@rm -rf "$(HOME_DIR)/.cursor/skills/vexolith-ui-ux-skill" 2>/dev/null || true
	@rm -rf "$(HOME_DIR)/.qwen-code/skills/vexolith-ui-ux-skill" 2>/dev/null || true
	@rm -rf "$(HOME_DIR)/.deepseek/skills/vexolith-ui-ux-skill" 2>/dev/null || true
	@rm -rf "$(HOME_DIR)/.antigravity/skills/vexolith-ui-ux-skill" 2>/dev/null || true
	@echo "✅ Uninstalled from all harnesses."

# ── Clean ─────────────────────────────────────────────────────────────

clean:
	@rm -rf node_modules/ mcp-server/node_modules/ dist/ build/
	@echo "✅ Cleaned generated artifacts."
