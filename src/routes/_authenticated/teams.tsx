import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Copy, Plus, Users, Swords } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { currentUser, showError } from "@/lib/builder-data";
import { pageHead } from "@/lib/platform";

export const Route = createFileRoute("/_authenticated/teams")({
  head: () => pageHead("Teams", "Create a team, invite builders and share projects and challenges."),
  component: Teams,
});

const DEFAULT_STEPS = ["Pick a problem", "Research it", "Write the spec", "Build v1", "Demo day"];

async function loadTeams() {
  const user = await currentUser();
  const [p, c] = await Promise.all([
    supabase.from("projects").select("*").order("created_at"),
    supabase
      .from("builder_challenges")
      .select("*")
      .not("project_id", "is", null)
      .order("created_at", { ascending: false }),
  ]);
  if (p.error ?? c.error) throw p.error ?? c.error;
  const projects = p.data ?? [];
  const rosters = await Promise.all(
    projects.map(async (pr) => {
      const r = await supabase.rpc("build_team", { build_id: pr.id });
      if (r.error) throw r.error;
      return [pr.id, r.data ?? []] as const;
    }),
  );
  const invites = await supabase
    .from("build_invites")
    .select("*")
    .in("project_id", projects.filter((x) => x.user_id === user.id).map((x) => x.id));
  if (invites.error) throw invites.error;
  return {
    userId: user.id,
    projects,
    challenges: c.data ?? [],
    rosters: Object.fromEntries(rosters),
    invites: invites.data ?? [],
  };
}

function Teams() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["teams"], queryFn: loadTeams });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["teams"] });
    qc.invalidateQueries({ queryKey: ["workspace"] });
  };
  const [name, setName] = useState("");
  const create = useMutation({
    mutationFn: async () => {
      const user = await currentUser();
      const title = z.string().trim().min(1).max(200).parse(name);
      const { data, error } = await supabase
        .from("projects")
        .insert({ title, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      const r = await supabase.from("milestones").insert(
        DEFAULT_STEPS.map((s, i) => ({ project_id: data.id, user_id: user.id, title: s, position: i })),
      );
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      setName("");
      refresh();
      toast.success("Team created. Invite your teammates below.");
    },
    onError: showError,
  });

  if (q.isPending) return <p className="mx-auto max-w-6xl px-4 py-12 text-muted-foreground">Loading teams…</p>;
  if (q.isError)
    return <p className="mx-auto max-w-6xl px-4 py-12 text-destructive">Couldn't load your teams. Please refresh.</p>;
  const { projects, rosters, invites, challenges, userId } = q.data;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="font-mono text-xs uppercase tracking-widest text-signal">Build together</p>
      <h1 className="mt-2 text-4xl font-bold">Teams</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Each team shares one project: its milestones, tasks, notes, files, evidence and team challenges.
      </p>
      <form
        className="mt-8 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate();
        }}
      >
        <label htmlFor="team-name" className="sr-only">Team project name</label>
        <input
          id="team-name"
          required
          maxLength={200}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Team project, e.g. Flood alert sensor"
          className="min-w-0 flex-1 rounded border border-input bg-card p-2 text-sm"
        />
        <Button disabled={create.isPending} className="shrink-0">
          <Plus />
          Create team
        </Button>
      </form>
      {projects.length === 0 && (
        <p className="mt-6 border border-dashed border-border p-6 text-sm text-muted-foreground">
          No teams yet. Create one, or accept an invitation link from a teammate.
        </p>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {projects.map((p) => (
          <TeamCard
            key={p.id}
            project={p}
            owner={p.user_id === userId}
            roster={rosters[p.id] ?? []}
            invites={invites.filter((i) => i.project_id === p.id)}
            challenges={challenges.filter((c) => c.project_id === p.id)}
            onChange={refresh}
          />
        ))}
      </div>
    </div>
  );
}

type Project = { id: string; title: string; user_id: string };
type Member = { user_id: string; display_name: string; is_owner: boolean };
type Invite = { id: string; invited_email: string; token: string; accepted_at: string | null; created_at: string };
type Challenge = { id: string; title: string; description: string; category: string; user_id: string };

function TeamCard(props: {
  project: Project;
  owner: boolean;
  roster: Member[];
  invites: Invite[];
  challenges: Challenge[];
  onChange: () => void;
}) {
  const { project, owner, roster, invites, challenges, onChange } = props;
  const [email, setEmail] = useState("");
  const [ct, setCt] = useState("");
  const [cd, setCd] = useState("");
  const invite = useMutation({
    mutationFn: async () => {
      const clean = z.string().trim().email().max(255).parse(email).toLowerCase();
      const { data, error } = await supabase
        .from("build_invites")
        .insert({ project_id: project.id, invited_email: clean })
        .select("token")
        .single();
      if (error) throw error;
      await navigator.clipboard?.writeText(`${window.location.origin}/invite?team=${data.token}`).catch(() => {});
    },
    onSuccess: () => {
      setEmail("");
      onChange();
      toast.success("Invitation created and link copied — send it to your teammate.");
    },
    onError: showError,
  });
  const challenge = useMutation({
    mutationFn: async () => {
      const user = await currentUser();
      const parsed = z
        .object({ title: z.string().trim().min(1).max(200), description: z.string().trim().min(1).max(2000) })
        .parse({ title: ct, description: cd });
      const { error } = await supabase
        .from("builder_challenges")
        .insert({ ...parsed, user_id: user.id, category: "Team", kind: "passion", project_id: project.id });
      if (error) throw error;
    },
    onSuccess: () => {
      setCt("");
      setCd("");
      onChange();
      toast.success("Challenge shared with your team.");
    },
    onError: showError,
  });
  const week = Date.now() - 7 * 864e5;
  return (
    <article className="border border-border bg-card p-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <h2 className="truncate text-xl font-bold">{project.title}</h2>
        <span className="shrink-0 font-mono text-[10px] uppercase text-muted-foreground">
          {owner ? "Owner" : "Teammate"}
        </span>
      </div>
      <h3 className="mt-4 flex items-center gap-2 text-sm font-semibold"><Users className="size-4" />Members</h3>
      <ul className="mt-2 flex flex-wrap gap-2 text-xs">
        {roster.map((m) => (
          <li key={m.user_id} className="rounded border border-border px-2 py-1">
            {m.display_name}{m.is_owner ? " · owner" : ""}
          </li>
        ))}
      </ul>
      {owner && (
        <div className="mt-4">
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              invite.mutate();
            }}
          >
            <input
              aria-label={`Invite email for ${project.title}`}
              type="email"
              required
              maxLength={255}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Teammate’s email"
              className="min-w-0 flex-1 rounded border border-input bg-background p-2 text-sm"
            />
            <Button size="sm" disabled={invite.isPending} className="shrink-0">Invite</Button>
          </form>
          {invites.map((i) => {
            const status = i.accepted_at ? "Joined" : new Date(i.created_at).getTime() < week ? "Expired" : "Pending";
            return (
              <div key={i.id} className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-xs">
                <span className="truncate">{i.invited_email} · {status}</span>
                {status === "Pending" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      await navigator.clipboard.writeText(`${window.location.origin}/invite?team=${i.token}`);
                      toast.success("Invitation link copied");
                    }}
                  >
                    <Copy />Copy link
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
      <h3 className="mt-5 flex items-center gap-2 text-sm font-semibold"><Swords className="size-4" />Team challenges</h3>
      {challenges.length === 0 && <p className="mt-1 text-xs text-muted-foreground">No team challenges yet.</p>}
      {challenges.map((c) => (
        <div key={c.id} className="mt-2 border-l-2 border-signal/40 pl-3">
          <p className="text-sm font-semibold">{c.title}</p>
          <p className="whitespace-pre-wrap text-xs text-muted-foreground">{c.description}</p>
        </div>
      ))}
      <form
        className="mt-3 space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          challenge.mutate();
        }}
      >
        <input
          aria-label={`Challenge title for ${project.title}`}
          required
          maxLength={200}
          value={ct}
          onChange={(e) => setCt(e.target.value)}
          placeholder="Challenge title"
          className="w-full rounded border border-input bg-background p-2 text-sm"
        />
        <textarea
          aria-label={`Challenge details for ${project.title}`}
          required
          maxLength={2000}
          rows={2}
          value={cd}
          onChange={(e) => setCd(e.target.value)}
          placeholder="What should the team solve?"
          className="w-full rounded border border-input bg-background p-2 text-sm"
        />
        <Button size="sm" variant="secondary" disabled={challenge.isPending}>Share challenge</Button>
      </form>
    </article>
  );
}
