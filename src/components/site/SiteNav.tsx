import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Menu, X } from "lucide-react";

const links = [
  { to: "/", label: "Home" },
  { to: "/problems", label: "Problems" },
  { to: "/hackathons", label: "Hackathons" },
  { to: "/playground", label: "AI Playground" },
  { to: "/pricing", label: "Pricing" },
  { to: "/workspace", label: "My Workspace" },
] as const;

function useSignedIn() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setSignedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);
  return signedIn;
}

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const signedIn = useSignedIn();
  const qc = useQueryClient();
  const navigate = useNavigate();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  const authCta = signedIn ? (
    <button onClick={signOut} className="text-sm font-semibold underline-offset-4 hover:underline">Sign out</button>
  ) : (
    <Link to="/auth" className="bg-ink px-4 py-2 text-sm font-semibold text-ink-foreground hover:bg-signal">Sign in</Link>
  );
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 font-bold tracking-tight">
          <span className="grid size-8 place-items-center bg-signal font-mono text-sm text-signal-foreground">BR</span>
          <span>Build It Real</span>
        </Link>
        <nav className="hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "text-foreground underline decoration-signal decoration-2 underline-offset-8" }}
              activeOptions={{ exact: true }}
            >
              {l.label}
            </Link>
          ))}
          {authCta}
        </nav>
        <button className="md:hidden" aria-label="Toggle menu" onClick={() => setOpen((o) => !o)}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav className="flex flex-col border-t border-border px-4 py-3 md:hidden">
          {links.map((l) => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="py-2 font-medium">
              {l.label}
            </Link>
          ))}
          <div className="py-2">{authCta}</div>
        </nav>
      )}
    </header>
  );
}
