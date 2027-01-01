import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { recordSignupCheck } from "@/lib/signup-check.functions";
import { collectDeviceSignals } from "@/lib/signup-signals";
import { ArrowUpRight, Blocks, Flame, Award, Wallet, Compass, Terminal, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { TRACKS, pageHead } from "@/lib/platform";
import { initializeBuilder, currentUser, showError } from "@/lib/builder-data";
import { currentStreak } from "@/lib/streak";
export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () =>
    pageHead("Dashboard", "Your personal builder dashboard, projects, activity and next steps."),
  component: Dashboard,
});
function Dashboard() {
  const record = useServerFn(recordSignupCheck);
  useEffect(() => {
    try {
      let device = localStorage.getItem("build-device");
      if (!device) {
        device = crypto.randomUUID();
        localStorage.setItem("build-device", device);
      }
      record({ data: { device, signals: collectDeviceSignals() } }).catch(() => {});
    } catch {
      // Private-mode storage failures must never break the dashboard.
    }
  }, [record]);
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      await initializeBuilder();
      const u = await currentUser();
      const [pr, p, m, a, w, s] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", u.id).single(),
        supabase.from("projects").select("*"),
        supabase.from("milestones").select("*"),
        supabase.from("activity_days").select("day"),
        supabase.from("builder_wallets").select("*").single(),
        supabase.from("builder_settings").select("*").single(),
      ]);
      const err = pr.error ?? p.error ?? m.error ?? a.error ?? w.error ?? s.error;
      if (err) throw err;
      return {
        user: u,
        profile: pr.data,
        projects: p.data ?? [],
        milestones: m.data ?? [],
        days: a.data ?? [],
        wallet: w.data,
        settings: s.data,
      };
    },
  });
  const track = useMutation({
    mutationFn: async (id: string) => {
      if (!q.data) return;
      const { error } = await supabase
        .from("builder_settings")
        .update({ track: id })
        .eq("user_id", q.data.user.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["dashboard"] }),
    onError: showError,
  });
  if (q.isPending)
    return <div className="mx-auto max-w-7xl px-5 py-16">Opening your dashboard…</div>;
  if (q.isError)
    return (
      <div className="p-10">
        Could not load your dashboard.<Button onClick={() => q.refetch()}>Try again</Button>
      </div>
    );
  const d = q.data;
  const chosen = TRACKS.find((t) => t.id === d.settings?.track);
  return (
    <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-signal">MY BUILDER COMMAND CENTRE</p>
          <h1 className="mt-3 text-4xl font-bold">
            Welcome back, {d.profile?.display_name || "builder"}.
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {chosen?.subtitle} One meaningful step at a time.
          </p>
        </div>
        <Button asChild>
          <Link to="/workspace">
            Open workspace
            <ArrowUpRight />
          </Link>
        </Button>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { icon: Blocks, label: "Active projects", n: d.projects.length },
          {
            icon: Flame,
            label: "Day streak",
            n: currentStreak(
              d.days.map((x) => x.day),
              new Date().toISOString().slice(0, 10),
            ),
          },
          {
            icon: Award,
            label: "Milestones completed",
            n: d.milestones.filter((x) => x.done).length,
          },
          { icon: Wallet, label: "Trial credits", n: d.wallet?.balance ?? 0 },
        ].map(({ icon: Icon, label, n }) => (
          <div key={label} className="rounded-md border border-border bg-card p-5">
            <Icon className="size-5 text-signal" />
            <p className="mt-4 text-3xl font-bold">{n}</p>
            <p className="mt-1 text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      <section className="mt-10">
        <h2 className="text-xl font-bold">Your builder track</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {TRACKS.map((t) => (
            <Button
              key={t.id}
              variant={d.settings?.track === t.id ? "default" : "outline"}
              className="h-auto justify-start whitespace-normal p-5 text-left"
              aria-pressed={d.settings?.track === t.id}
              disabled={track.isPending}
              onClick={() => track.mutate(t.id)}
            >
              <div>
                <p className="font-bold">{t.name}</p>
                <p className="mt-1 text-xs opacity-75">{t.subtitle}</p>
              </div>
            </Button>
          ))}
        </div>
      </section>
      <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Keep the momentum</h2>
            <Link to="/workspace" className="text-xs text-signal">
              All projects →
            </Link>
          </div>
          {d.projects.length === 0 ? (
            <div className="mt-4 border border-dashed border-border p-8">
              <Blocks className="size-7 text-signal" />
              <h3 className="mt-4 font-semibold">Your first build starts here.</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Choose a real problem or bring an idea of your own.
              </p>
              <Button asChild variant="outline" className="mt-4">
                <Link to="/problems">Find a challenge</Link>
              </Button>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-border border-y border-border">
              {d.projects.map((p) => (
                <Link
                  key={p.id}
                  to="/workspace"
                  className="flex items-center justify-between gap-4 py-5"
                >
                  <div>
                    <h3 className="font-semibold">{p.title}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {d.milestones.filter((m) => m.project_id === p.id && m.done).length}{" "}
                      milestones complete
                    </p>
                  </div>
                  <ArrowUpRight className="size-4 text-signal" />
                </Link>
              ))}
            </div>
          )}
        </section>
        <section>
          <h2 className="text-xl font-bold">Your next move</h2>
          <div className="mt-4 space-y-3">
            {[
              { icon: Compass, to: "/problems", a: "Find a problem worth solving" },
              {
                icon: Terminal,
                to: "/playground",
                a:
                  d.settings?.track === "startup"
                    ? "Validate your market with Jarvis"
                    : "Plan your build with AI",
              },
              { icon: Users, to: "/shorts", a: "Meet the builder community" },
              { icon: Wallet, to: "/wallet", a: "Manage your credits & referrals" },
            ].map(({ icon: Icon, to, a }) => (
              <Button
                key={to}
                asChild
                variant="outline"
                className="h-auto w-full justify-between whitespace-normal py-5"
              >
                <Link to={to}>
                  <span className="flex items-center gap-3">
                    <Icon />
                    {a}
                  </span>
                  <ArrowUpRight />
                </Link>
              </Button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
