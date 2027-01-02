import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Video,
  ArrowUpRight,
  GitFork,
  UserPlus,
  LifeBuoy,
  Upload,
  Flame,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CHANNELS, pageHead } from "@/lib/platform";
import { currentUser, showError, uploadEvidence, openEvidence } from "@/lib/builder-data";
import { supabase } from "@/integrations/supabase/client";
import { clerkUserIdFromToken, getClerkToken } from "@/lib/clerk-token";
import { toast } from "sonner";
import { z } from "zod";
export const Route = createFileRoute("/shorts")({
  head: () =>
    pageHead(
      "Build Shorts",
      "Real proof of work, peer debugging and builder stories from the community.",
    ),
  component: Shorts,
});
function Shorts() {
  const qc = useQueryClient();
  const [view, setView] = useState("Explore Builds");
  const [channel, setChannel] = useState("All topics");
  const [compose, setCompose] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [topic, setTopic] = useState(CHANNELS[0] ?? "Robotics & Mechatronics");
  const [rescue, setRescue] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const q = useQuery({
    queryKey: ["shorts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("build_posts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      const me = clerkUserIdFromToken(await getClerkToken());
      const f = me ? await supabase.from("builder_follows").select("following_id") : null;
      // Kudos counts + my own votes. Tolerated to be empty until migration
      // 0010 is applied so the feed never breaks because of the widgets.
      const kudosRes = await supabase.rpc("post_kudos");
      const kudos: Record<string, number> = {};
      if (!kudosRes.error)
        for (const row of kudosRes.data ?? []) kudos[row.post_id] = Number(row.kudos);
      let myVotes: string[] = [];
      if (me) {
        const v = await supabase.from("post_votes").select("post_id").eq("user_id", me);
        if (!v.error) myVotes = (v.data ?? []).map((x) => x.post_id);
      }
      return {
        posts: data ?? [],
        user: me ? { id: me } : null,
        following: f?.data?.map((x) => x.following_id) ?? [],
        kudos,
        myVotes,
      };
    },
  });
  const post = useMutation({
    mutationFn: async () => {
      const u = await currentUser();
      const parsed = z
        .object({
          title: z.string().trim().min(1).max(200),
          body: z.string().trim().min(1).max(6000),
        })
        .parse({ title, body });
      const { data: p } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", u.id)
        .single();
      const media = file ? await uploadEvidence(file) : null;
      const { error } = await supabase.from("build_posts").insert({
        ...parsed,
        user_id: u.id,
        author_name: p?.display_name || "Builder",
        channel: topic,
        rescue,
        media_path: media,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setCompose(false);
      setTitle("");
      setBody("");
      setFile(null);
      qc.invalidateQueries({ queryKey: ["shorts"] });
      toast.success("Your build moment is live.");
    },
    onError: showError,
  });
  const follow = useMutation({
    mutationFn: async (id: string) => {
      await currentUser();
      const isFollowing = q.data?.following.includes(id);
      const r = isFollowing
        ? await supabase.from("builder_follows").delete().eq("following_id", id)
        : await supabase.from("builder_follows").insert({ following_id: id });
      if (r.error) throw r.error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["shorts"] }),
    onError: showError,
  });
  const vote = useMutation({
    mutationFn: async (postId: string) => {
      const u = await currentUser();
      const hasVoted = q.data?.myVotes.includes(postId);
      const r = hasVoted
        ? await supabase.from("post_votes").delete().eq("post_id", postId).eq("user_id", u.id)
        : await supabase.from("post_votes").insert({ post_id: postId, user_id: u.id });
      if (r.error) throw r.error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["shorts"] }),
    onError: showError,
  });
  const fork = useMutation({
    mutationFn: async (t: string) => {
      await currentUser();
      const { error } = await supabase
        .from("projects")
        .insert({ title: `Remix: ${t}`.slice(0, 200) });
      if (error) throw error;
    },
    onSuccess: () =>
      toast.success("Remix project created in your workspace. Source files remain private."),
    onError: showError,
  });
  const list =
    q.data?.posts.filter(
      (p) =>
        (channel === "All topics" || p.channel === channel) &&
        (view === "Explore Builds" ||
          q.data?.following.includes(p.user_id) ||
          p.user_id === q.data?.user?.id),
    ) ?? [];
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-signal">THE MESSY MIDDLE IS WORTH SHARING</p>
          <h1 className="mt-3 text-4xl font-bold">Build Shorts</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Real builds. Small wins. People who get it.
          </p>
        </div>
        <Button onClick={() => setCompose(!compose)}>
          <Video />
          Take clip & post
        </Button>
      </div>
      <div className="mt-8 flex flex-wrap justify-between gap-4">
        <div className="flex gap-2">
          {["Explore Builds", "Following & Team"].map((v) => (
            <Button key={v} variant={view === v ? "default" : "outline"} onClick={() => setView(v)}>
              {v}
            </Button>
          ))}
        </div>
        <select
          aria-label="Topic channel"
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
        >
          <option>All topics</option>
          {CHANNELS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      {compose && (
        <form
          className="mt-6 space-y-4 border-y border-border py-6"
          onSubmit={(e) => {
            e.preventDefault();
            post.mutate();
          }}
        >
          <h2 className="text-xl font-bold">Share a workspace moment</h2>
          <label className="block text-sm">
            Build title
            <input
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-2 w-full rounded border border-input bg-card p-3"
            />
          </label>
          <label className="block text-sm">
            What happened?
            <textarea
              required
              maxLength={6000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              className="mt-2 w-full rounded border border-input bg-card p-3"
            />
          </label>
          <div className="flex flex-wrap gap-4">
            <select
              aria-label="Post topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            >
              {CHANNELS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={rescue}
                onChange={(e) => setRescue(e.target.checked)}
              />
              Help debug / peer rescue
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Upload className="size-4" />
              Clip or photo
              <input
                aria-label="Clip or photo"
                type="file"
                accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                capture="environment"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="max-w-52 text-xs"
              />
            </label>
          </div>
          <Button disabled={post.isPending}>Publish moment</Button>
          {!q.data?.user && (
            <Link to="/auth" className="ml-4 text-sm text-signal">
              Sign in to post
            </Link>
          )}
        </form>
      )}
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_280px]">
        <div>
          {q.isPending && <p>Loading builds…</p>}
          {q.isError && (
            <p className="text-destructive">Could not load builds. Please try again.</p>
          )}
          {!q.isPending && list.length === 0 && (
            <div className="border border-dashed border-border p-10">
              <Video className="size-8 text-signal" />
              <h2 className="mt-4 text-xl font-bold">The next story could be yours.</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {view === "Following & Team"
                  ? "Follow a builder to see their updates here."
                  : "No build moments in this channel yet."}
              </p>
            </div>
          )}
          <div className="space-y-4">
            {list.map((p) => (
              <article key={p.id} className="rounded-md border border-border bg-card p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{p.author_name}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {new Date(p.created_at).toLocaleDateString()} · {p.channel}
                    </p>
                  </div>
                  {q.data?.user?.id !== p.user_id && (
                    <Button variant="ghost" size="sm" onClick={() => follow.mutate(p.user_id)}>
                      <UserPlus />
                      {q.data?.following.includes(p.user_id) ? "Following" : "Follow"}
                    </Button>
                  )}
                </div>
                {p.rescue && (
                  <p className="mt-4 flex gap-2 text-xs text-signal">
                    <LifeBuoy className="size-4" />
                    PEER RESCUE
                  </p>
                )}
                <h2 className="mt-4 text-xl font-bold">{p.title}</h2>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                  {p.body}
                </p>
                {p.media_path && (
                  <Button
                    className="mt-4"
                    variant="outline"
                    onClick={() => openEvidence(p.media_path ?? "").catch(showError)}
                  >
                    <Video />
                    View clip / photo
                  </Button>
                )}
                <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
                  <Button
                    size="sm"
                    variant={q.data?.myVotes.includes(p.id) ? "secondary" : "ghost"}
                    onClick={() => vote.mutate(p.id)}
                    disabled={vote.isPending}
                    aria-pressed={q.data?.myVotes.includes(p.id)}
                  >
                    <Flame />
                    Spark ({q.data?.kudos[p.id] ?? 0})
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => fork.mutate(p.title)}>
                    <GitFork />
                    Remix this build
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setCompose(true);
                      setTitle(`Re: ${p.title}`.slice(0, 200));
                      setTopic(p.channel);
                      setBody(`@${p.author_name} — `);
                    }}
                  >
                    <LifeBuoy />
                    Help debug
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </div>
        <aside className="space-y-7">
          <section className="border-y border-border py-5">
            <h2 className="font-bold">Teammate / Co-Founder Radar</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Meet builders in your topic channels and share what you can help with.
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link to="/builders">
                Find builders
                <ArrowUpRight />
              </Link>
            </Button>
          </section>
          <section>
            <p className="font-mono text-xs text-signal">PUBLIC'S OPINION</p>
            <h2 className="mt-3 flex items-center gap-2 font-bold">
              <Trophy className="size-4 text-signal" /> Project of the Month
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              This month's most-sparked builds, voted by the community. Spark a build to boost it.
            </p>
            <ProjectOfTheMonth posts={q.data?.posts ?? []} kudos={q.data?.kudos ?? {}} />
          </section>
          <FounderSpotlight posts={q.data?.posts ?? []} kudos={q.data?.kudos ?? {}} />
          <section>
            <p className="font-mono text-xs text-signal">PROOF OVER PROMISES</p>
            <h2 className="mt-3 font-bold">Creator awards</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Project completion certificates are live in your workspace, and completing a project
              auto-posts here. Spark counts power the monthly public ranking above.
            </p>
            <p className="mt-3 border-l-2 border-signal/50 pl-3 text-sm leading-6 text-muted-foreground">
              <strong className="text-foreground">Physical plaque rule:</strong> the top-sparked
              build at each month-end that also has a completed certificate (all milestones done)
              earns the Public's Opinion title. Digital badge and ranking are live now; physical
              plaques are shipped once awards fulfilment opens — no date promised until then. You
              can't spark your own builds.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function ProjectOfTheMonth({
  posts,
  kudos,
}: {
  posts: { id: string; title: string; author_name: string; created_at: string }[];
  kudos: Record<string, number>;
}) {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const ranked = posts
    .filter((p) => new Date(p.created_at) >= monthStart)
    .map((p) => ({ ...p, sparks: kudos[p.id] ?? 0 }))
    .filter((p) => p.sparks > 0)
    .sort((a, b) => b.sparks - a.sparks)
    .slice(0, 3);
  if (ranked.length === 0)
    return (
      <p className="mt-3 text-xs text-muted-foreground">
        No sparks yet this month — be the first to spark a build.
      </p>
    );
  return (
    <ol className="mt-3 space-y-2">
      {ranked.map((p, i) => (
        <li key={p.id} className="flex items-center justify-between gap-3 text-sm">
          <span className="min-w-0">
            <span className="font-mono text-xs text-signal">#{i + 1} </span>
            <span className="truncate font-medium">{p.title}</span>
            <span className="block truncate text-xs text-muted-foreground">by {p.author_name}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-xs text-signal">
            <Flame className="size-3.5" /> {p.sparks}
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * Founder Spotlight slot. Paid placements open at launch; until then the
 * slot honestly shows the most-sparked community build instead of a fake ad.
 */
function FounderSpotlight({
  posts,
  kudos,
}: {
  posts: { id: string; title: string; author_name: string; body: string }[];
  kudos: Record<string, number>;
}) {
  const top = [...posts].sort((a, b) => (kudos[b.id] ?? 0) - (kudos[a.id] ?? 0))[0];
  const sparks = top ? (kudos[top.id] ?? 0) : 0;
  return (
    <section className="border border-dashed border-signal/40 bg-signal/5 p-4">
      <p className="font-mono text-xs text-signal">FOUNDER SPOTLIGHT</p>
      {top && sparks > 0 ? (
        <div className="mt-2">
          <p className="font-semibold">{top.title}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            by {top.author_name} · {sparks} sparks
          </p>
          <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{top.body}</p>
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          The first spotlight will feature a standout community build — spark builds to nominate
          them.
        </p>
      )}
      <p className="mt-3 text-[11px] text-muted-foreground">
        Paid spotlight placements open at launch. Until then this slot shows community builds only —
        placements will always be labeled.
      </p>
    </section>
  );
}
