import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { clerkUserIdFromToken, getClerkToken } from "@/lib/clerk-token";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const userId = clerkUserIdFromToken(await getClerkToken());
    if (!userId) {
      const next = typeof window !== "undefined" ? window.location.pathname : "/dashboard";
      throw redirect({
        to: "/auth",
        search: next && next !== "/" && next !== "/auth" ? { next } : {},
      });
    }
  },
  component: () => <Outlet />,
});
