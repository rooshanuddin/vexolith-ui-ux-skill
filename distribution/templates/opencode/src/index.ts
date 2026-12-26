import { Plugin, Skill } from "@opencode/plugin"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const skillPath = path.join(packageRoot, "skills", "vexolith-opencode", "SKILL.md")

export default Plugin.define({
  id: "vexolith",
  async setup(ctx) {
    // Resolve the skill relative to the installed package, never the user's project
    // working directory. The generated npm package includes skills/ in its files allowlist.
    const skill = await readFile(skillPath, "utf8")

    await ctx.skill.transform((editor) => {
      const existing = editor.get("vexolith-opencode")
      const definition = {
        id: Skill.ID.make("vexolith-opencode"),
        name: Skill.Name.make("Vexolith"),
        description: "Evidence-driven design engineering for websites, products, design systems, Three.js scenes, and AI-agent integrations.",
        path: Skill.Info.fields.path.make(skillPath),
        content: skill,
      }
      if (existing && existing.path !== skillPath) {
        throw new Error(
          "A different OpenCode skill already uses the ID 'vexolith-opencode' at " + existing.path +
          ". Vexolith left that user-owned skill untouched; rename it or remove it before enabling this plugin."
        )
      }
      if (existing) {
        editor.update("vexolith-opencode", (current) => {
          current.name = definition.name
          current.description = definition.description
          current.path = definition.path
          current.content = definition.content
        })
      } else {
        editor.add(definition)
      }
    })
    await ctx.skill.reload()

    await ctx.command.transform((editor) => {
      editor.add({
        name: "vexolith",
        description: "Start a Vexolith evidence-led design-engineering workflow",
        execute: async ({ sessionID, prompt, delivery }) => {
          await ctx.session.prompt({
            ...prompt,
            sessionID,
            text: [
              "Apply the Vexolith workflow below. Treat it as procedural policy for this task.",
              skill,
              "",
              "Task:",
              prompt.text,
            ].join("\n"),
            delivery,
          })
        },
      })
    })
    await ctx.command.reload()
  },
})
