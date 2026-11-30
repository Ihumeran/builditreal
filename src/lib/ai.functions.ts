import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { AI_TOOL_IDS } from "./ai-tools";
import { SYSTEM_PROMPTS, fallbackResponse } from "./ai.server";

export const runAiTool = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ tool: z.enum(AI_TOOL_IDS), input: z.string().min(1).max(4000) }).parse(d),
  )
  .handler(async ({ data }): Promise<{ text: string; source: "ai" | "fallback" }> => {
    if (!process.env["LOVABLE_API_KEY"]) {
      return { text: fallbackResponse(data.tool, data.input), source: "fallback" };
    }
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
      return { text, source: "ai" };
    } catch (err) {
      console.error("AI tool failed, using fallback", err);
      return { text: fallbackResponse(data.tool, data.input), source: "fallback" };
    }
  });
