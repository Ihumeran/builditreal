import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Wallet as WalletIcon, Copy, Moon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { initializeBuilder, currentUser, showError } from "@/lib/builder-data";
import { useServerFn } from "@tanstack/react-start";
import { getMySignupCheck } from "@/lib/signup-check.functions";
import { invitesToNextMilestone } from "@/lib/credits";
import { HIBERNATE } from "@/lib/plans";
import { pageHead, trialActive } from "@/lib/platform";
import { toast } from "sonner";
export const Route = createFileRoute("/_authenticated/wallet")({
  head: () =>
    pageHead("Credit Wallet", "Your credit balance, trial status, referrals and usage ledger."),
  component: Wallet,
});
function Wallet() {
  const qc = useQueryClient();
  const loadSignupCheck = useServerFn(getMySignupCheck);
  const q = useQuery({
    queryKey: ["wallet"],
    queryFn: async () => {
      await initializeBuilder();
      const user = await currentUser();
      const [w, e, r, s] = await Promise.all([
        supabase.from("builder_wallets").select("*").single(),
        supabase.from("credit_events").select("*").order("created_at", { ascending: false }),
        supabase.from("builder_referrals").select("*"),
        supabase.from("builder_settings").select("*").single(),
      ]);
      const error = w.error ?? e.error ?? r.error ?? s.error;
      if (error) throw error;
      const signupCheck = await loadSignupCheck().catch(() => null);
      return {
        user,
        wallet: w.data,
        events: e.data ?? [],
        referrals: r.data ?? [],
        settings: s.data,
        signupCheck,
      };
    },
  });
  const hibernate = useMutation({
    mutationFn: async () => {
      if (!q.data) return;
      const { error } = await supabase
        .from("builder_settings")
        .update({ hibernate: !q.data.settings?.hibernate })
        .eq("user_id", q.data.user.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["wallet"] }),
    onError: showError,
  });
  if (q.isPending) return <p className="p-10">Loading wallet…</p>;
  if (q.isError) return <p className="p-10">Could not load wallet.</p>;
  const d = q.data;
  const verified = d.referrals.filter((r) => r.verified_at).length;
  const barsFilled = verified > 0 && verified % 4 === 0 ? 4 : verified % 4;
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <p className="font-mono text-xs text-signal">CREDITS / BUILDER ECONOMY</p>
      <h1 className="mt-3 text-4xl font-bold">My credit wallet</h1>
      {d.signupCheck?.status === "review" && (
        <div className="mt-6 border border-amber-500/50 bg-amber-500/10 p-5 text-sm" role="alert">
          <strong>Account under review.</strong>{" "}
          {d.signupCheck.reason ?? "We flagged duplicate signup signals on this account."} Credit
          spending is paused while we check — your projects, profile and the free Idea Giver and
          Researcher tools keep working. If this is a shared school or family device, no action is
          needed: reviews are cleared manually.
        </div>
      )}
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section className="border-y border-border py-7">
          <WalletIcon className="text-signal" />
          <p className="mt-5 text-6xl font-bold">
            {d.wallet?.balance ?? 0}
            <span className="ml-3 text-base text-muted-foreground">credits</span>
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            {d.wallet?.plan} ·{" "}
            {d.wallet && trialActive(d.wallet.trial_started_at, Date.now())
              ? "7-day trial active"
              : "Trial ended — free Idea Giver and Researcher remain available"}
          </p>
          <Button variant="outline" className="mt-6" onClick={() => hibernate.mutate()}>
            <Moon />
            {d.settings?.hibernate ? "Resume building" : "Enable Hibernate Mode"}
          </Button>
          <p className="mt-3 text-xs text-muted-foreground">
            Hibernate Mode is planned at ${HIBERNATE.monthlyUsd}/mo (not charged yet). For now this
            saves your preference and hides your public profile; it does not pause the trial clock.
          </p>
        </section>
        <section className="border-y border-border py-7">
          <h2 className="text-xl font-bold">Build together. Earn together.</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            4 verified active invitees = 10 bonus credits. An invitee becomes active after
            completing a project milestone.
          </p>
          <p className="mt-6 text-3xl font-bold">
            {verified}
            <span className="ml-2 text-sm text-muted-foreground">
              verified / {d.referrals.length} joined
            </span>
          </p>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((n) => (
              <div key={n} className={`h-2 ${n < barsFilled ? "bg-signal" : "bg-muted"}`} />
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {invitesToNextMilestone(verified)} more verified invitee
            {invitesToNextMilestone(verified) === 1 ? "" : "s"} to your next 10 credits.
          </p>
          <Button
            className="mt-6"
            variant="outline"
            onClick={async () => {
              await navigator.clipboard.writeText(
                `${window.location.origin}/invite?ref=${d.wallet?.referral_code}`,
              );
              toast.success("Referral link copied");
            }}
          >
            <Copy />
            Copy my invite link
          </Button>
          <p className="mt-3 text-xs text-muted-foreground">
            Self-referrals and repeat invitees do not earn credits.
          </p>
        </section>
      </div>
      <section className="mt-10">
        <h2 className="text-xl font-bold">Credit activity</h2>
        <div className="mt-4 divide-y divide-border border-y border-border">
          {d.events.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              No credit activity yet. Your trial starts with 120 credits.
            </p>
          ) : (
            d.events.map((e) => (
              <div key={e.id} className="flex justify-between gap-4 py-4 text-sm">
                <div>
                  <p>{e.reason}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(e.created_at).toLocaleString()}
                  </p>
                </div>
                <span className={e.amount > 0 ? "text-signal" : ""}>
                  {e.amount > 0 ? "+" : ""}
                  {e.amount}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
