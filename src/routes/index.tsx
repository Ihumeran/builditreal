import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Box, Cpu, FlaskConical, Gavel, Video, Sparkles } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Build It Real — From real problems to real builds" },
      { name: "description", content: "Pick a real-world problem, then build projects, join hackathons and use low-cost AI assistants." },
      { property: "og:title", content: "Build It Real" },
      { property: "og:description", content: "A builder-first ecosystem for students, makers, researchers and founders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const problems = [
  { tag: "Water", title: "Safe drinking water in rural schools", builders: 128 },
  { tag: "Climate", title: "Urban heat islands in dense cities", builders: 94 },
  { tag: "Health", title: "Early screening where clinics are far", builders: 211 },
  { tag: "Food", title: "Post-harvest crop loss for small farms", builders: 76 },
  { tag: "Energy", title: "Off-grid power for night study", builders: 143 },
  { tag: "Mobility", title: "Accessible transit for wheelchair users", builders: 59 },
];

const tracks = {
  startup: {
    label: "Startup Builders",
    lead: "Turn a validated problem into a company.",
    items: ["Problem validation with Researcher AI", "Pitch outlines and milestone plans", "Founder cohorts and demo days"],
  },
  project: {
    label: "Project / Challenge Builders",
    lead: "Ship real projects and win hackathons.",
    items: ["Weekly challenges from the Atlas", "Hackathons with judges and prizes", "Streaks and verified certificates"],
  },
  fun: {
    label: "Just Here for Fun",
    lead: "Tinker, learn and explore at your own pace.",
    items: ["Free Idea Giver prompts", "Bite-size courses and Q&A Coach", "Community showcases"],
  },
} as const;
type TrackId = keyof typeof tracks;

const drops = [
  { icon: Box, name: "3D / CAD Studio" },
  { icon: Video, name: "Video AI" },
  { icon: FlaskConical, name: "Virtual Science Lab" },
  { icon: Cpu, name: "Embedded Studio" },
  { icon: Gavel, name: "Patent & Judge AI" },
];

function Index() {
  const [track, setTrack] = useState<TrackId>("startup");
  const t = tracks[track];
  return (
    <>
      <section className="bg-blueprint border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
          <p className="font-mono text-xs uppercase tracking-widest text-signal">Launch Day · Prototype</p>
          <h1 className="mt-4 max-w-3xl text-5xl font-bold leading-[1.02] tracking-tight md:text-7xl">
            Stop practicing. <span className="text-signal">Build it real.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Students, makers, researchers and founders go from real-world problems to projects, hackathons, courses and low-cost AI assistants.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/playground" className="inline-flex items-center gap-2 bg-signal px-6 py-3 font-semibold text-signal-foreground hover:opacity-90">
              Try the AI Playground <ArrowRight className="size-4" />
            </Link>
            <Link to="/problems" className="inline-flex items-center border border-foreground px-6 py-3 font-semibold hover:bg-foreground hover:text-background">
              Explore problems
            </Link>
          </div>
          <p className="mt-6 font-mono text-xs text-muted-foreground">7-day trial · 120 credits · no card for free AIs</p>
        </div>
      </section>

      <section id="atlas" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20">
        <p className="font-mono text-xs uppercase tracking-widest text-signal">Challenge Atlas</p>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="mt-2 text-3xl font-bold md:text-4xl">Problems of the World</h2>
          <Link to="/problems" className="font-semibold text-signal hover:underline">See the full library →</Link>
        </div>
        <div className="mt-10 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {problems.map((p) => (
            <article key={p.title} className="bg-card p-6 transition-colors hover:bg-accent">
              <span className="font-mono text-xs uppercase text-signal">{p.tag}</span>
              <h3 className="mt-2 text-lg font-semibold">{p.title}</h3>
              <p className="mt-4 font-mono text-xs text-muted-foreground">{p.builders} builders working on this</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-secondary">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <p className="font-mono text-xs uppercase tracking-widest text-signal">Choose your track</p>
          <h2 className="mt-2 text-3xl font-bold md:text-4xl">Three ways in</h2>
          <div role="tablist" className="mt-8 flex flex-wrap gap-2">
            {(Object.keys(tracks) as TrackId[]).map((id) => (
              <button
                key={id}
                role="tab"
                aria-selected={track === id}
                onClick={() => setTrack(id)}
                className={`border px-4 py-2 text-sm font-semibold ${track === id ? "border-ink bg-ink text-ink-foreground" : "border-border bg-card hover:border-foreground"}`}
              >
                {tracks[id].label}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="mt-6 border border-border bg-card p-8">
            <h3 className="text-2xl font-bold">{t.lead}</h3>
            <ul className="mt-6 grid gap-3 sm:grid-cols-3">
              {t.items.map((i) => (
                <li key={i} className="border-l-2 border-signal pl-3 text-sm">{i}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20">
        <p className="font-mono text-xs uppercase tracking-widest text-signal">Roadmap</p>
        <h2 className="mt-2 text-3xl font-bold md:text-4xl">Launch Day vs. Monthly Drops</h2>
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <div className="border-2 border-ink p-6">
            <span className="bg-signal px-2 py-1 font-mono text-xs text-signal-foreground">LIVE AT LAUNCH</span>
            <ul className="mt-5 space-y-2 text-sm">
              {["Idea Giver AI", "Researcher AI", "Doc & Spec Writer AI", "Concept & Q&A Coach AI", "Project Planner & Pitch Outliner AI", "Projects, hackathons, courses"].map((x) => (
                <li key={x} className="flex items-center gap-2"><Sparkles className="size-4 text-signal" />{x}</li>
              ))}
            </ul>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {drops.map(({ icon: Icon, name }) => (
              <div key={name} className="border border-dashed border-border bg-card p-4">
                <Icon className="size-5 text-muted-foreground" />
                <p className="mt-2 font-semibold">{name}</p>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">Monthly Drop — Coming Soon (1-Time Trial at Launch)</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
