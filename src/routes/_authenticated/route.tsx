import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      const next = typeof window !== "undefined" ? window.location.pathname : "/dashboard";
      throw redirect({
        to: "/auth",
        search: next && next !== "/" && next !== "/auth" ? { next } : {},
      });
    }
  },
  component: () => <Outlet />,
});
