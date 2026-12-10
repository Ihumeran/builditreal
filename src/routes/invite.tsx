import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { currentUser, showError } from "@/lib/builder-data";
import { pageHead } from "@/lib/platform";
import { toast } from "sonner";
export const Route = createFileRoute("/invite")({
  validateSearch: (s: Record<string, unknown>): { ref?: string; team?: string } => {
    const r = z.string().uuid().safeParse(s["ref"]);
    const t = z.string().uuid().safeParse(s["team"]);
    return { ...(r.success ? { ref: r.data } : {}), ...(t.success ? { team: t.data } : {}) };
  },
  head: () =>
    pageHead(
      "Builder Invitation",
      "Accept a project invitation or join Build It Real through a builder referral.",
    ),
  component: Invitation,
});
function Invitation() {
  const s = Route.useSearch();
  const navigate = useNavigate();
  const accept = useMutation({
    mutationFn: async () => {
      await currentUser();
      const r = s.team
        ? await supabase.rpc("accept_build_invite", { invite_token: s.team })
        : await supabase.rpc("initialize_builder", s.ref ? { ref_code: s.ref } : {});
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      toast.success("Invitation accepted. Welcome to the team!");
      if (s.team) navigate({ to: "/teams" });
    },
    onError: showError,
  });
  return (
    <div className="mx-auto max-w-xl px-5 py-20">
      <h1 className="text-3xl font-bold">You’re invited to build.</h1>
      <p className="mt-4 text-muted-foreground">
        {s.team
          ? "Accept with the email address your teammate invited. Team links expire after 7 days."
          : "Join a builder’s community and make your first project."}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={() => accept.mutate()} disabled={accept.isPending}>
          Accept invitation
        </Button>
        <Button asChild variant="outline">
          <Link to="/auth">Sign in first</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to="/workspace">Open workspace</Link>
        </Button>
      </div>
      {accept.isSuccess && (
        <p className="mt-5 text-signal">Accepted — your account is connected.</p>
      )}
    </div>
  );
}
