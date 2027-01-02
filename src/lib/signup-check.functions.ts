import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { classifyDuplicateSignup, type SignupReviewStatus } from "./signup-signals";

async function hmacKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

async function hashWith(key: CryptoKey, value: string): Promise<string> {
  const bytes = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, "0")).join("");
}

/**
 * Best available client IP. Cloudflare's header is set by the edge and
 * cannot be spoofed through it; x-forwarded-for is only a fallback.
 * The raw address is hashed immediately and never stored.
 */
function clientIp(): string {
  const cf = getRequestHeader("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const real = getRequestHeader("x-real-ip")?.trim();
  if (real) return real;
  const forwarded = getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}

export const recordSignupCheck = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) =>
    z
      .object({
        device: z.string().uuid(),
        signals: z.string().max(500).optional(),
      })
      .parse(v),
  )
  .handler(
    async ({ data, context }): Promise<{ recorded: boolean; status: SignupReviewStatus }> => {
      const secret = process.env["SIGNUP_CHECK_HASH_SECRET"];
      if (!secret) return { recorded: false, status: "unconfigured" };
      try {
        const key = await hmacKey(secret);
        const networkHash = await hashWith(key, clientIp());
        const deviceHash = await hashWith(key, data.device);
        const signals = data.signals ?? "";
        const signalsHash = signals ? await hashWith(key, signals) : "";
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin.from("signup_checks").upsert(
          {
            user_id: context.userId,
            network_hash: networkHash,
            device_hash: deviceHash,
            signals_hash: signalsHash,
          },
          { onConflict: "user_id" },
        );
        if (error) {
          console.error("Signup check upsert failed", error);
          return { recorded: false, status: "unknown" };
        }
        // Duplicate detection over keyed hashes only. A match flags the new
        // account for human review; it never bans anyone automatically.
        const others = (q: string, value: string) =>
          supabaseAdmin
            .from("signup_checks")
            .select("user_id", { count: "exact", head: true })
            .eq(q, value)
            .neq("user_id", context.userId);
        const [sameDevice, sameNetwork, sameSignals] = await Promise.all([
          others("device_hash", deviceHash),
          others("network_hash", networkHash),
          signalsHash ? others("signals_hash", signalsHash) : Promise.resolve({ count: 0 }),
        ]);
        const reason = classifyDuplicateSignup({
          sameDevice: (sameDevice.count ?? 0) > 0,
          sameNetwork: (sameNetwork.count ?? 0) > 0,
          sameSignals: (sameSignals.count ?? 0) > 0,
        });
        const status = reason ? "review" : "clear";
        await supabaseAdmin
          .from("signup_checks")
          .update({ status, review_reason: reason })
          .eq("user_id", context.userId);
        return { recorded: true, status };
      } catch (err) {
        console.error("Signup check failed", err);
        return { recorded: false, status: "unknown" };
      }
    },
  );

/** The signed-in user's own review state, for wallet/dashboard banners. */
export const getMySignupCheck = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ status: SignupReviewStatus; reason: string | null }> => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data, error } = await supabaseAdmin
        .from("signup_checks")
        .select("status,review_reason")
        .eq("user_id", context.userId)
        .maybeSingle();
      if (error || !data) return { status: "unknown", reason: null };
      return {
        status: data.status === "review" ? "review" : "clear",
        reason: data.review_reason ?? null,
      };
    } catch {
      return { status: "unknown", reason: null };
    }
  });
