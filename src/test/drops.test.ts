import { describe, expect, it } from "vitest";
import { dropCreditCost } from "@/lib/drops";

// These values mirror begin_drop_job's fixed trial charges.
describe("Monthly Drop trial credits", () => {
  it("charges 5 credits for a CAD attempt", () => {
    expect(dropCreditCost("cad")).toBe(5);
  });

  it("charges 5 credits for a video attempt", () => {
    expect(dropCreditCost("video")).toBe(5);
  });

  it("charges 3 credits for an AI science analysis", () => {
    expect(dropCreditCost("science")).toBe(3);
  });
});
