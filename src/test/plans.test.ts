import { describe, expect, it } from "vitest";
import {
  DEFENSE_BADGE_USD,
  HIBERNATE,
  PLANS,
  TEAM_SEAT_USD,
  annualPriceUsd,
  blueprintCreatorPayoutUsd,
  monthlyEquivalentUsd,
  pppDisplayUsd,
  LAB_PACK_ANNUAL_USD,
  LAB_PACK_EXAMPLES,
  queuePriority,
  sponsorFeeUsd,
} from "../lib/plans";
import { routeTextModel, MODEL_ASTRA, MODEL_MINI } from "../lib/ai.server";
import { classifyDuplicateSignup } from "../lib/signup-signals";

describe("subscription plans", () => {
  it("annual billing is two months free, monthly otherwise", () => {
    expect(annualPriceUsd(25)).toBe(250);
    expect(monthlyEquivalentUsd(25, false)).toBe(25);
    expect(monthlyEquivalentUsd(25, true)).toBeCloseTo(250 / 12, 5);
  });

  it("includes every launch tier plus Hibernate at $3.99", () => {
    expect(PLANS.map((p) => p.name)).toEqual([
      "Free",
      "Student",
      "Student Pro",
      "Founder",
      "Ultra Founder",
    ]);
    expect(HIBERNATE.monthlyUsd).toBe(3.99);
  });

  it("only Ultra Founder carries fast-lane queue priority", () => {
    expect(queuePriority("Ultra Founder")).toBe("fast-lane");
    expect(queuePriority("Founder")).toBe("standard");
    expect(queuePriority(undefined)).toBe("standard");
  });

  it("Lab Packs start at $2,400/yr and flagship at $25,000+/yr", () => {
    expect(LAB_PACK_ANNUAL_USD.min).toBe(2400);
    expect(LAB_PACK_ANNUAL_USD.flagship).toBeGreaterThanOrEqual(25000);
    for (const ex of LAB_PACK_EXAMPLES) expect(ex.annualFromUsd).toBeGreaterThanOrEqual(2400);
  });

  it("team seats sit in the $8-$12 range", () => {
    expect(TEAM_SEAT_USD.min).toBeGreaterThanOrEqual(8);
    expect(TEAM_SEAT_USD.max).toBeLessThanOrEqual(12);
  });

  it("PPP display discounts never exceed the USD price", () => {
    expect(pppDisplayUsd(40, 0.45)).toBe(18);
    expect(pppDisplayUsd(40, 1)).toBe(40);
  });
});

describe("ecosystem money splits", () => {
  it("sponsor fee is 10% of confirmed sponsorship", () => {
    expect(sponsorFeeUsd(200)).toBe(20);
    expect(sponsorFeeUsd(0)).toBe(0);
    expect(sponsorFeeUsd(-50)).toBe(0);
  });

  it("blueprint creator payout is 70%", () => {
    expect(blueprintCreatorPayoutUsd(30)).toBe(21);
  });

  it("defense badge fee stays inside $15-$29", () => {
    expect(DEFENSE_BADGE_USD.min).toBeGreaterThanOrEqual(15);
    expect(DEFENSE_BADGE_USD.max).toBeLessThanOrEqual(29);
  });
});

describe("smart model routing", () => {
  it("search tools always use the citation-capable model", () => {
    expect(routeTextModel("idea", 10)).toBe(MODEL_ASTRA);
    expect(routeTextModel("research", 4000)).toBe(MODEL_ASTRA);
  });

  it("Jarvis always uses the top model", () => {
    expect(routeTextModel("jarvis", 10)).toBe(MODEL_ASTRA);
  });

  it("short text-tool inputs use mini, long inputs escalate", () => {
    expect(routeTextModel("coach", 200)).toBe(MODEL_MINI);
    expect(routeTextModel("spec", 3000)).toBe(MODEL_ASTRA);
    expect(routeTextModel("planner", 1500)).toBe(MODEL_MINI);
    expect(routeTextModel("planner", 1501)).toBe(MODEL_ASTRA);
  });
});

describe("signup duplicate classification", () => {
  it("same device alone flags for review", () => {
    expect(
      classifyDuplicateSignup({ sameDevice: true, sameNetwork: false, sameSignals: false }),
    ).toMatch(/device/i);
  });

  it("same network alone (school NAT) never flags", () => {
    expect(
      classifyDuplicateSignup({ sameDevice: false, sameNetwork: true, sameSignals: false }),
    ).toBeNull();
  });

  it("same network plus same browser profile flags", () => {
    expect(
      classifyDuplicateSignup({ sameDevice: false, sameNetwork: true, sameSignals: true }),
    ).toMatch(/network/i);
  });

  it("no matches stays clear", () => {
    expect(
      classifyDuplicateSignup({ sameDevice: false, sameNetwork: false, sameSignals: false }),
    ).toBeNull();
  });
});
