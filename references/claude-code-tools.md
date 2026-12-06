# Claude Code Tool Adaptations

When running Vexolith inside Claude Code, prefer these native tools over generic equivalents:

| Vexolith action | Claude Code tool | Notes |
|-----------------|------------------|-------|
| Read project structure | `Read`, `Glob`, `Grep` | Inspect existing codebase before proposing replacements |
| Write skill/config files | `Write`, `Edit` | Create SKILL.md, plugin.json, MCP config |
| Run validation scripts | `Bash` | Execute `node scripts/validate-skill.js` |
| Check Three.js version | `Bash` | `npm list three` or check `package.json` |
| Inspect GLB/3D assets | `Bash` | `gltf-transform inspect model.glb` |

## Installation in Claude Code

```bash
/plugin marketplace add vexolith/vexolith-ui-ux-skill
/plugin install vexolith-ui-ux-skill@vexolith-ui-ux-skill
```

Then invoke the skill by name: `/skill vexolith-ui-ux-skill` or reference it in your prompt.
