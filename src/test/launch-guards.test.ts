import { afterEach, describe, expect, it, vi } from "vitest";
import { SOCIAL_SIGNIN_UNAVAILABLE_MESSAGE, authEmailRedirect, safeNext } from "@/lib/auth-helpers";
import { isDuplicateJoinError, withJoined } from "@/lib/waitlist";
import { DROPS } from "@/lib/platform";

describe("safeNext — post-login destinations must stay same-site", () => {
  it("accepts ordinary absolute paths", () => {
    expect(safeNext("/wallet")).toBe("/wallet");
    expect(safeNext("/pricing")).toBe("/pricing");
    expect(safeNext("/dashboard?tab=1")).toBe("/dashboard?tab=1");
  });

  it("rejects external and protocol-relative URLs", () => {
    expect(safeNext("https://evil.example/phish")).toBeUndefined();
    expect(safeNext("//evil.example/phish")).toBeUndefined();
    expect(safeNext("wallet")).toBeUndefined();
  });

  it("rejects non-strings, empty and over-long values", () => {
    expect(safeNext(undefined)).toBeUndefined();
    expect(safeNext(null)).toBeUndefined();
    expect(safeNext(42)).toBeUndefined();
    expect(safeNext("")).toBeUndefined();
    expect(safeNext("/" + "x".repeat(250))).toBeUndefined();
  });
});

describe("authEmailRedirect — confirmation always lands on /auth of the current origin", () => {
  it("production origin, no next", () => {
    expect(authEmailRedirect("https://builditreal.lovable.app")).toBe(
      "https://builditreal.lovable.app/auth",
    );
  });

  it("Lovable preview origin with a safe next (encoded)", () => {
    expect(authEmailRedirect("https://id-preview--abc.lovable.app", "/pricing")).toBe(
      "https://id-preview--abc.lovable.app/auth?next=%2Fpricing",
    );
  });

  it("normalizes a trailing slash on the origin", () => {
    expect(authEmailRedirect("http://localhost:8080/", null)).toBe("http://localhost:8080/auth");
  });

  it("drops a malicious next instead of echoing it into the redirect", () => {
    expect(authEmailRedirect("https://builditreal.lovable.app", "//evil.example")).toBe(
      "https://builditreal.lovable.app/auth",
    );
    expect(authEmailRedirect("https://builditreal.lovable.app", "https://evil.example/x")).toBe(
      "https://builditreal.lovable.app/auth",
    );
  });
});

describe("OAuth fallback messaging", () => {
  it("routes users to the always-available email/password path", () => {
    expect(SOCIAL_SIGNIN_UNAVAILABLE_MESSAGE).toContain("email and password");
    expect(SOCIAL_SIGNIN_UNAVAILABLE_MESSAGE.length).toBeGreaterThan(20);
  });
});

describe("plan waitlist duplicate handling", () => {
  it("classifies Postgres 23505 (unique user+plan) as already-joined", () => {
    expect(isDuplicateJoinError({ code: "23505", message: "duplicate key" })).toBe(true);
  });

  it("does not misclassify other errors", () => {
    expect(isDuplicateJoinError({ code: "42501" })).toBe(false); // RLS violation
    expect(isDuplicateJoinError(new Error("network down"))).toBe(false);
    expect(isDuplicateJoinError(null)).toBe(false);
    expect(isDuplicateJoinError("23505")).toBe(false);
    expect(isDuplicateJoinError(undefined)).toBe(false);
  });

  it("withJoined adds once and never duplicates", () => {
    expect(withJoined([], "founder")).toEqual(["founder"]);
    expect(withJoined(["founder"], "founder")).toEqual(["founder"]);
    expect(withJoined(["founder"], "lab-pack")).toEqual(["founder", "lab-pack"]);
    const before = ["founder"];
    withJoined(before, "lab-pack");
    expect(before).toEqual(["founder"]); // input not mutated
  });
});

describe("Monthly Drop gating stays honest", () => {
  it("Science + Creation are live; the rest are coming soon", () => {
    const live = DROPS.filter((d) => d.status === "live")
      .map((d) => d.id)
      .sort();
    expect(live).toEqual(["creation", "science"]);
    const coming = DROPS.filter((d) => d.status === "coming").map((d) => d.id);
    for (const id of ["code", "embedded", "manufacturing", "patent", "anomaly"]) {
      expect(coming).toContain(id);
    }
  });
});

describe("server env guard — names missing vars, never leaks values", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("throws naming SUPABASE_URL and never echoes the secret value", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "sentinel-secret-value-for-test");
    vi.resetModules();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let message = "";
    try {
      void supabaseAdmin.from;
    } catch (err) {
      message = err instanceof Error ? err.message : String(err);
    }
    expect(message).toContain("SUPABASE_URL");
    expect(message).not.toContain("sentinel-secret-value-for-test");
  });

  it("constructs the client when both vars are configured", async () => {
    vi.stubEnv("SUPABASE_URL", "https://fimguvhukrkxnlnoaddj.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "sentinel-secret-value-for-test");
    vi.resetModules();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    expect(typeof supabaseAdmin.from).toBe("function");
  });
});
