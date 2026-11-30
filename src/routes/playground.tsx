import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Award, Flame, Loader2 } from "lucide-react";
import { AI_TOOLS, AI_TOOL_IDS, type AiToolId } from "../lib/ai-tools";
import { runAiTool } from "../lib/ai.functions";

export const Route = createFileRoute("/playground")({
  head: () => ({
    meta: [
      { title: "AI Playground — Build It Real" },
      { name: "description", content: "Five low-cost Launch Day AI assistants for ideas, research, specs, concepts and plans." },
      { property: "og:title", content: "AI Playground — Build It Real" },
      { property: "og:description", content: "Five low-cost Launch Day AI assistants." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Playground,
});

const milestones = ["Pick a problem", "Research it", "Write the spec", "Build v1", "Demo day"];

function Playground() {
  const [tool, setTool] = useState<AiToolId>("idea");
  const [input, setInput] = useState("");
  const run = useServerFn(runAiTool);
  const m = useMutation({ mutationFn: run });
  const meta = AI_TOOLS[tool];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="font-mono text-xs uppercase tracking-widest text-signal">Launch-Day AI</p>
      <h1 className="mt-2 text-4xl font-bold">AI Playground</h1>
      <div className="mt-8 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="flex gap-2 overflow-x-auto lg:flex-col">
          {AI_TOOL_IDS.map((id) => (
            <button
              key={id}
              onClick={() => { setTool(id); m.reset(); }}
              className={`shrink-0 border p-3 text-left ${tool === id ? "border-ink bg-ink text-ink-foreground" : "border-border bg-card hover:border-foreground"}`}
            >
              <span className="block text-sm font-semibold">{AI_TOOLS[id].name}</span>
              <span className="block text-xs opacity-70">{AI_TOOLS[id].free ? "Free tier" : "1 credit"}</span>
            </button>
          ))}
        </div>
        <div className="border border-border bg-card p-6">
          <h2 className="text-xl font-bold">{meta.name}</h2>
          <p className="text-sm text-muted-foreground">{meta.tagline}</p>
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => { e.preventDefault(); if (input.trim()) m.mutate({ data: { tool, input } }); }}
          >
            <label htmlFor="ai-input" className="sr-only">Your prompt</label>
            <textarea
              id="ai-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={meta.placeholder}
              rows={4}
              className="w-full border border-input bg-background p-3 text-sm outline-hidden focus:border-signal"
            />
            <button disabled={m.isPending || !input.trim()} className="inline-flex items-center gap-2 bg-signal px-5 py-2 font-semibold text-signal-foreground disabled:opacity-50">
              {m.isPending && <Loader2 className="size-4 animate-spin" />} Generate
            </button>
          </form>
          {m.isError && <p className="mt-4 text-sm text-destructive">Something went wrong. Please try again.</p>}
          {m.data && (
            <div className="mt-6 border-t border-border pt-4">
              <p className="mb-2 font-mono text-[11px] uppercase text-muted-foreground">
                {m.data.source === "ai" ? "AI response" : "Demo response (AI offline)"}
              </p>
              <div className="whitespace-pre-wrap text-sm leading-relaxed">{m.data.text.replace(/\*\*/g, "").replace(/^#+\s*/gm, "")}</div>
            </div>
          )}
        </div>
      </div>

      <section className="mt-16 grid gap-6 lg:grid-cols-3">
        <div className="border border-border bg-card p-6 lg:col-span-2">
          <h2 className="text-xl font-bold">Project Workspace</h2>
          <p className="text-sm text-muted-foreground">Solar night-study lamp · Energy</p>
          <ol className="mt-6 space-y-3">
            {milestones.map((s, i) => (
              <li key={s} className="flex items-center gap-3 text-sm">
                <span className={`grid size-6 place-items-center font-mono text-xs ${i < 2 ? "bg-signal text-signal-foreground" : "border border-border"}`}>{i + 1}</span>
                <span className={i < 2 ? "line-through opacity-60" : ""}>{s}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="space-y-6">
          <div className="border border-border bg-card p-6">
            <Flame className="size-6 text-signal" />
            <p className="mt-2 text-3xl font-bold">12-day streak</p>
            <div className="mt-3 flex gap-1">
              {Array.from({ length: 14 }, (_, i) => (
                <span key={i} className={`h-6 flex-1 ${i < 12 ? "bg-signal" : "bg-muted"}`} />
              ))}
            </div>
          </div>
          <div className="border-2 border-ink bg-accent p-6">
            <Award className="size-6" />
            <p className="mt-2 font-bold">Certificate preview</p>
            <p className="text-sm text-muted-foreground">Unlocks after Demo day — verified builder credential.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
