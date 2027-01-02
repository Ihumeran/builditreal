/**
 * Clerk token bridge.
 *
 * The ClerkProvider (see auth-context.tsx) registers a getter that
 * returns the active Clerk session JWT minted from the "supabase"
 * template. The Supabase clients and the _authenticated route guard
 * consume it without importing Clerk directly, so the app still boots
 * (signed-out) when Clerk is not configured on a host yet.
 */
let getter: (() => Promise<string | null>) | null = null;

export function setClerkTokenGetter(fn: (() => Promise<string | null>) | null): void {
  getter = fn;
}

export async function getClerkToken(): Promise<string | null> {
  if (!getter) return null;
  try {
    return await getter();
  } catch {
    return null;
  }
}

/** Decode a JWT payload without verifying it (client-side identity hints only; the server verifies). */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
    const parsed: unknown = JSON.parse(json);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** The Clerk-stable user id (`sub` claim) from a session/JWT-template token. */
export function clerkUserIdFromToken(token: string | null): string | null {
  if (!token) return null;
  const sub = decodeJwtPayload(token)?.["sub"];
  return typeof sub === "string" && sub.length > 0 ? sub : null;
}
