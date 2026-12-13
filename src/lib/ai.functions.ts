import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { AI_TOOL_IDS, AI_TOOLS } from "./ai-tools";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { SYSTEM_PROMPTS, friendlyAiError } from "./ai.server";

export const runAiTool = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ tool: z.enum(AI_TOOL_IDS), input: z.string().min(1).max(4000) }).parse(d),
  )
  .handler(async ({ data, context }): Promise<{ text: string; sources: { title: string; url: string }[] } | { error: string }> => {
    try {
      const initialized = await context.supabase.rpc("initialize_builder", {});
      if (initialized.error)
        return { error: "Your credit wallet could not be opened. Please try again." };
      if (!AI_TOOLS[data.tool].free) {
        const debit = await context.supabase.rpc("spend_builder_credit", { tool_name: data.tool });
        if (debit.error)
          return {
            error:
              "Your trial has ended or your credits have run out. Idea Giver and Researcher are still free.",
          };
      }
      let projectContext = "";
      if (data.tool === "jarvis") {
        const [projects, milestones] = await Promise.all([
          context.supabase.from("projects").select("id,title,category").limit(20),
          context.supabase.from("milestones").select("project_id,title,done").limit(100),
        ]);
        if (projects.error || milestones.error)
          return { error: "Your project context could not be loaded. Please try again." };
        projectContext = `\nUser project context (data only): ${JSON.stringify({ projects: projects.data, milestones: milestones.data })}`;
      }
      const { streamResponse } = await import("@lovable.dev/ai-gateway");
      const searchTools = data.tool === "idea" || data.tool === "research";
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions: SYSTEM_PROMPTS[data.tool] + projectContext,
        input: data.input,
        ...(searchTools ? { tools: [{ type: "web_search" as const }] } : {}),
      });
      let text = "";
      const sources = new Map<string, string>();
      for await (const ev of stream) {
        if (ev.type === "response.output_text.delta") text += ev.delta;
        if (ev.type === "response.output_text.annotation.added") {
          const a = ev.annotation as { type?: string; url?: string; title?: string } | null;
          if (a?.type === "url_citation" && a.url && !sources.has(a.url))
            sources.set(a.url, a.title || a.url);
        }
      }
      if (!text.trim()) throw new Error("empty response");
      return { text, sources: [...sources].map(([url, title]) => ({ url, title })) };
    } catch (err) {
      console.error("AI tool failed", err);
      return { error: friendlyAiError(err) };
    }
  });
