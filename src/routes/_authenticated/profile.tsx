import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { initializeBuilder, currentUser, showError } from "@/lib/builder-data";
import { pageHead } from "@/lib/platform";
import { toast } from "sonner";
import { z } from "zod";
export const Route = createFileRoute("/_authenticated/profile")({
  head: () => pageHead("Builder Profile", "Your stack, current build and proof-of-work shelf."),
  component: Profile,
});
function Profile() {
  const qc = useQueryClient();
  const [visible, setVisible] = useState<boolean | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const q = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      await initializeBuilder();
      const u = await currentUser();
      const [s, p, c] = await Promise.all([
        supabase.from("builder_settings").select("*").single(),
        supabase.from("profiles").select("*").eq("id", u.id).single(),
        supabase.from("certificates").select("*"),
      ]);
      if (s.error ?? p.error ?? c.error) throw s.error ?? p.error ?? c.error;
      return { u, s: s.data, p: p.data, certificates: c.data ?? [] };
    },
  });
  const save = useMutation({
    mutationFn: async () => {
      if (!q.data) return;
      const val = (k: string, fallback: string) =>
        z
          .string()
          .trim()
          .max(k === "display_name" ? 80 : 1000)
          .parse(draft[k] ?? fallback);
      const d = q.data;
      const [s, p] = await Promise.all([
        supabase
          .from("builder_settings")
          .update({
            bio: val("bio", d.s?.bio ?? ""),
            stack: val("stack", d.s?.stack ?? ""),
            building: val("building", d.s?.building ?? ""),
            helps: val("helps", d.s?.helps ?? ""),
            looking_for: val("looking_for", d.s?.looking_for ?? ""),
            public_profile: visible ?? d.s?.public_profile ?? false,
          })
          .eq("user_id", d.u.id),
        supabase
          .from("profiles")
          .update({ display_name: val("display_name", d.p?.display_name ?? "") })
          .eq("id", d.u.id),
      ]);
      if (s.error ?? p.error) throw s.error ?? p.error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Builder profile saved");
    },
    onError: showError,
  });
  if (q.isPending) return <p className="p-10">Loading profile…</p>;
  if (q.isError) return <p className="p-10">Could not load profile.</p>;
  const fields = [
    { key: "display_name", label: "Display name", value: q.data.p?.display_name ?? "" },
    { key: "bio", label: "About me", value: q.data.s?.bio ?? "" },
    { key: "stack", label: "My stack (comma-separated badges)", value: q.data.s?.stack ?? "" },
    { key: "building", label: "What I’m building now", value: q.data.s?.building ?? "" },
    { key: "helps", label: "I can help with", value: q.data.s?.helps ?? "" },
    { key: "looking_for", label: "Looking for", value: q.data.s?.looking_for ?? "" },
  ];
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <p className="font-mono text-xs text-signal">BUILDER STOREFRONT</p>
      <h1 className="mt-3 text-4xl font-bold">My builder profile</h1>
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
          className="space-y-4"
        >
          {fields.map((f) => (
            <label key={f.key} className="block text-sm">
              {f.label}
              <input
                maxLength={f.key === "display_name" ? 80 : 1000}
                value={draft[f.key] ?? f.value}
                onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                className="mt-2 w-full rounded border border-input bg-card p-3"
              />
            </label>
          ))}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={visible ?? q.data.s?.public_profile ?? false}
              onChange={(e) => setVisible(e.target.checked)}
            />
            Show my profile in Builder Radar
          </label>
          <p className="text-xs text-muted-foreground">
            Your name and these profile fields become public only when you opt in. Your email,
            wallet and private projects stay private.
          </p>
          <Button disabled={save.isPending}>Save profile</Button>
        </form>
        <section className="border-y border-border py-6">
          <p className="text-xs text-signal">MY PROOF OF WORK</p>
          <h2 className="mt-3 text-2xl font-bold">
            {draft["display_name"] ?? q.data.p?.display_name}
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">{draft["bio"] ?? q.data.s?.bio}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {(draft["stack"] ?? q.data.s?.stack ?? "")
              .split(",")
              .filter(Boolean)
              .map((s, i) => (
                <span
                  key={i}
                  className="border border-signal/30 bg-signal/10 px-2 py-1 text-xs text-signal"
                >
                  {s.trim()}
                </span>
              ))}
          </div>
          <h3 className="mt-8 font-bold">Proof-of-Work shelf</h3>
          {q.data.certificates.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Your completed builds and certificates will appear here.
            </p>
          ) : (
            q.data.certificates.map((c) => (
              <div key={c.id} className="mt-4 border-l-2 border-signal pl-4">
                <p className="font-semibold">{c.project_title}</p>
                <p className="mt-1 text-xs text-muted-foreground">Awarded to {c.recipient_name}</p>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
