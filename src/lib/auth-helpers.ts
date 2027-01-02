/**
 * Pure helpers for the /auth page, extracted so the security-critical
 * redirect rules and fallback copy are unit-testable without a DOM.
 */

/** Only same-site absolute paths may be used as the post-login destination. */
export function safeNext(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.length > 200) return undefined;
  return raw;
}

/**
 * Email-confirmation redirect for Supabase signUp. Always lands on
 * `${origin}/auth` (the /auth page picks up the session and forwards to
 * the validated `next` destination). External or protocol-relative
 * `next` values are dropped, never echoed into the redirect.
 */
export function authEmailRedirect(origin: string, next?: string | null): string {
  const safe = safeNext(next ?? undefined);
  const base = origin.replace(/\/+$/, "");
  return `${base}/auth${safe ? `?next=${encodeURIComponent(safe)}` : ""}`;
}

/**
 * Shown when brokered OAuth (Google/Lovable) is unavailable — e.g. no
 * OAuth provider is configured on the auth backend. Email/password is
 * the always-verified path, so the message routes people there instead
 * of dead-ending.
 */
export const SOCIAL_SIGNIN_UNAVAILABLE_MESSAGE =
  "Social sign-in is unavailable right now. Please create your account or sign in with email and password instead.";
