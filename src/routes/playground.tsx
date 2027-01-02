import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AI_TOOLS, AI_TOOL_IDS, type AiToolId } from "../lib/ai-tools";
import { runAiTool } from "../lib/ai.functions";

export const Route = createFileRoute("/playground")({
  head: () => ({
    meta: [
      { title: "AI Playground — Build It Real" },
      {
        name: "description",
        content:
          "Five low-cost Launch Day AI assistants for ideas, research, specs, concepts and plans.",
      },
      { property: "og:title", content: "AI Playground — Build It Real" },
      { property: "og:description", content: "Five low-cost Launch Day AI assistants." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Playground,
});

function Playground() {
  const [tool, setTool] = useState<AiToolId>("idea");
  const [input, setInput] = useState("");
  const run = useServerFn(runAiTool);
  const m = useMutation({ mutationFn: run });
  const meta = AI_TOOLS[tool];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="font-mono text-xs uppercase tracking-widest text-signal">Launch-Day AI</p>
      <h1 className="mt-2 text-4xl font-bold">AI Suite</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Sign in to use live assistants. Idea Giver and Researcher are free with a fair-use daily
        limit; the other tools use 1 trial credit per attempt. Failed attempts are refunded — you'll
        never be charged for an answer you didn't get.
      </p>
      <div className="mt-8 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="flex gap-2 overflow-x-auto lg:flex-col">
          {AI_TOOL_IDS.map((id) => (
            <Button
              key={id}
              onClick={() => {
                setTool(id);
                m.reset();
              }}
              variant={tool === id ? "default" : "outline"}
              className="h-auto shrink-0 flex-col items-start whitespace-normal p-3 text-left"
            >
              <span className="block text-sm font-semibold">{AI_TOOLS[id].name}</span>
              <span className="block text-xs opacity-70">
                {AI_TOOLS[id].free ? "Free tier" : "1 credit"}
              </span>
            </Button>
          ))}
        </div>
        <div className="border border-border bg-card p-6">
          <h2 className="text-xl font-bold">{meta.name}</h2>
          <p className="text-sm text-muted-foreground">{meta.tagline}</p>
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (input.trim()) m.mutate({ data: { tool, input } });
            }}
          >
            <label htmlFor="ai-input" className="sr-only">
              Your prompt
            </label>
            <textarea
              id="ai-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={meta.placeholder}
              rows={4}
              maxLength={4000}
              className="w-full border border-input bg-background p-3 text-sm outline-hidden focus:border-signal"
            />
            <Button disabled={m.isPending || !input.trim()}>
              {m.isPending && <Loader2 className="size-4 animate-spin" />} Generate
            </Button>
          </form>
          {m.isError && (
            <p className="mt-4 text-sm text-destructive">
              {m.error?.message?.includes("Unauthorized") || m.error?.message?.includes("Sign in")
                ? "Sign in before generating an answer. "
                : "Something went wrong generating that answer. "}
              <Link to="/auth" className="underline">
                Open sign in
              </Link>
            </p>
          )}
          {m.data && "error" in m.data && (
            <p className="mt-4 text-sm text-destructive">{m.data.error}</p>
          )}
          {m.data && "text" in m.data && (
            <div className="mt-6 border-t border-border pt-4">
              <p className="mb-2 font-mono text-[11px] uppercase text-muted-foreground">
                AI response
              </p>
              <div className="whitespace-pre-wrap text-sm leading-relaxed">
                {m.data.text.replace(/\*\*/g, "").replace(/^#+\s*/gm, "")}
              </div>
              {m.data.sources.length > 0 && (
                <div className="mt-4 border-t border-border pt-3">
                  <p className="mb-2 font-mono text-[11px] uppercase text-muted-foreground">
                    Sources
                  </p>
                  <ol className="list-decimal space-y-1 pl-5 text-sm">
                    {m.data.sources.map((s) => (
                      <li key={s.url} className="min-w-0 break-words">
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-signal underline"
                        >
                          {s.title}
                        </a>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <section className="mt-16 flex flex-col items-start gap-4 border-2 border-ink bg-accent p-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold">Turn ideas into a tracked project</h2>
          <p className="text-sm text-muted-foreground">
            Save milestones, build a daily streak and earn certificates in your workspace.
          </p>
        </div>
        <Link
          to="/workspace"
          className="shrink-0 bg-ink px-5 py-2 font-semibold text-ink-foreground hover:bg-signal"
        >
          Open my workspace
        </Link>
      </section>
    </div>
  );
}
