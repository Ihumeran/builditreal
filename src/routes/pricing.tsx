import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Lock, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/platform";
export const Route = createFileRoute("/pricing")({
  head: () =>
    pageHead("Plans & Credits", "Compare draft plans, trial credits and preview-first tools."),
  component: Pricing,
});
const tiers = [
  {
    name: "Free",
    price: 0,
    note: "Start with a 7-day, 120-credit trial",
    items: [
      "Free Idea Giver & Researcher",
      "Projects, milestones & certificates",
      "Builder feed & learning resources",
    ],
  },
  {
    name: "Student",
    price: 10,
    note: "Draft estimate",
    items: ["Learning & project tools", "Preview-first workflows", "Credit allowance pending"],
  },
  {
    name: "Student Pro",
    price: 25,
    note: "Draft estimate",
    items: [
      "Deeper project workflows",
      "Monthly Drop previews at release",
      "Credit allowance pending",
    ],
  },
  {
    name: "Founder",
    price: 40,
    note: "Draft estimate",
    items: [
      "Startup planning & team workspace",
      "Founder Launch eligibility at release",
      "Project Manager & monitor planned",
    ],
  },
  {
    name: "Ultra Founder",
    price: 75,
    note: "Draft estimate",
    items: [
      "Advanced founder workflows",
      "Monthly Drops at release",
      "Project Manager & monitor planned",
    ],
  },
];
function Pricing() {
  const [annual, setAnnual] = useState(false);
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <div className="flex flex-wrap justify-between gap-5">
        <div>
          <p className="font-mono text-xs text-signal">PLANS / BUILDER ECONOMY</p>
          <h1 className="mt-3 text-4xl font-bold">Small steps. Bigger possibilities.</h1>
          <p className="mt-4 text-sm text-muted-foreground">
            Free tools are live. Paid plans remain draft estimates; checkout is not open.
          </p>
        </div>
        <div className="flex self-end rounded border border-border p-1">
          <Button
            size="sm"
            variant={!annual ? "default" : "ghost"}
            onClick={() => setAnnual(false)}
          >
            Monthly
          </Button>
          <Button size="sm" variant={annual ? "default" : "ghost"} onClick={() => setAnnual(true)}>
            Annual
          </Button>
        </div>
      </div>
      <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {tiers.map((t) => (
          <article
            key={t.name}
            className={`flex flex-col rounded-md border bg-card p-5 ${t.name === "Student Pro" ? "border-signal" : "border-border"}`}
          >
            <p className="font-mono text-[10px] text-signal">
              {t.name === "Free" ? "LIVE NOW" : "PLANNED TIER"}
            </p>
            <h2 className="mt-4 text-lg font-bold">{t.name}</h2>
            <p className="mt-5 text-3xl font-bold">
              {t.price === 0 ? "Free" : `$${t.price * (annual ? 12 : 1)}`}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t.price === 0 ? t.note : `USD / ${annual ? "year" : "month"} · estimate`}
            </p>
            <ul className="mb-7 mt-6 flex-1 space-y-3">
              {t.items.map((i) => (
                <li key={i} className="flex gap-2 text-xs leading-5">
                  <Check className="mt-0.5 size-3 shrink-0 text-signal" />
                  {i}
                </li>
              ))}
            </ul>
            <Button asChild variant={t.name === "Free" ? "default" : "outline"} size="sm">
              <Link to={t.name === "Free" ? "/dashboard" : "/roadmap"}>
                {t.name === "Free" ? "Start building" : "View rollout"}
                <ArrowUpRight />
              </Link>
            </Button>
          </article>
        ))}
      </div>
      <section className="mt-12 grid gap-8 border-y border-border py-8 md:grid-cols-3">
        <div>
          <h2 className="font-bold">Preview first</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Monthly Drops are planned to offer 1–5 credit previews. Full renders and exports stay
            locked until release and a paid plan.
          </p>
        </div>
        <div>
          <h2 className="flex items-center gap-2 font-bold">
            <Lock className="size-4 text-signal" />
            25% rollover cap
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Paid credit rollover will be capped at 25% of the monthly allowance for one cycle.
            Allowances, team seats and regional pricing await final pricing.
          </p>
        </div>
        <div>
          <h2 className="font-bold">4 invitees = 10 credits</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Verified active invitees earn real bonus credits. Track your invites and ledger in your
            wallet.
          </p>
          <Button variant="link" asChild className="mt-2 px-0">
            <Link to="/wallet">Open my wallet →</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
