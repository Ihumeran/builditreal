import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Check, Lock, ArrowUpRight, Moon, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageHead, rolloverCredits } from "@/lib/platform";
import {
  HIBERNATE,
  LAB_PACK_ANNUAL_USD,
  LAB_PACK_EXAMPLES,
  PLANS,
  PPP_REGIONS,
  TEAM_SEAT_USD,
  annualPriceUsd,
  monthlyEquivalentUsd,
  pppDisplayUsd,
  type WaitlistPlanId,
} from "@/lib/plans";
import { isDuplicateJoinError, withJoined } from "@/lib/waitlist";

export const Route = createFileRoute("/pricing")({
  head: () =>
    pageHead("Plans & Credits", "Compare draft plans, trial credits and preview-first tools."),
  component: Pricing,
});

function Pricing() {
  const navigate = useNavigate();
  const [joined, setJoined] = useState<string[]>([]);
  // Returning signed-in users see their existing waitlist joins (own-row RLS).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user || cancelled) return;
      const { data } = await supabase
        .from("plan_waitlist")
        .select("plan_id")
        .eq("user_id", auth.user.id);
      if (!cancelled && data) setJoined(data.map((r) => r.plan_id as string));
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  // Annual-first: the toggle defaults to annual (two months free).
  const [annual, setAnnual] = useState(true);
  const [region, setRegion] = useState<(typeof PPP_REGIONS)[number]>(PPP_REGIONS[0]);

  const waitlist = useMutation({
    mutationFn: async (planId: WaitlistPlanId) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        navigate({ to: "/auth", search: { next: "/pricing" } });
        return;
      }
      const { error } = await supabase
        .from("plan_waitlist")
        .insert({ plan_id: planId, user_id: auth.user.id, email: auth.user.email ?? null });
      if (error) {
        // Already joined (unique user+plan): success state, not an error.
        if (isDuplicateJoinError(error)) {
          setJoined((j) => withJoined(j, planId));
          toast.success("You're already on the launch waitlist for this plan.");
          return;
        }
        throw error;
      }
      setJoined((j) => withJoined(j, planId));
      toast.success("You're on the launch waitlist — we'll email you when checkout opens.");
    },
    onError: (e) =>
      toast.error(
        e instanceof Error && /plan_waitlist|does not exist|schema cache/i.test(e.message)
          ? "The waitlist is launching with checkout configuration — please try again shortly."
          : "We couldn't join the waitlist. Please try again.",
      ),
  });

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <div className="flex flex-wrap justify-between gap-5">
        <div>
          <p className="font-mono text-xs text-signal">PLANS / BUILDER ECONOMY</p>
          <h1 className="mt-3 text-4xl font-bold">Small steps. Bigger possibilities.</h1>
          <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
            Free tools are live. Paid plans are draft prices — checkout opens at launch and no
            payment is taken today. Annual billing saves two months.
          </p>
        </div>
        <div
          className="flex self-end rounded border border-border p-1"
          role="group"
          aria-label="Billing period"
        >
          <Button
            size="sm"
            variant={!annual ? "default" : "ghost"}
            onClick={() => setAnnual(false)}
          >
            Monthly
          </Button>
          <Button size="sm" variant={annual ? "default" : "ghost"} onClick={() => setAnnual(true)}>
            Annual · 2 months free
          </Button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
        <label htmlFor="ppp-region">Display prices for:</label>
        <select
          id="ppp-region"
          value={region.code}
          onChange={(e) =>
            setRegion(PPP_REGIONS.find((r) => r.code === e.target.value) ?? PPP_REGIONS[0])
          }
          className="rounded border border-input bg-card px-2 py-1.5"
        >
          {PPP_REGIONS.map((r) => (
            <option key={r.code} value={r.code}>
              {r.label}
            </option>
          ))}
        </select>
        <span className="text-xs text-muted-foreground">
          Regional purchasing-power display only — final regional pricing is set at checkout.
        </span>
      </div>

      <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {PLANS.map((t) => {
          const displayMonthly = pppDisplayUsd(
            monthlyEquivalentUsd(t.monthlyUsd, annual),
            region.multiplier,
          );
          return (
            <article
              key={t.id}
              className={`flex flex-col rounded-md border bg-card p-5 ${t.name === "Student Pro" ? "border-signal" : "border-border"}`}
            >
              <p className="font-mono text-[10px] text-signal">
                {t.monthlyUsd === 0 ? "LIVE NOW" : "PLANNED TIER"}
              </p>
              <h2 className="mt-4 text-lg font-bold">{t.name}</h2>
              <p className="mt-5 text-3xl font-bold">
                {t.monthlyUsd === 0
                  ? "Free"
                  : `$${displayMonthly.toFixed(displayMonthly % 1 ? 2 : 0)}`}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t.monthlyUsd === 0
                  ? t.note
                  : annual
                    ? `USD / month, billed $${pppDisplayUsd(annualPriceUsd(t.monthlyUsd), region.multiplier).toFixed(0)} yearly · draft`
                    : "USD / month · draft estimate"}
              </p>
              <ul className="mb-7 mt-6 flex-1 space-y-3">
                {t.items.map((i) => (
                  <li key={i} className="flex gap-2 text-xs leading-5">
                    <Check className="mt-0.5 size-3 shrink-0 text-signal" />
                    {i}
                  </li>
                ))}
              </ul>
              {t.monthlyUsd === 0 ? (
                <Button asChild variant="default" size="sm">
                  <Link to="/dashboard">
                    Start building
                    <ArrowUpRight />
                  </Link>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={waitlist.isPending || joined.includes(t.id)}
                  onClick={() => waitlist.mutate(t.id)}
                >
                  {joined.includes(t.id) ? "On the launch waitlist ✓" : "Join launch waitlist"}
                  <ArrowUpRight />
                </Button>
              )}
            </article>
          );
        })}
      </div>

      <section className="mt-10 rounded-md border border-border bg-card p-6">
        <p className="font-mono text-[10px] text-signal">INSTITUTIONS</p>
        <h2 className="mt-2 text-xl font-bold">
          Lab Packs — from ${LAB_PACK_ANNUAL_USD.min.toLocaleString()}/yr, up to $
          {LAB_PACK_ANNUAL_USD.flagship.toLocaleString()}+/yr
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
          For schools, universities and districts running real builds at scale. Final scope and
          pricing are confirmed together before checkout — joining the waitlist costs nothing and
          charges nothing.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {LAB_PACK_EXAMPLES.map((ex) => (
            <div key={ex.name} className="border border-border p-4">
              <p className="font-semibold">
                {ex.name} · from ${ex.annualFromUsd.toLocaleString()}/yr
              </p>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">{ex.detail}</p>
            </div>
          ))}
        </div>
        <Button
          className="mt-5"
          variant="outline"
          disabled={waitlist.isPending || joined.includes("lab-pack")}
          onClick={() => waitlist.mutate("lab-pack")}
        >
          {joined.includes("lab-pack")
            ? "Lab Pack waitlist — you're in ✓"
            : "Join the Lab Pack waitlist"}
          <ArrowUpRight />
        </Button>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="rounded-md border border-border bg-card p-6">
          <h2 className="flex items-center gap-2 font-bold">
            <Moon className="size-4 text-signal" /> {HIBERNATE.name} — ${HIBERNATE.monthlyUsd}/mo
            planned
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Between builds? Hibernate keeps your workspace, evidence and streaks safe for
            $3.99/month instead of a full plan. Toggle it any time in your wallet — not charged
            until checkout launches.
          </p>
        </div>
        <div className="rounded-md border border-border bg-card p-6">
          <h2 className="flex items-center gap-2 font-bold">
            <Users className="size-4 text-signal" /> Team seats — ${TEAM_SEAT_USD.min}–$
            {TEAM_SEAT_USD.max}/seat/mo planned
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Add teammates to a Founder workspace for a per-seat add-on in the $8–$12 range. Final
            prices are confirmed before checkout opens.
          </p>
        </div>
      </section>

      <section className="mt-12 grid gap-8 border-y border-border py-8 md:grid-cols-3">
        <div>
          <h2 className="font-bold">Preview first</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Monthly Drops offer 1–5 credit interactive previews before any full render, export or
            video generation. Failed charged attempts are refunded automatically.
          </p>
        </div>
        <div>
          <h2 className="flex items-center gap-2 font-bold">
            <Lock className="size-4 text-signal" /> 25% rollover cap
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Paid credit rollover is capped at 25% of the monthly allowance for one cycle — on a
            120-credit allowance that's up to {rolloverCredits(120, 120)} credits carried over.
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
