import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

/** Only same-site absolute paths may be used as the post-login destination. */
function safeNext(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.length > 200) return undefined;
  return raw;
}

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

const GoogleG = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.930-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.760 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.240 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

function AuthPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const destination = next ?? "/dashboard";

  function goToDestination() {
    // `next` is validated above to be a same-site path.
    navigate({ href: destination });
  }

  // Arriving back from an email-confirmation or OAuth link with a live
  // session should land on the destination, not the sign-in form.
  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled && data.session) goToDestination();
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (mode === "up") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth${next ? `?next=${encodeURIComponent(next)}` : ""}`,
          data: { display_name: name.trim() },
        },
      });
      if (error) setMsg(error.message);
      else if (data.session) goToDestination();
      else setMsg("Check your email to confirm your account, then sign in.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg(error.message);
      else goToDestination();
    }
    setBusy(false);
  }

  async function social(provider: "google" | "lovable") {
    const r = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (r.error)
      return setMsg(
        "Social sign-in is unavailable right now. Please create your account or sign in with email and password instead.",
      );
    if (r.redirected) return;
    goToDestination();
  }

  return (
    <div className="bg-blueprint flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm border border-border bg-card p-8">
        <h1 className="text-2xl font-bold">{mode === "in" ? "Sign in" : "Create account"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Save projects, streaks and certificates.
        </p>
        <div className="mt-6 space-y-2">
          <Button
            type="button"
            onClick={() => social("google")}
            variant="outline"
            className="h-10 w-full"
          >
            <GoogleG /> Continue with Google
          </Button>
          <Button
            type="button"
            onClick={() => social("lovable")}
            variant="outline"
            className="h-10 w-full"
          >
            <LovableMark className="size-[18px]" /> Continue with Lovable
          </Button>
        </div>
        <p className="my-4 text-center font-mono text-xs text-muted-foreground">or</p>
        <form onSubmit={submit} className="space-y-3">
          {mode === "up" && (
            <label className="block text-sm">
              Display name
              <input
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full border border-input bg-background p-2"
              />
            </label>
          )}
          <label className="block text-sm">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full border border-input bg-background p-2"
            />
          </label>
          <label className="block text-sm">
            Password
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full border border-input bg-background p-2"
            />
          </label>
          <Button
            disabled={busy}
            className="w-full bg-signal py-2 font-semibold text-signal-foreground disabled:opacity-50"
          >
            {mode === "in" ? "Sign in" : "Sign up"}
          </Button>
        </form>
        {msg && <p className="mt-3 text-sm">{msg}</p>}
        <Button
          onClick={() => setMode(mode === "in" ? "up" : "in")}
          className="mt-4 text-sm underline"
        >
          {mode === "in" ? "New here? Create an account" : "Have an account? Sign in"}
        </Button>
      </div>
    </div>
  );
}
