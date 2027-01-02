import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Award, Flame, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { clerkUserIdFromToken, getClerkToken } from "@/lib/clerk-token";
import { Button } from "@/components/ui/button";
import { ProjectDetails } from "@/components/site/ProjectDetails";
import { initializeBuilder, currentUser, showError } from "@/lib/builder-data";
import { z } from "zod";
import { toast } from "sonner";
import { currentStreak } from "@/lib/streak";

export const Route = createFileRoute("/_authenticated/workspace")({
  head: () => ({
    meta: [
      { title: "My Workspace — Build It Real" },
      { name: "description", content: "Your projects, milestones, streak and certificates." },
      { property: "og:title", content: "My Workspace — Build It Real" },
      {
        property: "og:description",
        content: "Your projects, milestones, streak and certificates.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Workspace,
});

const DEFAULT_STEPS = ["Pick a problem", "Research it", "Write the spec", "Build v1", "Demo day"];

async function loadWorkspace() {
  await initializeBuilder();
  const uid = clerkUserIdFromToken(await getClerkToken()) ?? "";
  const [p, m, a, c, pr] = await Promise.all([
    supabase.from("projects").select("*").order("created_at"),
    supabase.from("milestones").select("*").order("position"),
    supabase.from("activity_days").select("day"),
    supabase.from("certificates").select("*").order("issued_at", { ascending: false }),
    supabase.from("profiles").select("display_name").eq("id", uid).maybeSingle(),
  ]);
  const err = p.error ?? m.error ?? a.error ?? c.error ?? pr.error;
  if (err) throw err;
  return {
    projects: p.data ?? [],
    milestones: m.data ?? [],
    days: (a.data ?? []).map((d) => d.day),
    certificates: c.data ?? [],
    userId: uid ?? "",
    displayName: pr.data?.display_name ?? "",
  };
}

function Workspace() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["workspace"], queryFn: loadWorkspace });
  const [title, setTitle] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["workspace"] });

  const create = useMutation({
    mutationFn: async (t: string) => {
      const user = await currentUser();
      const clean = z.string().trim().min(1).max(200).parse(t);
      const { data, error } = await supabase
        .from("projects")
        .insert({ title: clean, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      const rows = DEFAULT_STEPS.map((s, i) => ({
        project_id: data.id,
        user_id: user.id,
        title: s,
        position: i,
      }));
      const r = await supabase.from("milestones").insert(rows);
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      setTitle("");
      refresh();
    },
    onError: showError,
  });
  const toggle = useMutation({
    mutationFn: async ({ id, done }: { id: string; done: boolean }) => {
      const { error } = await supabase.from("milestones").update({ done }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: showError,
  });
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const saveName = useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { error } = await supabase.from("profiles").upsert({
        id,
        display_name: z.string().trim().min(1).max(80).parse(name),
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setNameDraft(null);
      refresh();
    },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      if (!window.confirm("Delete this project and its milestones?")) return;
      const { error } = await supabase.from("projects").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: showError,
  });

  if (q.isPending)
    return (
      <p className="mx-auto max-w-6xl px-4 py-12 text-muted-foreground">Loading your workspace…</p>
    );
  if (q.isError)
    return (
      <p className="mx-auto max-w-6xl px-4 py-12 text-destructive">
        Couldn't load your workspace. Please refresh.
      </p>
    );
  const { projects, milestones, days, certificates, userId, displayName } = q.data;
  const nameValue = nameDraft ?? displayName;
  const today = new Date().toISOString().slice(0, 10);
  const streak = currentStreak(days, today);
  const daySet = new Set(days);
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - (13 - i));
    return d.toISOString().slice(0, 10);
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="font-mono text-xs uppercase tracking-widest text-signal">Your builds</p>
      <h1 className="mt-2 text-4xl font-bold">My Workspace</h1>
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (title.trim()) create.mutate(title.trim());
            }}
            className="flex gap-2"
          >
            <label htmlFor="new-project" className="sr-only">
              New project name
            </label>
            <input
              id="new-project"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              placeholder="New project, e.g. Solar night-study lamp"
              className="min-w-0 flex-1 border border-input bg-card p-2 text-sm"
            />
            <Button
              disabled={create.isPending}
              className="inline-flex shrink-0 items-center gap-1 bg-ink px-4 text-sm font-semibold text-ink-foreground"
            >
              <Plus className="size-4" />
              Add project
            </Button>
          </form>
          {projects.length === 0 && (
            <p className="border border-dashed border-border p-6 text-sm text-muted-foreground">
              No projects yet. Add one to get a 5-step milestone plan.
            </p>
          )}
          {projects.map((p) => {
            const ms = milestones.filter((m) => m.project_id === p.id);
            const done = ms.filter((m) => m.done).length;
            return (
              <article key={p.id} className="border border-border bg-card p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="truncate text-xl font-bold">{p.title}</h2>
                    <p className="font-mono text-xs text-muted-foreground">
                      {done}/{ms.length} milestones
                    </p>
                  </div>
                  {p.user_id === userId && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${p.title}`}
                      onClick={() => remove.mutate(p.id)}
                      className="shrink-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
                <ol className="mt-4 space-y-2">
                  {ms.map((m, i) => (
                    <li key={m.id}>
                      <label className="flex cursor-pointer items-center gap-3 text-sm">
                        <input
                          type="checkbox"
                          disabled={p.user_id !== userId || toggle.isPending}
                          checked={m.done}
                          onChange={() => toggle.mutate({ id: m.id, done: !m.done })}
                          className="size-4 accent-[var(--signal)]"
                        />
                        <span className="font-mono text-xs text-muted-foreground">{i + 1}</span>
                        <span className={m.done ? "line-through opacity-60" : ""}>{m.title}</span>
                      </label>
                    </li>
                  ))}
                </ol>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-3"
                  onClick={async () => {
                    try {
                      const { error } = await supabase.from("build_posts").insert({
                        title: p.title,
                        body: `${done}/${ms.length} milestones completed — building in public.`,
                        author_name: displayName || "Builder",
                        channel: "Hackathons & Startup MVPs",
                        project_id: p.id,
                      });
                      if (error) throw error;
                      toast.success("Milestone update posted to Build Shorts");
                    } catch (error) {
                      showError(error);
                    }
                  }}
                >
                  Share milestone update
                </Button>
                <ProjectDetails projectId={p.id} owner={p.user_id === userId} />
              </article>
            );
          })}
        </div>
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const n = nameValue.trim();
              if (n) saveName.mutate({ id: userId, name: n });
            }}
            className="border border-border bg-card p-6"
          >
            <label htmlFor="display-name" className="font-bold">
              Display name
            </label>
            <p className="text-xs text-muted-foreground">Shown on your certificates.</p>
            <div className="mt-3 flex gap-2">
              <input
                id="display-name"
                maxLength={80}
                value={nameValue}
                onChange={(e) => setNameDraft(e.target.value)}
                className="min-w-0 flex-1 border border-input bg-background p-2 text-sm"
              />
              <Button
                disabled={saveName.isPending || nameDraft === null || !nameValue.trim()}
                className="shrink-0 bg-ink px-3 text-sm font-semibold text-ink-foreground disabled:opacity-50"
              >
                Save
              </Button>
            </div>
            {saveName.isError && (
              <p className="mt-2 text-xs text-destructive">Couldn't save. Try again.</p>
            )}
          </form>
          <div className="border border-border bg-card p-6">
            <Flame className="size-6 text-signal" />
            <p className="mt-2 text-3xl font-bold" data-testid="streak">
              {streak}-day streak
            </p>
            <p className="text-xs text-muted-foreground">
              Complete a milestone each day to keep it going.
            </p>
            <div className="mt-3 flex gap-1">
              {last14.map((d) => (
                <span
                  key={d}
                  title={d}
                  className={`h-6 flex-1 ${daySet.has(d) ? "bg-signal" : "bg-muted"}`}
                />
              ))}
            </div>
          </div>
          <div className="border-2 border-ink bg-accent p-6">
            <Award className="size-6" />
            <p className="mt-2 font-bold">Certificates</p>
            {certificates.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Finish every milestone of a project to earn one.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {certificates.map((c) => (
                  <li key={c.id} className="border border-ink bg-card p-3 text-sm">
                    <p className="font-mono text-[10px] uppercase text-muted-foreground">
                      Awarded to
                    </p>
                    <p className="font-bold">{c.recipient_name || "Builder"}</p>
                    <p className="font-semibold">{c.project_title}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      Verified builder · {new Date(c.issued_at).toLocaleDateString()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
