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
    const since30d = new Date(Date.now() - 30 * 86400000).toISOString();
    const [p, b, m, e, c, r, failedJobs, recentFailures, flagged, newWallets30d, dropJobs30d] =
      await Promise.all([
        supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("projects").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("build_posts").select("*", { count: "exact", head: true }),
        supabaseAdmin
          .from("credit_events")
          .select("amount,reason,created_at")
          .order("created_at", { ascending: false })
          .limit(1000),
        supabaseAdmin.from("signup_checks").select("*", { count: "exact", head: true }),
        supabaseAdmin
          .from("ecosystem_requests")
          .select("id,title,details,kind,status,amount_usd,created_at")
          .order("created_at", { ascending: false })
          .limit(100),
        supabaseAdmin
          .from("drop_jobs")
          .select("*", { count: "exact", head: true })
          .eq("status", "failed"),
        supabaseAdmin
          .from("drop_jobs")
          .select("id,kind,status,error,created_at")
          .eq("status", "failed")
          .order("created_at", { ascending: false })
          .limit(10),
        supabaseAdmin
          .from("signup_checks")
          .select("user_id,status,review_reason,created_at")
          .eq("status", "review")
          .order("created_at", { ascending: false })
          .limit(50),
        supabaseAdmin
          .from("builder_wallets")
          .select("*", { count: "exact", head: true })
          .gte("trial_started_at", since30d),
        supabaseAdmin
          .from("drop_jobs")
          .select("*", { count: "exact", head: true })
          .gte("created_at", since30d),
      ]);
    if (
      p.error ??
      b.error ??
      m.error ??
      e.error ??
      c.error ??
      r.error ??
      failedJobs.error ??
      recentFailures.error ??
      flagged.error ??
      newWallets30d.error ??
      dropJobs30d.error
    )
      throw new Error("Metrics could not be loaded");
    const events = e.data ?? [];
    // Credit burn = total credits spent (negative events) in the last 30 days.
    const creditBurn30d = events
      .filter((x) => x.amount < 0 && x.created_at >= since30d)
      .reduce((sum, x) => sum + x.amount, 0);
    const refunds30d = events
      .filter((x) => x.amount > 0 && x.created_at >= since30d && x.reason.startsWith("Refund"))
      .reduce((sum, x) => sum + x.amount, 0);
    return {
      allowed: true as const,
      users: p.count ?? 0,
      projects: b.count ?? 0,
      posts: m.count ?? 0,
      checks: c.count ?? 0,
      failedJobs: failedJobs.count ?? 0,
      signups30d: newWallets30d.count ?? 0,
      dropJobs30d: dropJobs30d.count ?? 0,
      creditBurn30d,
      refunds30d,
      flagged: flagged.data ?? [],
      recentFailures: recentFailures.data ?? [],
      events: events.slice(0, 30),
      requests: r.data ?? [],
    };
  });
