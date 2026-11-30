import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-ink text-ink-foreground">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3">
        <div>
          <p className="text-lg font-bold">Build It Real</p>
          <p className="mt-2 text-sm opacity-70">From real-world problems to real builds. Launch prototype.</p>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <p className="font-mono text-xs uppercase opacity-60">Explore</p>
          <Link to="/" className="hover:text-signal">Home</Link>
          <Link to="/problems" className="hover:text-signal">Problems Library</Link>
          <Link to="/hackathons" className="hover:text-signal">Hackathons</Link>
          <Link to="/playground" className="hover:text-signal">AI Playground</Link>
          <Link to="/pricing" className="hover:text-signal">Pricing & credits</Link>
        </div>
        <div className="text-sm">
          <p className="font-mono text-xs uppercase opacity-60">Status</p>
          <p className="mt-2 opacity-80">Launch Day: 5 AI assistants live. Heavy tools arrive as Monthly Drops.</p>
        </div>
      </div>
      <p className="border-t border-ink-foreground/10 py-4 text-center font-mono text-xs opacity-50">© 2026 Build It Real</p>
    </footer>
  );
}
