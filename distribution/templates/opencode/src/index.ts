import { Plugin } from "@opencode/plugin"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const skillPath = path.join(packageRoot, "skills", "vexolith", "SKILL.md")

export default Plugin.define({
  id: "vexolith",
  async setup(ctx) {
    // Resolve the skill relative to the installed package, never the user's project
    // working directory. The generated npm package includes skills/ in its files allowlist.
    const skill = await readFile(skillPath, "utf8")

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
