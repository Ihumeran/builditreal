import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Handshake, ShieldCheck, Package, Layers, ArrowUpRight, Briefcase } from "lucide-react";
import { DEFENSE_BADGE_USD, blueprintCreatorPayoutUsd, sponsorFeeUsd } from "@/lib/plans";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/platform";
import { currentUser, showError } from "@/lib/builder-data";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";
import { toast } from "sonner";
export const Route = createFileRoute("/_authenticated/ecosystem")({
  head: () =>
    pageHead(
      "Builder Ecosystem",
      "Submit sponsorship, engineering defense, blueprint and component requests.",
    ),
  component: Ecosystem,
});
const modes = [
  {
    id: "sponsor",
    name: "Sponsor This Build",
    icon: Handshake,
    detail:
      "Propose compute or material backing. A 10% platform fee is tracked on confirmed sponsorships.",
  },
  {
    id: "scouting",
    name: "Talent Scouting Inquiry",
    icon: Briefcase,
    detail:
      "Companies: introduce yourself and the builders you're looking for. No builder data is shared without consent.",
  },
  {
    id: "defense",
    name: "Engineering / Research Defense",
    icon: ShieldCheck,
    detail: "Submit your evidence for manual review. Badges are not automatically awarded.",
  },
  {
    id: "template",
    name: "Template & Blueprint Store",
    icon: Layers,
    detail:
      "Submit a template or simulation blueprint for the future store. Paid sales are not open.",
  },
  {
    id: "parts",
    name: "Part Finder & Procurement",
    icon: Package,
    detail:
      "Submit a component requirement. No order is placed. Retailer links below are direct today; affiliate BOM links will be labeled when they launch.",
  },
];
function Ecosystem() {
  const [kind, setKind] = useState("sponsor");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [amount, setAmount] = useState("");
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["ecosystem"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ecosystem_requests")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const save = useMutation({
    mutationFn: async () => {
      const u = await currentUser();
      const parsedAmount = amount.trim() === "" ? null : Number(amount);
      const value = z
        .object({
          title: z.string().trim().min(1).max(200),
          details: z.string().trim().min(1).max(6000),
          amount_usd: z
            .number()
            .finite()
            .min(0)
            .max(1000000)
            .nullable()
            .refine(
              (v) =>
                kind !== "defense" ||
                v === null ||
                (v >= DEFENSE_BADGE_USD.min && v <= DEFENSE_BADGE_USD.max),
              `Defense badge review fee must be $${DEFENSE_BADGE_USD.min}–$${DEFENSE_BADGE_USD.max}`,
            ),
        })
        .parse({ title, details, amount_usd: Number.isFinite(parsedAmount) ? parsedAmount : null });
      // Omit the column when empty so submissions keep working even if
      // this code deploys moments before migration 0010 is applied.
      const row =
        value.amount_usd === null ? { title: value.title, details: value.details } : value;
      let { error } = await supabase
        .from("ecosystem_requests")
        .insert({ ...row, kind, user_id: u.id });
      if (error && value.amount_usd !== null) {
        // Pre-migration database: retry without the new column rather than
        // losing the whole request.
        const retry = await supabase.from("ecosystem_requests").insert({
          title: value.title,
          details: value.details,
          kind,
          user_id: u.id,
        });
        error = retry.error;
        if (!error)
          toast.warning(
            "Request saved, but the amount couldn't be stored yet — add it in the details.",
          );
      }
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ecosystem"] });
      setTitle("");
      setDetails("");
      setAmount("");
      toast.success("Request saved for owner review. No payment taken.");
    },
    onError: showError,
  });
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <p className="font-mono text-xs text-signal">SUPPORT / VERIFY / SHARE</p>
      <h1 className="mt-3 text-4xl font-bold">The builder ecosystem</h1>
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {modes.map(({ id, name, icon: Icon, detail }) => (
          <Button
            key={id}
            variant={kind === id ? "secondary" : "outline"}
            className="h-auto flex-col items-start whitespace-normal p-5 text-left"
            onClick={() => setKind(id)}
          >
            <Icon className="text-signal" />
            <p className="mt-3 font-bold">{name}</p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">{detail}</p>
          </Button>
        ))}
      </div>
      <div className="mt-9 grid gap-8 md:grid-cols-2">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <h2 className="text-xl font-bold">{modes.find((m) => m.id === kind)?.name}</h2>
          <label className="block text-sm">
            Build / request title
            <input
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-2 w-full rounded border border-input bg-card p-3"
            />
          </label>
          <label className="block text-sm">
            Details and supporting evidence
            <textarea
              required
              maxLength={6000}
              rows={5}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="mt-2 w-full rounded border border-input bg-card p-3"
            />
          </label>
          {(kind === "sponsor" || kind === "template" || kind === "defense") && (
            <label className="block text-sm">
              {kind === "sponsor"
                ? "Sponsorship amount (USD)"
                : kind === "template"
                  ? "Blueprint list price (USD)"
                  : `Verified Defense Badge fee (USD, $${DEFENSE_BADGE_USD.min}–$${DEFENSE_BADGE_USD.max})`}
              <input
                type="number"
                min={kind === "defense" ? DEFENSE_BADGE_USD.min : 0}
                max={kind === "defense" ? DEFENSE_BADGE_USD.max : 1000000}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-2 w-full rounded border border-input bg-card p-3"
              />
              {kind === "sponsor" && Number(amount) > 0 && (
                <span className="mt-1 block text-xs text-muted-foreground">
                  Platform fee (10%): ${sponsorFeeUsd(Number(amount)).toFixed(2)} — tracked at
                  review, nothing charged now.
                </span>
              )}
              {kind === "template" && Number(amount) > 0 && (
                <span className="mt-1 block text-xs text-muted-foreground">
                  You would receive 70% (${blueprintCreatorPayoutUsd(Number(amount)).toFixed(2)})
                  per sale; platform 30%.
                </span>
              )}
            </label>
          )}
          <Button disabled={save.isPending}>Submit for review</Button>
          <p className="text-xs text-muted-foreground">
            Manual owner review. No funds are transferred, no badge is guaranteed, and no vendor
            purchase is made.
          </p>
        </form>
        <section className="border-y border-border py-5">
          <h2 className="text-xl font-bold">My requests</h2>
          {q.data?.map((r) => (
            <div key={r.id} className="mt-5 border-b border-border pb-4">
              <p className="font-semibold">{r.title}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {r.kind} · {r.status} · {new Date(r.created_at).toLocaleDateString()}
                {r.amount_usd != null ? ` · $${Number(r.amount_usd).toFixed(2)}` : ""}
              </p>
            </div>
          ))}
          {q.data?.length === 0 && (
            <p className="mt-4 text-sm text-muted-foreground">No requests yet.</p>
          )}
          {q.isError && <p className="mt-4 text-destructive">Could not load requests.</p>}
          <p className="mt-8 text-xs font-semibold">Component & Lab BOM sources</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Direct retailer links today; affiliate BOM links land with the Manufacturing drop.
          </p>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-signal">
            <a href="https://www.digikey.com/" target="_blank" rel="noopener noreferrer">
              DigiKey <ArrowUpRight className="inline size-3" />
            </a>
            <a href="https://www.mouser.com/" target="_blank" rel="noopener noreferrer">
              Mouser <ArrowUpRight className="inline size-3" />
            </a>
            <a href="https://www.arduino.cc/" target="_blank" rel="noopener noreferrer">
              Arduino <ArrowUpRight className="inline size-3" />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
