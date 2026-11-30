import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Lock } from "lucide-react";
import { INVITES_PER_MILESTONE, invitesToNextMilestone, referralCredits } from "../lib/credits";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing & Credits — Build It Real" },
      { name: "description", content: "7-day 120-credit trial, Student, Student Pro, Founder and Ultra Founder plans, plus referral credits." },
      { property: "og:title", content: "Pricing & Credits — Build It Real" },
      { property: "og:description", content: "Plans, credits and referral rewards." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Pricing,
});

const tiers = [
  { name: "Trial", price: "Free", note: "7 days · 120 credits", items: ["All 5 Launch-Day AIs", "1 Monthly Drop trial", "Join challenges"] },
  { name: "Student", price: "~$10", note: "per month", items: ["Monthly credit pack", "Courses & streaks", "Certificates"] },
  { name: "Student Pro", price: "$25", note: "per month", items: ["More credits", "Hackathon priority", "Full previews"], hot: true },
  { name: "Founder", price: "$40", note: "per month", items: ["Pitch & planner depth", "Founder cohorts", "Team workspace"] },
  { name: "Ultra Founder", price: "$75", note: "per month", items: ["Highest credits", "Monthly Drops first", "Judge AI access"] },
];

function Pricing() {
  const [invites, setInvites] = useState(5);
  const earned = referralCredits(invites);
  const progress = invites % INVITES_PER_MILESTONE;
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="font-mono text-xs uppercase tracking-widest text-signal">Plans & credits</p>
      <h1 className="mt-2 text-4xl font-bold">Pay for what you build</h1>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {tiers.map((t) => (
          <div key={t.name} className={`flex flex-col border p-5 ${t.hot ? "border-2 border-signal bg-card" : "border-border bg-card"}`}>
            {t.hot && <span className="mb-2 self-start bg-signal px-2 font-mono text-[10px] text-signal-foreground">POPULAR</span>}
            <h2 className="font-bold">{t.name}</h2>
            <p className="mt-2 text-3xl font-bold">{t.price}</p>
            <p className="font-mono text-xs text-muted-foreground">{t.note}</p>
            <ul className="mt-4 space-y-2 text-sm">
              {t.items.map((i) => <li key={i} className="flex gap-2"><Check className="size-4 shrink-0 text-signal" />{i}</li>)}
            </ul>
          </div>
        ))}
      </div>

      <section className="mt-16 grid gap-6 lg:grid-cols-2">
        <div className="border border-border bg-card p-6">
          <h2 className="text-xl font-bold">Preview first, render when ready</h2>
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between gap-4 border-l-4 border-signal pl-4">
              <div><p className="font-semibold">Quick preview</p><p className="text-sm text-muted-foreground">Low-res draft to check direction</p></div>
              <span className="shrink-0 font-mono text-sm">1–5 credits</span>
            </div>
            <div className="flex items-center justify-between gap-4 border-l-4 border-ink pl-4">
              <div><p className="flex items-center gap-1 font-semibold"><Lock className="size-4" />Full render</p><p className="text-sm text-muted-foreground">Gated behind a paid plan for heavy Monthly Drop tools</p></div>
              <span className="shrink-0 font-mono text-sm">Plan gate</span>
            </div>
          </div>
        </div>

        <div className="border-2 border-ink bg-accent p-6">
          <h2 className="text-xl font-bold">Referral rewards</h2>
          <p className="text-sm text-muted-foreground">10 credits for every 4 verified invites.</p>
          <div className="mt-6 flex items-center gap-4">
            <button aria-label="Remove invite" onClick={() => setInvites((n) => Math.max(0, n - 1))} className="size-9 border border-ink font-bold">−</button>
            <p className="font-mono"><span data-testid="invite-count" className="text-2xl font-bold">{invites}</span> verified invites</p>
            <button aria-label="Add invite" onClick={() => setInvites((n) => n + 1)} className="size-9 bg-ink font-bold text-ink-foreground">+</button>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-1">
            {Array.from({ length: INVITES_PER_MILESTONE }, (_, i) => (
              <span key={i} className={`h-3 ${i < progress ? "bg-signal" : "bg-background"}`} />
            ))}
          </div>
          <p className="mt-3 text-sm">{invitesToNextMilestone(invites)} more to your next +10 credits</p>
          <p className="mt-4 text-3xl font-bold">Earned: <span data-testid="credits-earned">{earned}</span> credits</p>
        </div>
      </section>
    </div>
  );
}
