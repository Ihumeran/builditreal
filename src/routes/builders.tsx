import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { UserPlus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/platform";
import { currentUser, showError } from "@/lib/builder-data";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
export const Route = createFileRoute("/builders")({
  head: () =>
    pageHead(
      "Builder Radar",
      "Discover opt-in builders, teammates and co-founders by their skills and projects.",
    ),
  component: Builders,
});
function Builders() {
  const [text, setText] = useState("");
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["builders"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("builder_directory");
      if (error) throw error;
      return data ?? [];
    },
  });
  const follow = useMutation({
    mutationFn: async (id: string) => {
      const u = await currentUser();
      if (u.id === id) throw new Error("This is your own profile.");
      const { error } = await supabase
        .from("builder_follows")
        .upsert({ user_id: u.id, following_id: id }, { ignoreDuplicates: true });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["shorts"] });
      toast.success("Following builder");
    },
    onError: showError,
  });
  const list =
    q.data?.filter((b) =>
      `${b.display_name} ${b.stack} ${b.building} ${b.helps} ${b.looking_for}`
        .toLowerCase()
        .includes(text.toLowerCase()),
    ) ?? [];
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <p className="font-mono text-xs text-signal">TEAMMATE / CO-FOUNDER RADAR</p>
      <h1 className="mt-3 text-4xl font-bold">Find your people.</h1>
      <div className="mt-7 flex flex-wrap gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3 rounded border border-input bg-card px-3">
          <Search className="size-4 text-signal" />
          <input
            aria-label="Search builders"
            value={text}
            maxLength={200}
            onChange={(e) => setText(e.target.value)}
            placeholder="Skills, projects or interests"
            className="w-full bg-transparent py-3 text-sm outline-hidden"
          />
        </div>
        <Button asChild variant="outline">
          <Link to="/profile">My builder profile</Link>
        </Button>
      </div>
      <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.map((b) => (
          <article key={b.user_id} className="rounded-md border border-border bg-card p-6">
            <h2 className="text-xl font-bold">{b.display_name || "Builder"}</h2>
            <p className="mt-3 text-sm text-muted-foreground">{b.bio}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {b.stack
                .split(",")
                .filter(Boolean)
                .map((s, i) => (
                  <span
                    key={i}
                    className="border border-signal/30 px-2 py-1 text-[10px] text-signal"
                  >
                    {s.trim()}
                  </span>
                ))}
            </div>
            <p className="mt-5 text-xs text-signal">WHAT I’M BUILDING NOW</p>
            <p className="mt-2 text-sm">{b.building || "Exploring my next build"}</p>
            <div className="mt-5 space-y-3 border-t border-border pt-4 text-xs">
              <p>
                <span className="text-muted-foreground">I can help with: </span>
                {b.helps || "Not listed"}
              </p>
              <p>
                <span className="text-muted-foreground">Looking for: </span>
                {b.looking_for || "Not listed"}
              </p>
            </div>
            <Button variant="outline" className="mt-5" onClick={() => follow.mutate(b.user_id)}>
              <UserPlus />
              Follow builder
            </Button>
          </article>
        ))}
      </div>
      {q.isPending && <p className="mt-6">Finding builders…</p>}
      {q.isError && <p className="mt-6 text-destructive">Could not load builders.</p>}
      {q.isSuccess && list.length === 0 && (
        <p className="mt-8 border-y border-border py-8 text-sm text-muted-foreground">
          No matching public profiles yet. You can join the directory from your builder profile.
        </p>
      )}
    </div>
  );
}
