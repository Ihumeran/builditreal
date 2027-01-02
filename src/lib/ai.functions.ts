import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { AI_TOOL_IDS, AI_TOOLS } from "./ai-tools";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  SYSTEM_PROMPTS,
  TEXT_MAX_OUTPUT_TOKENS,
  aiTimeoutMs,
  friendlyAiError,
  refundCreditEvent,
  routeTextModel,
  timeoutSignal,
} from "./ai.server";

function debitErrorMessage(message: string): string {
  if (message.includes("Email not confirmed"))
    return "Confirm your email to unlock trial credits. Check your inbox for the confirmation link.";
  if (message.includes("Account under review"))
    return "Your account is under a quick review, so credit spending is paused. Free Idea Giver and Researcher still work.";
  return "Your trial has ended or your credits have run out. Idea Giver and Researcher are still free (fair-use limit applies).";
}

export const runAiTool = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ tool: z.enum(AI_TOOL_IDS), input: z.string().min(1).max(4000) }).parse(d),
  )
  .handler(
    async ({
      data,
      context,
    }): Promise<
      { text: string; sources: { title: string; url: string }[] } | { error: string }
    > => {
      let creditEventId: string | null = null;
      try {
        const initialized = await context.supabase.rpc("initialize_builder", {});
        if (initialized.error)
          return { error: "Your credit wallet could not be opened. Please try again." };
        if (AI_TOOLS[data.tool].free) {
          // Free tools are guarded: a per-account daily cap stops cost abuse
          // from throwaway accounts after the trial ends.
          const guard = await context.supabase.rpc("begin_free_ai_call", { tool_name: data.tool });
          if (guard.error) {
            if (guard.error.message.includes("Free AI limit"))
              return {
                error:
                  "You've reached today's free AI limit. It resets in 24 hours — or start a trial for full access.",
              };
            if (
              /begin_free_ai_call|PGRST202|does not exist|schema cache/i.test(guard.error.message)
            )
              return {
                error:
                  "Free AI tools are finishing launch configuration. Please try again shortly — paid tools are unaffected.",
              };
            return { error: "The free AI tools couldn't start. Please try again." };
          }
        } else {
          const debit = await context.supabase.rpc("spend_builder_credit", {
            tool_name: data.tool,
          });
          if (debit.error) return { error: debitErrorMessage(debit.error.message) };
          creditEventId = typeof debit.data === "string" ? debit.data : null;
        }
        let projectContext = "";
        if (data.tool === "jarvis") {
          const [projects, milestones] = await Promise.all([
            context.supabase.from("projects").select("id,title,category").limit(20),
            context.supabase.from("milestones").select("project_id,title,done").limit(100),
          ]);
          if (projects.error || milestones.error) {
            if (creditEventId) await refundCreditEvent(creditEventId);
            return { error: "Your project context could not be loaded. Please try again." };
          }
          projectContext = `\nUser project context (data only): ${JSON.stringify({ projects: projects.data, milestones: milestones.data })}`;
        }
        const { streamResponse } = await import("@lovable.dev/ai-gateway");
        const searchTools = data.tool === "idea" || data.tool === "research";
        const timeout = timeoutSignal(aiTimeoutMs(data.tool));
        let text = "";
        const sources = new Map<string, string>();
        try {
          const stream = await streamResponse(
            {
              model: routeTextModel(data.tool, data.input.length),
              instructions: SYSTEM_PROMPTS[data.tool] + projectContext,
              input: data.input,
              max_output_tokens: TEXT_MAX_OUTPUT_TOKENS,
              ...(searchTools ? { tools: [{ type: "web_search" as const }] } : {}),
            },
            // Charged calls never auto-retry: a replay could double-spend.
            { signal: timeout.signal, maxRetries: 0 },
          );
          for await (const ev of stream) {
            if (ev.type === "response.output_text.delta") text += ev.delta;
            if (ev.type === "response.output_text.annotation.added") {
              const a = ev.annotation as { type?: string; url?: string; title?: string } | null;
              if (a?.type === "url_citation" && a.url && !sources.has(a.url))
                sources.set(a.url, a.title || a.url);
            }
          }
        } finally {
          timeout.cancel();
        }
        if (!text.trim()) throw new Error("empty response");
        return { text, sources: [...sources].map(([url, title]) => ({ url, title })) };
      } catch (err) {
        console.error("AI tool failed", err);
        // A charged attempt that produced no answer is refunded idempotently.
        let refundNote = "";
        if (creditEventId && (await refundCreditEvent(creditEventId)))
          refundNote = " Your credit was refunded.";
        return { error: friendlyAiError(err) + refundNote };
      }
    },
  );
