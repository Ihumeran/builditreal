import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
export const getOwnerMetrics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: allowed, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (error || !allowed) return { allowed: false as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [p, b, m, e, c, r] = await Promise.all([
      supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("projects").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("build_posts").select("*", { count: "exact", head: true }),
      supabaseAdmin
        .from("credit_events")
        .select("amount,reason,created_at")
        .order("created_at", { ascending: false })
        .limit(30),
      supabaseAdmin.from("signup_checks").select("*", { count: "exact", head: true }),
      supabaseAdmin
        .from("ecosystem_requests")
        .select("id,title,details,kind,status,created_at")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    if (p.error ?? b.error ?? m.error ?? e.error ?? c.error ?? r.error)
      throw new Error("Metrics could not be loaded");
    return {
      allowed: true as const,
      users: p.count ?? 0,
      projects: b.count ?? 0,
      posts: m.count ?? 0,
      checks: c.count ?? 0,
      events: e.data ?? [],
      requests: r.data ?? [],
    };
  });
