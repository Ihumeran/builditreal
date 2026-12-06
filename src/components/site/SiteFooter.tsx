import { Link } from "@tanstack/react-router";
export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-7xl flex-wrap items-start justify-between gap-8 px-5 py-10 lg:px-8">
        <div>
          <p className="text-lg font-bold">
            Build It Real<span className="text-signal">.</span>
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            My ecosystem for people who make things happen.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs text-muted-foreground">
          <Link to="/workspace">Workspace</Link>
          <Link to="/builders">Builder Radar</Link>
          <Link to="/arena">Challenge Arena</Link>
          <Link to="/ecosystem">Builder Ecosystem</Link>
          <Link to="/hackathons">Hackathons</Link>
          <Link to="/learning">Learning & opportunities</Link>
          <Link to="/roadmap">Roadmap</Link>
          <Link to="/pricing">Plans</Link>
          <Link to="/owner">Owner Intelligence</Link>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3 border-t border-border px-5 py-5 font-mono text-[10px] text-muted-foreground lg:px-8">
        <span>© 2026 Build It Real · Founded by Mohammed Maaz</span>
        <span>Launch-day tools live / Monthly Drops in development</span>
      </div>
    </footer>
  );
}
