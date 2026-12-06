import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Flag, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/platform";
import { currentUser, showError } from "@/lib/builder-data";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";
import { toast } from "sonner";
export const Route = createFileRoute("/arena")({
  head: () =>
    pageHead(
      "Challenge Arena",
      "Community passion challenges and owner-published sponsored build challenges.",
    ),
  component: Arena,
});
function Arena() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Robotics");
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["arena"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("builder_challenges")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const create = useMutation({
    mutationFn: async () => {
      await currentUser();
      const parsed = z
        .object({
          title: z.string().trim().min(1).max(200),
          description: z.string().trim().min(1).max(6000),
          category: z.string().trim().min(1).max(100),
        })
        .parse({ title, description, category });
      const { error } = await supabase
        .from("builder_challenges")
        .insert({ ...parsed, kind: "passion" });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["arena"] });
      setOpen(false);
      setTitle("");
      setDescription("");
      toast.success("Passion challenge published");
    },
    onError: showError,
  });
  const join = useMutation({
    mutationFn: async (t: string) => {
      await currentUser();
      const { error } = await supabase.from("projects").insert({ title: t });
      if (error) throw error;
    },
    onSuccess: () => toast.success("Challenge project added to your workspace"),
    onError: showError,
  });
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <div className="flex flex-wrap justify-between gap-5">
        <div>
          <p className="font-mono text-xs text-signal">MONTHLY CHALLENGE ARENA</p>
          <h1 className="mt-3 text-4xl font-bold">A reason to build.</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Passion challenges from builders. Sponsored challenges published by the platform owner.
          </p>
        </div>
        <Button className="self-end" onClick={() => setOpen(!open)}>
          <Plus />
          Create passion challenge
        </Button>
      </div>
      {open && (
        <form
          className="mt-7 space-y-4 border-y border-border py-6"
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate();
          }}
        >
          <input
            aria-label="Challenge title"
            placeholder="Challenge title"
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded border border-input bg-card p-3"
          />
          <textarea
            aria-label="Challenge description"
            placeholder="The problem, build constraints and success criteria"
            required
            maxLength={6000}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded border border-input bg-card p-3"
          />
          <select
            aria-label="Challenge category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {[
              "Robotics",
              "Healthcare",
              "Agriculture",
              "Energy",
              "Sustainability",
              "Smart Cities",
            ].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <Button disabled={create.isPending} className="ml-3">
            Publish challenge
          </Button>
        </form>
      )}
      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {q.data?.map((c) => (
          <article key={c.id} className="rounded-md border border-border bg-card p-6">
            <Flag className="size-6 text-signal" />
            <p className="mt-4 font-mono text-[10px] uppercase text-signal">
              {c.kind} · {c.category}
            </p>
            <h2 className="mt-3 text-xl font-bold">{c.title}</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
              {c.description}
            </p>
            <Button variant="outline" className="mt-5" onClick={() => join.mutate(c.title)}>
              Start this challenge
            </Button>
          </article>
        ))}
      </div>
      {q.isSuccess && q.data.length === 0 && (
        <p className="mt-8 border-y border-border py-8 text-muted-foreground">
          No community challenges yet. Publish a passion challenge or find an open hackathon.
        </p>
      )}
      {q.isError && <p className="mt-5 text-destructive">Could not load challenges.</p>}
      <Button asChild className="mt-7" variant="outline">
        <Link to="/hackathons">Browse live hackathons →</Link>
      </Button>
    </div>
  );
}
