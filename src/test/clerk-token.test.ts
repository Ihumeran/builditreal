import { describe, expect, it } from "vitest";
import { clerkUserIdFromToken, decodeJwtPayload } from "@/lib/clerk-token";

function fakeJwt(payload: Record<string, unknown>): string {
  const enc = (obj: Record<string, unknown>) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${enc({ alg: "none" })}.${enc(payload)}.sig`;
}

describe("clerk token bridge", () => {
  it("extracts the Clerk user id from the sub claim", () => {
    const token = fakeJwt({ sub: "user_2abcXYZ", email: "a@b.com", email_verified: true });
    expect(clerkUserIdFromToken(token)).toBe("user_2abcXYZ");
  });

  it("decodes the payload claims for identity hints", () => {
    const payload = decodeJwtPayload(fakeJwt({ sub: "user_1", email: "x@y.z" }));
    expect(payload?.["email"]).toBe("x@y.z");
  });

  it("returns null for missing or malformed tokens", () => {
    expect(clerkUserIdFromToken(null)).toBeNull();
    expect(clerkUserIdFromToken("not-a-jwt")).toBeNull();
    expect(decodeJwtPayload("a.b.c")).toBeNull();
  });
});
