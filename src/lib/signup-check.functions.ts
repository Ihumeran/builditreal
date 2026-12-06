import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
export const recordSignupCheck = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => z.object({ device: z.string().uuid() }).parse(v))
  .handler(async ({ data, context }) => {
    const secret = process.env["SIGNUP_CHECK_HASH_SECRET"];
    if (!secret) return { recorded: false };
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const hash = async (value: string) => {
      const bytes = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
      return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, "0")).join("");
    };
    const network = getRequestHeader("cf-connecting-ip") ?? "unknown";
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("signup_checks").upsert(
      {
        user_id: context.userId,
        network_hash: await hash(network),
        device_hash: await hash(data.device),
      },
      { onConflict: "user_id", ignoreDuplicates: true },
    );
    return { recorded: !error };
  });
