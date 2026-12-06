# Claude Code — Vexolith Skill Install

## Method 1: Plugin Marketplace (recommended)

```bash
# Add the Vexolith marketplace
/plugin marketplace add vexolith/vexolith-ui-ux-skill

# Install the skill
/plugin install vexolith-ui-ux-skill@vexolith-ui-ux-skill
```

## Method 2: Direct SKILL.md copy

```powershell
# Windows PowerShell
Copy-Item SKILL.md "$env:USERPROFILE\.claude\skills\vexolith-ui-ux-skill\SKILL.md"

# macOS / Linux
cp SKILL.md ~/.claude/skills/vexolith-ui-ux-skill/SKILL.md
```

## Method 3: Local plugin directory

```bash
# Copy the .claude-plugin folder into your Claude Code config
cp -r .claude-plugin ~/.claude/plugins/vexolith-ui-ux-skill
```

## Verify

```bash
/plugin list
# Should show vexolith-ui-ux-skill as installed
```

Then invoke in conversation:
```
/skill vexolith-ui-ux-skill
```
