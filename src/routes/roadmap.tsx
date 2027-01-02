import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Cpu, Lock, Check, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DROPS, pageHead } from "@/lib/platform";
import { currentUser, showError } from "@/lib/builder-data";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
export const Route = createFileRoute("/roadmap")({
  head: () =>
    pageHead(
      "Monthly Drops",
      "Explore the eight-month Build It Real rollout and reserve a one-time trial.",
    ),
  component: Roadmap,
});
function Roadmap() {
  const [selected, setSelected] = useState<string>("code");
  const drop = DROPS.find((d) => d.id === selected) ?? DROPS[0];
  const reserve = useMutation({
    mutationFn: async () => {
      const u = await currentUser();
      const { error } = await supabase
        .from("drop_reservations")
        .upsert(
          { user_id: u.id, drop_id: drop.id },
          { onConflict: "user_id,drop_id", ignoreDuplicates: true },
        );
      if (error) throw error;
    },
    onSuccess: () => toast.success("Your one-time trial is reserved. No credits charged."),
    onError: showError,
  });
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <p className="font-mono text-xs text-signal">BUILDING THE NEXT EIGHT MONTHS</p>
      <h1 className="mt-3 text-4xl font-bold">One ecosystem. New possibilities.</h1>
      <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
        I’m launching the essentials first, then adding deeper tools month by month. The Science Lab
        and AI Creation previews (3D/CAD and Video AI) are live in Drop Studios now; every other
        drop below is Coming Soon with free trial reservations open.
      </p>
      <div className="mt-8 flex items-center gap-4 border-y border-border py-5">
        <span className="rounded border border-signal/40 bg-signal/10 px-3 py-2 font-mono text-xs text-signal">
          MONTH 01 · LIVE
        </span>
        <p className="text-sm">Accounts · Projects · Challenge Atlas · AI Suite · Build Shorts</p>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-2">
          {DROPS.map((d) => (
            <Button
              key={d.id}
              variant={d.id === selected ? "secondary" : "ghost"}
              onClick={() => setSelected(d.id)}
              className="h-auto w-full justify-start whitespace-normal border border-border p-4 text-left"
            >
              <span className="mr-3 font-mono text-xs text-signal">M0{d.month}</span>
              <span
                className={`mr-3 px-1.5 py-0.5 font-mono text-[10px] ${
                  d.status === "live"
                    ? "bg-signal text-signal-foreground"
                    : "border border-border text-muted-foreground"
                }`}
              >
                {d.status === "live" ? "LIVE" : "SOON"}
              </span>
              <div>
                <p className="font-semibold">{d.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{d.subtitle}</p>
              </div>
            </Button>
          ))}
        </div>
        <section className="self-start border-y border-border py-7">
          <Cpu className="size-10 text-signal" />
          <p className="mt-6 font-mono text-xs text-muted-foreground">
            MONTH 0{drop.month} / {drop.status === "live" ? "LIVE PREVIEW" : "COMING SOON"}
          </p>
          <h2 className="mt-3 text-3xl font-bold">{drop.title}</h2>
          <p className="mt-3 text-muted-foreground">{drop.subtitle}</p>
          <div className="mt-8 space-y-4 text-sm">
            <p className="flex gap-3">
              <Check className="size-4 text-signal" />
              One trial reservation per account, per drop
            </p>
            <p className="flex gap-3">
              <Check className="size-4 text-signal" />
              Planned direction preview: {drop.cost} credit{drop.cost > 1 ? "s" : ""}
            </p>
            <p className="flex gap-3">
              <Lock className="size-4 text-muted-foreground" />
              {drop.status === "live"
                ? "Previews spend trial credits per attempt; full exports open at release"
                : "Nothing runs yet — reserving costs no credits"}
            </p>
          </div>
          {drop.status === "live" ? (
            <Button asChild className="mt-8">
              <Link to="/studios">
                Open the live {drop.id === "science" ? "Science Lab" : "Creation Studio"} preview
                <ArrowUpRight />
              </Link>
            </Button>
          ) : (
            <Button className="mt-8" onClick={() => reserve.mutate()} disabled={reserve.isPending}>
              Reserve free trial
              <ArrowUpRight />
            </Button>
          )}
          <Button asChild variant="ghost" className="mt-3">
            <Link to="/pricing">Explore plans</Link>
          </Button>
          <p className="mt-4 text-xs text-muted-foreground">
            {drop.status === "live"
              ? "Previews are charged per attempt (see Drop Studios). No payment is taken."
              : "No render runs and no credits are spent by reserving."}
          </p>
        </section>
      </div>
    </div>
  );
}
