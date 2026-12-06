import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { safeWebUrl } from "@/lib/platform";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/hackathons")({
  head: () => ({
    meta: [
      { title: "Hackathons — Build It Real" },
      {
        name: "description",
        content: "Hackathons happening now and coming up soon, with dates, prizes and links.",
      },
      { property: "og:title", content: "Hackathons — Build It Real" },
      { property: "og:description", content: "Live and upcoming hackathons to join." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Hackathons,
});

const fmt = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

function Hackathons() {
  const q = useQuery({
    queryKey: ["hackathons"],
    queryFn: async () => {
      const today = new Date().toISOString().slice(0, 10);
      const { data, error } = await supabase
        .from("hackathons")
        .select("*")
        .gte("ends_on", today)
        .order("ends_on");
      if (error) throw error;
      return data ?? [];
    },
  });
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="font-mono text-xs uppercase tracking-widest text-signal">Compete</p>
      <h1 className="mt-2 text-4xl font-bold">Hackathons</h1>
      <p className="mt-2 text-muted-foreground">
        Curated live and upcoming listings. Confirm availability and dates with each organizer.
      </p>
      {q.isPending && <p className="mt-8 text-muted-foreground">Loading hackathons…</p>}
      {q.isError && (
        <p className="mt-8 text-destructive">Couldn't load hackathons. Please refresh.</p>
      )}
      {q.isSuccess && q.data.length === 0 && (
        <p className="mt-8 text-muted-foreground">
          No open hackathons right now — check back soon.
        </p>
      )}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {q.data?.map((h) => {
          const live = !!h.starts_on && h.starts_on <= today;
          return (
            <article key={h.id} className="flex flex-col border border-border bg-card p-6">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`px-2 py-0.5 font-mono text-[10px] ${live ? "bg-signal text-signal-foreground" : "border border-border"}`}
                >
                  {live ? "LIVE NOW" : "UPCOMING"}
                </span>
                <span className="font-mono text-xs text-muted-foreground">{h.format}</span>
              </div>
              <h2 className="mt-3 text-lg font-bold">{h.name}</h2>
              <p className="text-sm text-muted-foreground">by {h.organizer}</p>
              <p className="mt-3 font-mono text-sm">
                {h.starts_on ? `${fmt(h.starts_on)} – ` : "Until "}
                {fmt(h.ends_on)}
                {h.prize && ` · ${h.prize}`}
              </p>
              <div className="mt-3 flex flex-wrap gap-1">
                {h.tags.map((t) => (
                  <span key={t} className="bg-secondary px-2 py-0.5 text-xs">
                    {t}
                  </span>
                ))}
              </div>
              <Button asChild>
                <a
                  href={safeWebUrl(h.url) ?? "https://devpost.com/hackathons"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-1 self-start bg-ink px-4 py-2 text-sm font-semibold text-ink-foreground hover:bg-signal"
                >
                  View & register <ExternalLink className="size-3" />
                </a>
              </Button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
