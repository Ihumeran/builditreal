import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { showError } from "@/lib/builder-data";
import { z } from "zod";
import { toast } from "sonner";
import { ShieldCheck, Lock } from "lucide-react";
import { getOwnerMetrics } from "@/lib/owner.functions";
import { pageHead } from "@/lib/platform";
export const Route = createFileRoute("/_authenticated/owner")({
  head: () =>
    pageHead(
      "Owner Intelligence",
      "Restricted owner dashboard for platform activity and credit metrics.",
    ),
  component: Owner,
});
function Owner() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const review = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const clean = z.enum(["reviewing", "closed"]).parse(status);
      const { error } = await supabase
        .from("ecosystem_requests")
        .update({ status: clean })
        .eq("id", z.string().uuid().parse(id));
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["owner"] }),
    onError: showError,
  });
  const challenge = useMutation({
    mutationFn: async () => {
      const value = z
        .object({
          title: z.string().trim().min(1).max(200),
          description: z.string().trim().min(1).max(6000),
        })
        .parse({ title, description });
      const { error } = await supabase
        .from("builder_challenges")
        .insert({ ...value, category: "Company Challenge", kind: "sponsored" });
      if (error) throw error;
    },
    onSuccess: () => {
      setTitle("");
      setDescription("");
      toast.success("Sponsored challenge published");
    },
    onError: showError,
  });
  const load = useServerFn(getOwnerMetrics);
  const q = useQuery({ queryKey: ["owner"], queryFn: () => load() });
  if (q.isPending) return <p className="p-10">Checking owner access…</p>;
  if (q.isError) return <p className="p-10">Owner metrics are unavailable.</p>;
  if (!q.data.allowed)
    return (
      <div className="mx-auto max-w-xl px-5 py-20">
        <Lock className="text-signal" />
        <h1 className="mt-4 text-3xl font-bold">Owner access only</h1>
        <p className="mt-4 text-muted-foreground">
          This account does not have permission to view platform intelligence.
        </p>
      </div>
    );
  const d = q.data;
  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <ShieldCheck className="text-signal" />
      <h1 className="mt-4 text-4xl font-bold">Owner Intelligence</h1>
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { n: d.users, l: "Accounts" },
          { n: d.projects, l: "Projects" },
          { n: d.posts, l: "Build moments" },
          { n: d.checks, l: "Signup checks" },
          { n: d.signups30d, l: "New trials (30d)" },
          { n: d.dropJobs30d, l: "Drop jobs (30d)" },
          { n: d.failedJobs, l: "Failed AI jobs" },
          { n: d.flagged.length, l: "Flagged trials in review" },
        ].map((x) => (
          <div key={x.l} className="border border-border bg-card p-6">
            <p className="text-3xl font-bold">{x.n}</p>
            <p className="mt-2 text-xs text-muted-foreground">{x.l}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        Credit burn (30d): {d.creditBurn30d} credits · Refunds (30d): +{d.refunds30d}
      </p>
      <h2 className="mt-10 text-xl font-bold">Flagged trials (signup review)</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Duplicate-device/network signals only — review manually, never auto-ban. Clear a flag in the
        database (status = 'clear') once verified.
      </p>
      <div className="mt-4 divide-y divide-border">
        {d.flagged.length === 0 && (
          <p className="py-4 text-sm text-muted-foreground">No accounts currently flagged.</p>
        )}
        {d.flagged.map((f) => (
          <div key={f.user_id} className="py-4 text-sm">
            <p>
              <span className="font-mono text-xs">{f.user_id}</span> ·{" "}
              {new Date(f.created_at).toLocaleString()}
            </p>
            <p className="mt-1 text-muted-foreground">{f.review_reason ?? "Under review"}</p>
          </div>
        ))}
      </div>
      <h2 className="mt-10 text-xl font-bold">Recent failed AI jobs</h2>
      <div className="mt-4 divide-y divide-border">
        {d.recentFailures.length === 0 && (
          <p className="py-4 text-sm text-muted-foreground">No failed jobs recorded.</p>
        )}
        {d.recentFailures.map((f) => (
          <div key={f.id} className="flex flex-wrap justify-between gap-3 py-4 text-sm">
            <span>
              <span className="font-mono text-xs uppercase text-signal">{f.kind}</span>{" "}
              {new Date(f.created_at).toLocaleString()}
            </span>
            <span className="text-muted-foreground">{f.error ?? "Failed"}</span>
          </div>
        ))}
      </div>
      <h2 className="mt-10 text-xl font-bold">Credit activity</h2>
      <div className="mt-4 divide-y divide-border">
        {d.events.map((e, i) => (
          <div key={i} className="flex justify-between py-4 text-sm">
            <span>{e.reason}</span>
            <span>{e.amount}</span>
          </div>
        ))}
      </div>
      <h2 className="mt-10 text-xl font-bold">Ecosystem review queue</h2>
      <div className="mt-4 divide-y divide-border">
        {d.requests.map((r) => (
          <article key={r.id} className="py-5">
            <p className="font-semibold">{r.title}</p>
            <p className="mt-2 text-xs text-signal">
              {r.kind} · {r.status}
            </p>
            <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{r.details}</p>
            {r.amount_usd != null && (
              <p className="mt-2 text-xs text-muted-foreground">
                Amount: ${Number(r.amount_usd).toFixed(2)}
                {r.kind === "sponsor"
                  ? ` · 10% platform fee: $${(Number(r.amount_usd) * 0.1).toFixed(2)}`
                  : r.kind === "template"
                    ? ` · creator 70%: $${(Number(r.amount_usd) * 0.7).toFixed(2)}`
                    : ""}
              </p>
            )}
            <div className="mt-3 flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => review.mutate({ id: r.id, status: "reviewing" })}
              >
                Mark reviewing
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => review.mutate({ id: r.id, status: "closed" })}
              >
                Close request
              </Button>
            </div>
          </article>
        ))}
      </div>
      <form
        className="mt-10 max-w-2xl space-y-4 border-y border-border py-6"
        onSubmit={(e) => {
          e.preventDefault();
          challenge.mutate();
        }}
      >
        <h2 className="text-xl font-bold">Publish a sponsored challenge</h2>
        <input
          aria-label="Sponsored challenge title"
          required
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Sponsor and challenge title"
          className="w-full rounded border border-input bg-card p-3"
        />
        <textarea
          aria-label="Sponsored challenge description"
          required
          maxLength={6000}
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Verified sponsor, requirements and success criteria"
          className="w-full rounded border border-input bg-card p-3"
        />
        <Button disabled={challenge.isPending}>Publish sponsored challenge</Button>
      </form>
      <p className="mt-8 text-sm text-muted-foreground">
        Autonomous monitoring is not active. No background AI jobs run automatically.
      </p>
    </div>
  );
}
