import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { showError } from "@/lib/builder-data";
import { supabase } from "@/integrations/supabase/client";
import { clerkUserIdFromToken, getClerkToken } from "@/lib/clerk-token";
import { toast } from "sonner";

export const Route = createFileRoute("/problems")({
  head: () => ({
    meta: [
      { title: "Problems Library — Build It Real" },
      {
        name: "description",
        content: "Browse real-world problems by theme and pick one to build on.",
      },
      { property: "og:title", content: "Problems Library — Build It Real" },
      {
        property: "og:description",
        content: "Real-world problems, grouped by theme, ready to build on.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Problems,
});

function Problems() {
  const navigate = useNavigate();
  const q = useQuery({
    queryKey: ["problems"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("problems")
        .select("*")
        .order("category")
        .order("title");
      if (error) throw error;
      return data ?? [];
    },
  });
  const startProject = useMutation({
    mutationFn: async (problem: { title: string; category: string }) => {
      const userId = clerkUserIdFromToken(await getClerkToken());
      if (!userId) {
        navigate({ to: "/auth", search: { next: "/workspace" } });
        return;
      }
      const { error } = await supabase
        .from("projects")
        .insert({ title: problem.title, category: problem.category });
      if (error) throw error;
      toast.success("Project started in your workspace");
      navigate({ to: "/workspace" });
    },
    onError: showError,
  });
  const [text, setText] = useState("");
  const [cat, setCat] = useState("All");
  const all = q.data ?? [];
  const cats = ["All", ...Array.from(new Set(all.map((p) => p.category)))];
  const t = text.trim().toLowerCase();
  const list = all.filter(
    (p) =>
      (cat === "All" || p.category === cat) &&
      (!t || `${p.title} ${p.summary} ${p.region}`.toLowerCase().includes(t)),
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="font-mono text-xs uppercase tracking-widest text-signal">Challenge Atlas</p>
      <h1 className="mt-2 text-4xl font-bold">Problems Library</h1>
      <p className="mt-2 text-muted-foreground">
        Real-world problems, grouped by theme. Pick one and start a project.
      </p>
      <div className="mt-8 flex items-center gap-2 border border-input bg-card px-3">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <label htmlFor="problem-search" className="sr-only">
          Search problems
        </label>
        <input
          id="problem-search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search problems, places…"
          className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-hidden"
        />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {cats.map((c) => (
          <Button
            key={c}
            onClick={() => setCat(c)}
            aria-pressed={cat === c}
            className={`border px-3 py-1 text-xs font-semibold ${cat === c ? "border-ink bg-ink text-ink-foreground" : "border-border bg-card hover:border-foreground"}`}
          >
            {c}
          </Button>
        ))}
      </div>
      {q.isPending && <p className="mt-8 text-muted-foreground">Loading problems…</p>}
      {q.isError && (
        <p className="mt-8 text-destructive">Couldn't load problems. Please refresh.</p>
      )}
      {q.isSuccess && (
        <>
          <p className="mt-6 font-mono text-xs text-muted-foreground">{list.length} problems</p>
          <div className="mt-3 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {list.map((p) => (
              <article key={p.id} className="bg-card p-5">
                <div className="flex justify-between gap-2 font-mono text-[11px] uppercase">
                  <span className="text-signal">{p.category}</span>
                  <span className="text-muted-foreground">{p.difficulty}</span>
                </div>
                <h2 className="mt-2 font-semibold">{p.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{p.summary}</p>
                <p className="mt-3 font-mono text-[11px] text-muted-foreground">{p.region}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  disabled={startProject.isPending}
                  onClick={() => startProject.mutate(p)}
                >
                  Start a project →
                </Button>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
