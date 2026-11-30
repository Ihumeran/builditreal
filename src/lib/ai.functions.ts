import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { AI_TOOL_IDS } from "./ai-tools";
import { SYSTEM_PROMPTS, friendlyAiError } from "./ai.server";

export const runAiTool = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ tool: z.enum(AI_TOOL_IDS), input: z.string().min(1).max(4000) }).parse(d),
  )
  .handler(async ({ data }): Promise<{ text: string } | { error: string }> => {
    try {
      const { streamResponse } = await import("@lovable.dev/ai-gateway");
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions: SYSTEM_PROMPTS[data.tool],
        input: data.input,
      });
      let text = "";
      for await (const ev of stream) {
        if (ev.type === "response.output_text.delta") text += ev.delta;
      }
      if (!text.trim()) throw new Error("empty response");
      return { text };
    } catch (err) {
      console.error("AI tool failed", err);
      return { error: friendlyAiError(err) };
    }
  });
