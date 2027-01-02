/**
 * Pure helpers for plan-waitlist joins on /pricing.
 *
 * `plan_waitlist` has a UNIQUE(user_id, plan_id) constraint, so joining
 * twice surfaces Postgres error 23505. That is a success state ("you're
 * already on the list"), not a failure — classify it explicitly instead
 * of string-matching messages.
 */
export function isDuplicateJoinError(error: unknown): boolean {
  return (
    typeof error === "object" && error !== null && (error as { code?: unknown }).code === "23505"
  );
}

/** Add a plan id to the joined set without duplicates (returns a new array). */
export function withJoined(current: readonly string[], planId: string): string[] {
  return current.includes(planId) ? [...current] : [...current, planId];
}
