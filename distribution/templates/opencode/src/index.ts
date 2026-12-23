import { Plugin } from "@opencode/plugin"
import { readFile } from "node:fs/promises"
import path from "node:path"

export default Plugin.define({
  id: "vexolith",
  async setup(ctx) {
    const skillPath = path.join(ctx.location.directory, "skills", "vexolith", "SKILL.md")
    const skill = await readFile(skillPath, "utf8").catch(() => undefined)

    await ctx.command.transform((editor) => {
      editor.add({
        name: "vexolith",
        description: "Start a Vexolith evidence-led design-engineering workflow",
        execute: async ({ sessionID, prompt, delivery }) => {
          const instruction = skill
            ? "Apply the Vexolith workflow below. Treat it as procedural policy for this task."
            : "Read skills/vexolith/SKILL.md from the installed plugin package before starting."
          await ctx.session.prompt({
            ...prompt,
            sessionID,
            text: [
              instruction,
              skill || "",
              "",
              "Task:",
              prompt.text,
            ].join("\n"),
            delivery,
          })
        },
      })
    })
  },
})
