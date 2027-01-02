import { describe, it, expect } from "vitest";
import { rolloverCredits, trialActive, DROPS } from "../lib/platform";
describe("platform credit rules", () => {
  it("caps one-cycle rollover at 25% of the allowance", () => {
    expect(rolloverCredits(80, 120)).toBe(30);
    expect(rolloverCredits(12, 120)).toBe(12);
  });
  it("expires the trial at exactly seven days", () => {
    const start = "2026-12-06T00:00:00Z";
    expect(trialActive(start, Date.parse("2026-12-12T23:59:59Z"))).toBe(true);
    expect(trialActive(start, Date.parse("2026-12-13T00:00:00Z"))).toBe(false);
  });
  it("keeps monthly previews between one and five credits", () => {
    expect(Array.from(new Set(DROPS.map((d) => d.month))).sort()).toEqual([2, 3, 4, 5, 6, 7, 8]);
    // Science Lab and AI Creation (CAD/Video) previews are live; the rest
    // must stay gated as Coming Soon until their services ship.
    expect(DROPS.find((d) => d.id === "science")?.status).toBe("live");
    expect(DROPS.find((d) => d.id === "creation")?.status).toBe("live");
    expect(DROPS.find((d) => d.id === "anomaly")?.status).toBe("coming");
    for (const d of DROPS) {
      expect(d.cost).toBeGreaterThanOrEqual(1);
      expect(d.cost).toBeLessThanOrEqual(5);
    }
  });
});
