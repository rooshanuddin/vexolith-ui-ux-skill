import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "vexolith",
  async setup(ctx) {
    await ctx.command.transform((editor) => {
      editor.add({
        name: "vexolith",
        description: "Start a Vexolith evidence-led design-engineering workflow",
        execute: async ({ sessionID, prompt, delivery }) => {
          await ctx.session.prompt({
            ...prompt,
            sessionID,
            text: [
              "Use the Vexolith design-engineering skill for this task.",
              "First inspect skills/vexolith/SKILL.md and the current repository.",
              "Use the Vexolith MCP server if it is configured and available.",
              "Respect project state, evidence, validation and release contracts.",
              "",
              prompt.text,
            ].join("\n"),
            delivery,
          })
        },
      })
    })
  },
})
