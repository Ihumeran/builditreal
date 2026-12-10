import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Menu, X, ArrowUpRight, Blocks } from "lucide-react";
import { Button } from "@/components/ui/button";
const links = [
  { to: "/", label: "Overview" },
  { to: "/problems", label: "Challenge Atlas" },
  { to: "/shorts", label: "Build Shorts" },
  { to: "/playground", label: "AI Suite" },
  { to: "/learning", label: "Learn" },
  { to: "/roadmap", label: "Monthly Drops" },
  { to: "/studios", label: "Studios" },
  { to: "/teams", label: "Teams" },
] as const;
export function SiteNav() {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setSignedIn(!!data.user));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSignedIn(!!s));
    return () => data.subscription.unsubscribe();
  }, []);
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-5 px-5 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2.5 font-bold">
          <span className="grid size-9 place-items-center rounded border border-signal/40 bg-signal/10 text-signal">
            <Blocks className="size-5" />
          </span>
          <span className="text-lg">
            Build It Real<span className="ml-1 text-signal">.</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-5 xl:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="text-xs font-medium text-muted-foreground hover:text-foreground"
              activeProps={{ className: "text-signal" }}
              activeOptions={{ exact: true }}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 xl:flex">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/pricing">Plans</Link>
          </Button>
          <Button asChild size="sm">
            <Link to={signedIn ? "/dashboard" : "/auth"}>
              {signedIn ? "Dashboard" : "Start building"}
              <ArrowUpRight />
            </Link>
          </Button>
          {signedIn && (
            <Button variant="ghost" size="sm" onClick={signOut}>
              Sign out
            </Button>
          )}
        </div>
        <Button
          className="xl:hidden"
          size="icon"
          variant="ghost"
          aria-label="Toggle menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </Button>
      </div>
      {open && (
        <nav className="grid gap-1 border-t border-border px-5 py-4 sm:grid-cols-2 xl:hidden">
          {links.map((l) => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="py-2 text-sm">
              {l.label}
            </Link>
          ))}
          <Link to="/hackathons" onClick={() => setOpen(false)}>
            Hackathons
          </Link>
          <Link to="/pricing" onClick={() => setOpen(false)}>
            Plans & credits
          </Link>
          <Link
            to={signedIn ? "/dashboard" : "/auth"}
            onClick={() => setOpen(false)}
            className="py-2 text-signal"
          >
            {signedIn ? "My dashboard" : "Sign in"}
          </Link>
          {signedIn && (
            <Button variant="ghost" onClick={signOut}>
              Sign out
            </Button>
          )}
        </nav>
      )}
    </header>
  );
}
