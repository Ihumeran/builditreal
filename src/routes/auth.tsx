import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SignIn, SignUp } from "@clerk/clerk-react";
import { Button } from "@/components/ui/button";
import { AUTH_NOT_CONFIGURED_MESSAGE, safeNext } from "@/lib/auth-helpers";
import { useAppAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { next?: string } => {
    const next = safeNext(search["next"]);
    return next ? { next } : {};
  },
  head: () => ({
    meta: [
      { title: "Sign in — Build It Real" },
      { name: "description", content: "Sign in to save your projects, streaks and certificates." },
      { property: "og:title", content: "Sign in — Build It Real" },
      { property: "og:description", content: "Save your projects, streaks and certificates." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

/**
 * Auth is handled by Clerk (see lib/auth-context.tsx). Email
 * confirmation + auth emails live in Clerk now — Supabase SMTP is no
 * longer involved. `next` keeps its same-site-only validation, and a
 * completed Clerk session forwards to the destination below.
 */
function AuthPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const destination = next ?? "/dashboard";
  const auth = useAppAuth();
  const [mode, setMode] = useState<"in" | "up">("in");

  // Arriving back from an email-confirmation or OAuth link with a live
  // Clerk session should land on the destination, not the sign-in form.
  useEffect(() => {
    if (auth.isLoaded && auth.isSignedIn) {
      navigate({ href: destination });
    }
  }, [auth.isLoaded, auth.isSignedIn, destination, navigate]);

  return (
    <div className="bg-blueprint flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm border border-border bg-card p-8">
        <h1 className="text-2xl font-bold">{mode === "in" ? "Sign in" : "Create account"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Save projects, streaks and certificates.
        </p>
        {!auth.configured ? (
          <p className="mt-6 text-sm">{AUTH_NOT_CONFIGURED_MESSAGE}</p>
        ) : !auth.isLoaded ? (
          <p className="mt-6 text-sm text-muted-foreground">Loading…</p>
        ) : mode === "in" ? (
          <div className="mt-6">
            <SignIn routing="virtual" fallbackRedirectUrl={destination} />
          </div>
        ) : (
          <div className="mt-6">
            <SignUp routing="virtual" fallbackRedirectUrl={destination} />
          </div>
        )}
        {auth.configured && (
          <Button
            onClick={() => setMode(mode === "in" ? "up" : "in")}
            className="mt-4 text-sm underline"
          >
            {mode === "in" ? "New here? Create an account" : "Have an account? Sign in"}
          </Button>
        )}
      </div>
    </div>
  );
}
