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
 * Shown on /auth when Clerk is not configured on the host yet (no
 * VITE_CLERK_PUBLISHABLE_KEY). Honest configuration state instead of a
 * dead form — public pages keep working meanwhile.
 */
export const AUTH_NOT_CONFIGURED_MESSAGE =
  "Sign-in is being configured for Build It Real. Please check back shortly — you can still browse the Challenge Atlas and plans in the meantime.";
