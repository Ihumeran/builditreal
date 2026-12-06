import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  ArrowRight,
  Cpu,
  Compass,
  Terminal,
  Users,
  Check,
  Radio,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TRACKS, pageHead } from "@/lib/platform";
import workshop from "@/assets/build-workshop.png.asset.json";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Overview",
      "My builder-first ecosystem: real problems, shared projects, live AI and proof of work.",
    ),
  component: Home,
});
function Home() {
  return (
    <>
      <section className="workshop-hero min-h-[360px] border-b border-border">
        <img
          src={workshop.url}
          alt="Engineers assembling a working robot in a makerspace"
          className="absolute inset-0 -z-10 h-full w-full object-cover object-right"
        />
        <div className="mx-auto max-w-7xl px-5 py-9 lg:px-8 lg:py-16">
          <p className="mb-5 flex items-center gap-2 font-mono text-[11px] uppercase text-signal">
            <Radio className="size-3" /> Launch-day ecosystem / now building
          </p>
          <h1 className="max-w-2xl text-5xl font-bold leading-[1.08] md:text-6xl">
            Build It Real<span className="text-signal">.</span>
          </h1>
          <p className="mt-5 max-w-md text-xl font-medium">Your next idea deserves to exist.</p>
          <p className="mt-4 max-w-md text-sm leading-7 text-muted-foreground">
            I’m building a home for people who turn real-world problems into real things. Find your
            challenge, assemble your toolkit, and leave proof of what you built.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/dashboard">
                Enter my workspace
                <ArrowUpRight />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/problems">
                Explore the Atlas
                <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="mt-7 flex flex-wrap gap-5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Check className="size-3 text-signal" />
              Free idea & research tools
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="size-3 text-signal" />
              7-day account trial
            </span>
          </div>
        </div>
      </section>
      <div className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-5 py-6 sm:grid-cols-4 lg:px-8">
          {[
            { icon: Compass, a: "Real problems", b: "Find your starting point" },
            { icon: Terminal, a: "6 live AI assistants", b: "A toolkit, not a shortcut" },
            { icon: Users, a: "Build together", b: "Projects & proof of work" },
            { icon: Cpu, a: "8-month roadmap", b: "More tools. Every month." },
          ].map(({ icon: Icon, a, b }) => (
            <div key={a} className="flex items-center gap-3">
              <Icon className="size-5 shrink-0 text-signal" />
              <div>
                <p className="text-sm font-semibold">{a}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{b}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase text-signal">01 / Find your lane</p>
            <h2 className="mt-3 text-3xl font-bold">Different ambitions. Same builder DNA.</h2>
          </div>
          <Link to="/dashboard" className="self-end text-sm text-signal">
            Make it personal <ArrowUpRight className="inline size-4" />
          </Link>
        </div>
        <div className="mt-7 grid gap-4 md:grid-cols-3">
          {TRACKS.map((t, i) => (
            <Link
              to="/dashboard"
              key={t.id}
              className="group rounded-md border border-border bg-card p-6 transition-colors hover:border-signal/60"
            >
              <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
              <ArrowUpRight className="float-right size-5 text-signal" />
              <h3 className="mt-6 text-lg font-semibold">{t.name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{t.subtitle}</p>
              <p className="mt-5 text-xs text-signal">
                {i === 0
                  ? "Validation · roadmaps · teams"
                  : i === 1
                    ? "Hackathons · milestones · evidence"
                    : "Ideas · learning · community"}
              </p>
            </Link>
          ))}
        </div>
      </section>
      <section className="border-y border-border bg-secondary/40">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-2 lg:px-8">
          <div>
            <p className="font-mono text-[11px] uppercase text-signal">
              02 / The builder’s toolkit
            </p>
            <h2 className="mt-3 text-3xl font-bold">From “what if” to working.</h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-muted-foreground">
              My company’s Build It Real connects the dots: a problem worth solving, a plan you can
              follow, and a workspace that remembers every step.
            </p>
            <Button asChild className="mt-5" variant="outline">
              <Link to="/playground">
                Open the AI Suite
                <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="divide-y divide-border">
            {[
              { to: "/problems", a: "Challenge Atlas", b: "World problems worth your attention" },
              { to: "/hackathons", a: "Hackathons & Opportunities", b: "Find your next arena" },
              {
                to: "/shorts",
                a: "Build Shorts",
                b: "Share the messy middle, not just the finish",
              },
              { to: "/roadmap", a: "Monthly Drops", b: "Explore what’s coming in Months 2–8" },
            ].map((x) => (
              <Link key={x.a} to={x.to} className="flex items-center justify-between gap-4 py-4">
                <div>
                  <p className="font-semibold">{x.a}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{x.b}</p>
                </div>
                <ArrowUpRight className="size-4 text-signal" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
