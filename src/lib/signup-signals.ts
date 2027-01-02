/**
 * Client device/browser signals for signup anti-abuse.
 *
 * Signals are a weak signal, never proof of identity: shared school/lab
 * devices and school NAT IPs collide legitimately. The server therefore
 * only flags an account for human review (status = 'review'); it never
 * auto-bans anyone. Raw IP addresses are never stored — only keyed HMAC
 * hashes computed server-side (see signup-check.functions.ts).
 */

export type SignupReviewStatus = "clear" | "review" | "unconfigured" | "unknown";

/**
 * Collect a compact, bounded set of browser signals. Wrapped in try/catch:
 * missing APIs (private mode, older browsers) simply yield fewer signals.
 */
export function collectDeviceSignals(): string {
  try {
    if (typeof navigator === "undefined") return "";
    const parts = [
      navigator.userAgent,
      navigator.language,
      Intl.DateTimeFormat().resolvedOptions().timeZone ?? "",
      String(navigator.hardwareConcurrency ?? ""),
      String(screen.width),
      String(screen.height),
      String(window.devicePixelRatio ?? ""),
      "ontouch" in window ? "touch" : "pointer",
    ];
    return parts.join("|").slice(0, 480);
  } catch {
    return "";
  }
}

export type DuplicateSignals = {
  sameDevice: boolean;
  sameNetwork: boolean;
  sameSignals: boolean;
};

/**
 * Decide whether an account should be flagged for review.
 * - Same persistent device id as another account: flag (strongest signal).
 * - Same network AND same browser profile as another account: flag.
 * - Same network alone (school NAT, family Wi-Fi): never flag.
 */
export function classifyDuplicateSignup(d: DuplicateSignals): string | null {
  if (d.sameDevice) return "Same device previously used for another account";
  if (d.sameNetwork && d.sameSignals)
    return "Same network and browser profile previously used for another account";
  return null;
}
