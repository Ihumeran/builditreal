import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { verifyToken } from "@clerk/backend";
import type { Database } from "@/integrations/supabase/types";

/**
 * Server-side auth for TanStack server functions, backed by Clerk.
 *
 * The bearer token is a Clerk session/JWT-template token (the client
 * sends the "supabase" template token). It is verified with
 * CLERK_SECRET_KEY via @clerk/backend, then forwarded to Supabase
 * (configured with Clerk as third-party auth) so RLS/RPCs see the
 * Clerk `sub` claim via public.app_user_id().
 *
 * Context shape matches the former Supabase middleware:
 * { supabase, userId, claims } — userId is now the Clerk text id.
 */
export const requireClerkAuth = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const SUPABASE_URL = process.env["SUPABASE_URL"];
  const SUPABASE_PUBLISHABLE_KEY = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const CLERK_SECRET_KEY = process.env["CLERK_SECRET_KEY"];

  const missing = [
    ...(!SUPABASE_URL ? ["SUPABASE_URL"] : []),
    ...(!SUPABASE_PUBLISHABLE_KEY ? ["SUPABASE_PUBLISHABLE_KEY"] : []),
    ...(!CLERK_SECRET_KEY ? ["CLERK_SECRET_KEY"] : []),
  ];
  if (missing.length > 0) {
    const message = `Missing environment variable(s): ${missing.join(", ")}. Set them in hosting secrets (see docs/launch-runbook.md).`;
    console.error(`[Clerk auth] ${message}`);
    throw new Error(message);
  }

  const request = getRequest();
  if (!request?.headers) {
    throw new Error("Unauthorized: No request headers available");
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader) {
    throw new Error("Unauthorized: No authorization header provided");
  }
  if (!authHeader.startsWith("Bearer ")) {
    throw new Error("Unauthorized: Only Bearer tokens are supported");
  }

  const token = authHeader.replace("Bearer ", "").trim();
  if (!token || token.split(".").length !== 3) {
    throw new Error("Unauthorized: Invalid token");
  }

  let claims;
  try {
    claims = await verifyToken(token, { secretKey: CLERK_SECRET_KEY });
  } catch {
    throw new Error("Unauthorized: Invalid token");
  }
  if (!claims.sub) {
    throw new Error("Unauthorized: No user ID found in token");
  }

  const supabase = createClient<Database>(SUPABASE_URL!, SUPABASE_PUBLISHABLE_KEY!, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return next({
    context: {
      supabase,
      userId: claims.sub,
      claims,
    },
  });
});
